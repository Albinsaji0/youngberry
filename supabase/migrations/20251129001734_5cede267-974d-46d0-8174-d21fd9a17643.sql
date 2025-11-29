-- Add tags and position columns to menu_item table
ALTER TABLE public.menu_item 
ADD COLUMN IF NOT EXISTS tags TEXT[] NULL,
ADD COLUMN IF NOT EXISTS position INTEGER NULL;

-- Add index for better ordering performance
CREATE INDEX IF NOT EXISTS idx_menu_item_position ON public.menu_item(business_id, section_name, position NULLS LAST, created_at);