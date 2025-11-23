-- Extend business table with profile fields
ALTER TABLE public.business 
ADD COLUMN IF NOT EXISTS logo_url TEXT,
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS opening_hours JSONB,
ADD COLUMN IF NOT EXISTS phone_number TEXT,
ADD COLUMN IF NOT EXISTS website_url TEXT;

-- Ensure postcode_area exists (already might exist as postcode_prefix)
ALTER TABLE public.business 
ADD COLUMN IF NOT EXISTS postcode_area TEXT;

-- Extend deal table with lifecycle and metrics fields
ALTER TABLE public.deal
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
ADD COLUMN IF NOT EXISTS start_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS redemption_count INTEGER NOT NULL DEFAULT 0;

-- Create promo_code table for online codes
CREATE TABLE IF NOT EXISTS public.promo_code (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on promo_code
ALTER TABLE public.promo_code ENABLE ROW LEVEL SECURITY;

-- Business owners can manage their promo codes
CREATE POLICY "Business owners can view their promo codes"
ON public.promo_code
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = promo_code.business_id
    AND business.owner_user_id = auth.uid()
  )
);

CREATE POLICY "Business owners can insert their promo codes"
ON public.promo_code
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = promo_code.business_id
    AND business.owner_user_id = auth.uid()
  )
);

CREATE POLICY "Business owners can update their promo codes"
ON public.promo_code
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = promo_code.business_id
    AND business.owner_user_id = auth.uid()
  )
);

-- Admins can manage all promo codes
CREATE POLICY "Admins can manage all promo codes"
ON public.promo_code
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create storage bucket for business logos if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('business-logos', 'business-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for business logos
CREATE POLICY "Business logos are publicly accessible"
ON storage.objects
FOR SELECT
USING (bucket_id = 'business-logos');

CREATE POLICY "Business owners can upload their logo"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'business-logos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Business owners can update their logo"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'business-logos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);