-- Add stamps_per_visit column to business table
-- This determines how many stamps a student earns per redemption/visit
ALTER TABLE public.business 
ADD COLUMN IF NOT EXISTS loyalty_stamps_per_visit integer NOT NULL DEFAULT 1;

COMMENT ON COLUMN public.business.loyalty_stamps_per_visit IS 'Number of loyalty stamps earned per visit/redemption';