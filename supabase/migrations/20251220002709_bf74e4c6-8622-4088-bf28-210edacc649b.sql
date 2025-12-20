-- 1. Create category_config table (single source of truth for category behavior)
CREATE TABLE public.category_config (
  slug TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  supports_menu BOOLEAN NOT NULL DEFAULT false,
  supports_orders BOOLEAN NOT NULL DEFAULT false,
  supports_bookings BOOLEAN NOT NULL DEFAULT false,
  icon TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Enable RLS
ALTER TABLE public.category_config ENABLE ROW LEVEL SECURITY;

-- 3. RLS policies - anyone can read, only admins can manage
CREATE POLICY "Anyone can view active categories"
  ON public.category_config FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage category config"
  ON public.category_config FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. Seed category config with proper behavior flags
INSERT INTO public.category_config (slug, display_name, supports_menu, supports_orders, supports_bookings, icon, display_order) VALUES
  ('food', 'Food & Dining', true, true, false, 'utensils', 1),
  ('coffee', 'Coffee & Cafe', true, true, false, 'coffee', 2),
  ('drink', 'Drinks & Bar', true, true, false, 'wine', 3),
  ('restaurant', 'Restaurant', true, true, true, 'chef-hat', 4),
  ('cafe', 'Cafe', true, true, false, 'cup-soda', 5),
  ('bar', 'Bar & Nightlife', true, true, true, 'beer', 6),
  ('retail', 'Retail & Shopping', false, false, false, 'shopping-bag', 10),
  ('entertainment', 'Entertainment', false, false, true, 'ticket', 11),
  ('services', 'Services', false, false, true, 'briefcase', 12),
  ('health', 'Health & Fitness', false, false, true, 'heart-pulse', 13),
  ('beauty', 'Beauty & Wellness', false, false, true, 'sparkles', 14),
  ('other', 'Other', false, false, false, 'store', 99);

-- 5. Normalize existing business.category values to lowercase
UPDATE public.business 
SET category = LOWER(category) 
WHERE category IS NOT NULL;

-- 6. Set category to 'other' for null values
UPDATE public.business 
SET category = 'other' 
WHERE category IS NULL;

-- 7. Make category NOT NULL now that we have defaults
ALTER TABLE public.business 
ALTER COLUMN category SET NOT NULL,
ALTER COLUMN category SET DEFAULT 'other';

-- 8. Add foreign key constraint to enforce valid categories
ALTER TABLE public.business 
ADD CONSTRAINT fk_business_category 
FOREIGN KEY (category) REFERENCES public.category_config(slug);

-- 9. Sync supports_orders from category_config (one-time sync, then derived)
UPDATE public.business b
SET supports_orders = cc.supports_orders
FROM public.category_config cc
WHERE b.category = cc.slug;

-- 10. Create helper function to get category config
CREATE OR REPLACE FUNCTION public.get_category_config(p_category TEXT)
RETURNS public.category_config
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM public.category_config WHERE slug = p_category LIMIT 1;
$$;