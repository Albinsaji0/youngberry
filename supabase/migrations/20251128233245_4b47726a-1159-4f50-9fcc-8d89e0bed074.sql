-- Add image fields to business table
ALTER TABLE public.business
ADD COLUMN IF NOT EXISTS main_image_url TEXT,
ADD COLUMN IF NOT EXISTS gallery_image_urls TEXT[];

-- Add image and fulfilment fields to deal table
ALTER TABLE public.deal
ADD COLUMN IF NOT EXISTS deal_image_url TEXT,
ADD COLUMN IF NOT EXISTS fulfilment_type TEXT DEFAULT 'pickup',
ADD COLUMN IF NOT EXISTS delivery_url TEXT;

-- Add check constraint for fulfilment_type if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'deal_fulfilment_type_check'
  ) THEN
    ALTER TABLE public.deal
    ADD CONSTRAINT deal_fulfilment_type_check 
    CHECK (fulfilment_type IN ('pickup', 'delivery', 'both'));
  END IF;
END $$;

-- Add section_name column to menu_item if not exists
ALTER TABLE public.menu_item
ADD COLUMN IF NOT EXISTS section_name TEXT;

-- Update menu_item to make section_name NOT NULL for new rows
-- (existing rows might have null, so we set a default first)
UPDATE public.menu_item SET section_name = 'General' WHERE section_name IS NULL;

-- Now make it NOT NULL
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'menu_item' 
    AND column_name = 'section_name'
    AND is_nullable = 'YES'
  ) THEN
    ALTER TABLE public.menu_item ALTER COLUMN section_name SET NOT NULL;
  END IF;
END $$;