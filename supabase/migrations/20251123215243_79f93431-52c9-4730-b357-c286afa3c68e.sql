-- Add image columns to deal table
ALTER TABLE public.deal 
ADD COLUMN IF NOT EXISTS image_url TEXT NULL,
ADD COLUMN IF NOT EXISTS image_alt TEXT NULL;

-- Create storage bucket for deal images
INSERT INTO storage.buckets (id, name, public)
VALUES ('deal-images', 'deal-images', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist (to make this idempotent)
DROP POLICY IF EXISTS "Business owners can upload deal images" ON storage.objects;
DROP POLICY IF EXISTS "Business owners can update deal images" ON storage.objects;
DROP POLICY IF EXISTS "Business owners can delete deal images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view deal images" ON storage.objects;

-- RLS policies for deal-images bucket
-- Allow authenticated users to upload to their own business folder
CREATE POLICY "Business owners can upload deal images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'deal-images' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text 
    FROM public.business 
    WHERE owner_user_id = auth.uid()
  )
);

-- Allow authenticated users to update their own business images
CREATE POLICY "Business owners can update deal images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'deal-images' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text 
    FROM public.business 
    WHERE owner_user_id = auth.uid()
  )
);

-- Allow authenticated users to delete their own business images
CREATE POLICY "Business owners can delete deal images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'deal-images' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text 
    FROM public.business 
    WHERE owner_user_id = auth.uid()
  )
);

-- Allow public read access to all deal images
CREATE POLICY "Anyone can view deal images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'deal-images');