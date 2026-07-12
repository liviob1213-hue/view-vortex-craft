CREATE TABLE public.analysis_feature_uses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  feature TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (analysis_id, feature)
);
GRANT SELECT, INSERT ON public.analysis_feature_uses TO authenticated;
GRANT ALL ON public.analysis_feature_uses TO service_role;
ALTER TABLE public.analysis_feature_uses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own feature uses" ON public.analysis_feature_uses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own feature uses" ON public.analysis_feature_uses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE INDEX idx_afu_user ON public.analysis_feature_uses(user_id, analysis_id);