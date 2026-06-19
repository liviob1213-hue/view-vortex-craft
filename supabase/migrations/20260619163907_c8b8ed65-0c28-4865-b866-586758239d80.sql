
CREATE OR REPLACE FUNCTION public.handle_new_user_credits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_credits (user_id, credits, plan_status)
  VALUES (NEW.id, 3, 'free')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_credits ON auth.users;
CREATE TRIGGER on_auth_user_created_credits
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_credits();

-- Backfill: usuários existentes sem linha em user_credits ganham 3 créditos
INSERT INTO public.user_credits (user_id, credits, plan_status)
SELECT u.id, 3, 'free'
FROM auth.users u
LEFT JOIN public.user_credits c ON c.user_id = u.id
WHERE c.user_id IS NULL
ON CONFLICT (user_id) DO NOTHING;

-- Backfill: usuários free com 0 créditos e que nunca fizeram análise recebem 3
UPDATE public.user_credits c
SET credits = 3, updated_at = now()
WHERE c.plan_status = 'free'
  AND c.credits = 0
  AND NOT EXISTS (SELECT 1 FROM public.analyses a WHERE a.user_id = c.user_id);
