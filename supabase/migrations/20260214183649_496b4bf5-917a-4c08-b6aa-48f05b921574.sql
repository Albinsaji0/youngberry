
CREATE TABLE IF NOT EXISTS public.business_qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT business_qr_codes_business_id_unique UNIQUE (business_id)
);

CREATE INDEX IF NOT EXISTS business_qr_codes_code_idx ON public.business_qr_codes (code);

-- Enable RLS
ALTER TABLE public.business_qr_codes ENABLE ROW LEVEL SECURITY;

-- Admins can manage all
CREATE POLICY "Admins can manage all QR codes"
ON public.business_qr_codes
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Business owners can view their own
CREATE POLICY "Business owners can view their QR codes"
ON public.business_qr_codes
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM business WHERE business.id = business_qr_codes.business_id AND business.owner_user_id = auth.uid()
));

-- Business owners can insert their own
CREATE POLICY "Business owners can insert their QR codes"
ON public.business_qr_codes
FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM business WHERE business.id = business_qr_codes.business_id AND business.owner_user_id = auth.uid()
));

-- Business owners can update their own
CREATE POLICY "Business owners can update their QR codes"
ON public.business_qr_codes
FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM business WHERE business.id = business_qr_codes.business_id AND business.owner_user_id = auth.uid()
));
