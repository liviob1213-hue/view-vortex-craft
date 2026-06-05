ALTER TABLE public.analyses
  ADD COLUMN IF NOT EXISTS analysis_result jsonb,
  ADD COLUMN IF NOT EXISTS video_url text,
  ADD COLUMN IF NOT EXISTS nota_viral numeric;

UPDATE public.analyses
SET analysis_result = analysis
WHERE analysis_result IS NULL AND analysis IS NOT NULL;

UPDATE public.analyses
SET video_url = input_url
WHERE video_url IS NULL;

UPDATE public.analyses
SET nota_viral = NULLIF((analysis_result->>'nota_viral'), '')::numeric
WHERE nota_viral IS NULL AND analysis_result ? 'nota_viral';

DELETE FROM public.analyses WHERE analysis_result IS NULL;