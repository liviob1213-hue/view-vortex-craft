
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.video_prompt_presets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email TEXT,
  analysis_id UUID REFERENCES public.analyses(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  tool TEXT NOT NULL,
  viral BOOLEAN NOT NULL DEFAULT false,
  has_speech BOOLEAN NOT NULL DEFAULT false,
  speech_language TEXT,
  speech_text TEXT,
  duration_sec INT NOT NULL DEFAULT 8,
  result JSONB NOT NULL,
  source_video_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.video_prompt_presets TO authenticated;
GRANT ALL ON public.video_prompt_presets TO service_role;

ALTER TABLE public.video_prompt_presets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own presets"
ON public.video_prompt_presets FOR ALL TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_video_prompt_presets_user ON public.video_prompt_presets(user_id, created_at DESC);

CREATE TRIGGER trg_video_prompt_presets_updated
BEFORE UPDATE ON public.video_prompt_presets
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
