-- Add category column to merchant_post table
ALTER TABLE public.merchant_post 
ADD COLUMN category text DEFAULT 'other';

-- Add index for filtering by category
CREATE INDEX idx_merchant_post_category ON public.merchant_post(category);