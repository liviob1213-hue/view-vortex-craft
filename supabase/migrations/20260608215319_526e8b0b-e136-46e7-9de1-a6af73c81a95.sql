
-- ============ user_credits ============
CREATE TABLE IF NOT EXISTS public.user_credits (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  credits integer NOT NULL DEFAULT 0,
  plan_status text NOT NULL DEFAULT 'free',
  plan_renews_at timestamptz,
  kiwify_customer_id text,
  kiwify_subscription_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_credits TO authenticated;
GRANT ALL ON public.user_credits TO service_role;
ALTER TABLE public.user_credits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "view own credits" ON public.user_credits;
CREATE POLICY "view own credits" ON public.user_credits FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ============ roles ============
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin','user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "view own roles" ON public.user_roles;
CREATE POLICY "view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin'::public.app_role)
$$;

-- ============ business functions ============

-- Consume 1 credit for an analysis. Creates a row with 1 free credit on first use.
CREATE OR REPLACE FUNCTION public.try_consume_analysis_credit(_uid uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _updated int;
BEGIN
  INSERT INTO public.user_credits (user_id, credits, plan_status)
  VALUES (_uid, 1, 'free')
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.user_credits
  SET credits = credits - 1, updated_at = now()
  WHERE user_id = _uid AND credits > 0;
  GET DIAGNOSTICS _updated = ROW_COUNT;

  RETURN _updated > 0;
END;
$$;

-- Count recreations the user already produced for an analysis.
CREATE OR REPLACE FUNCTION public.count_recreations(_uid uuid, _analysis_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*)::int FROM public.recreations
  WHERE user_id = _uid AND analysis_id = _analysis_id
$$;

-- Admin / webhook: add credits by email and optionally change plan status.
CREATE OR REPLACE FUNCTION public.add_credits_by_email(_email text, _amount int, _plan_status text DEFAULT NULL, _renews_at timestamptz DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid;
BEGIN
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(_email) LIMIT 1;
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'user_not_found');
  END IF;
  INSERT INTO public.user_credits (user_id, credits, plan_status, plan_renews_at)
  VALUES (_uid, GREATEST(_amount, 0), COALESCE(_plan_status, 'free'), _renews_at)
  ON CONFLICT (user_id) DO UPDATE
    SET credits = public.user_credits.credits + _amount,
        plan_status = COALESCE(_plan_status, public.user_credits.plan_status),
        plan_renews_at = COALESCE(_renews_at, public.user_credits.plan_renews_at),
        updated_at = now();
  RETURN jsonb_build_object('ok', true, 'user_id', _uid);
END;
$$;

-- Set/reset monthly credits on renewal/cancel.
CREATE OR REPLACE FUNCTION public.set_plan_by_email(_email text, _credits int, _plan_status text, _renews_at timestamptz DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid;
BEGIN
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(_email) LIMIT 1;
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'user_not_found');
  END IF;
  INSERT INTO public.user_credits (user_id, credits, plan_status, plan_renews_at)
  VALUES (_uid, GREATEST(_credits, 0), _plan_status, _renews_at)
  ON CONFLICT (user_id) DO UPDATE
    SET credits = GREATEST(_credits, 0),
        plan_status = _plan_status,
        plan_renews_at = COALESCE(_renews_at, public.user_credits.plan_renews_at),
        updated_at = now();
  RETURN jsonb_build_object('ok', true, 'user_id', _uid);
END;
$$;

-- ============ backfill ============
INSERT INTO public.user_credits (user_id, credits, plan_status)
SELECT id, 1, 'free' FROM auth.users
ON CONFLICT (user_id) DO NOTHING;
