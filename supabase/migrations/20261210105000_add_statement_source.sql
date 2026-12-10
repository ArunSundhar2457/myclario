ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS statement_source jsonb;
ALTER TABLE public.income ADD COLUMN IF NOT EXISTS statement_source jsonb;
