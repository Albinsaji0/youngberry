-- 1. Create business_order_settings table (one-to-one with business)
CREATE TABLE public.business_order_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL UNIQUE REFERENCES public.business(id) ON DELETE CASCADE,
  ordering_enabled BOOLEAN NOT NULL DEFAULT false,
  accepts_pickup BOOLEAN NOT NULL DEFAULT true,
  accepts_delivery BOOLEAN NOT NULL DEFAULT false,
  prep_time_minutes INTEGER NOT NULL DEFAULT 15,
  max_orders_per_slot INTEGER, -- null = unlimited
  ordering_notes TEXT, -- shown to students before checkout
  minimum_order_amount NUMERIC DEFAULT 0,
  delivery_radius_km NUMERIC,
  delivery_fee NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Enable RLS
ALTER TABLE public.business_order_settings ENABLE ROW LEVEL SECURITY;

-- 3. RLS policies
CREATE POLICY "Anyone can view order settings"
  ON public.business_order_settings FOR SELECT
  USING (true);

CREATE POLICY "Business owners can manage their settings"
  ON public.business_order_settings FOR ALL
  USING (EXISTS (
    SELECT 1 FROM business 
    WHERE business.id = business_order_settings.business_id 
    AND business.owner_user_id = auth.uid()
  ));

CREATE POLICY "Admins can manage all settings"
  ON public.business_order_settings FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. Auto-update updated_at
CREATE TRIGGER update_business_order_settings_updated_at
  BEFORE UPDATE ON public.business_order_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 5. Auto-create settings when business is created (for food merchants)
CREATE OR REPLACE FUNCTION public.handle_new_business_order_settings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category_config RECORD;
BEGIN
  -- Check if category supports orders
  SELECT * INTO v_category_config
  FROM category_config
  WHERE slug = NEW.category;
  
  IF v_category_config.supports_orders THEN
    INSERT INTO business_order_settings (business_id, ordering_enabled)
    VALUES (NEW.id, false)
    ON CONFLICT (business_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER create_order_settings_for_new_business
  AFTER INSERT ON public.business
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_business_order_settings();

-- 6. Seed settings for existing food businesses
INSERT INTO business_order_settings (business_id, ordering_enabled)
SELECT b.id, false
FROM business b
JOIN category_config cc ON cc.slug = b.category
WHERE cc.supports_orders = true
ON CONFLICT (business_id) DO NOTHING;

-- 7. Add status enum values comment for food_order (documentation)
COMMENT ON COLUMN food_order.status IS 'Order status lifecycle: pending → accepted → preparing → ready → collected OR pending → rejected';

-- 8. Add pickup_time column to food_order for scheduled orders
ALTER TABLE public.food_order
ADD COLUMN IF NOT EXISTS pickup_time TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS ready_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS collected_at TIMESTAMP WITH TIME ZONE;