CREATE OR REPLACE FUNCTION public.handle_new_user_credits()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_credits (user_id, credits, plan_status)
  VALUES (NEW.id, 1, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END; $$;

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
END; $$;