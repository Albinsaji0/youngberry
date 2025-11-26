-- Add feature flags to business table
ALTER TABLE public.business 
ADD COLUMN IF NOT EXISTS supports_orders BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN IF NOT EXISTS supports_bookings BOOLEAN DEFAULT FALSE NOT NULL;

-- Update existing businesses based on their category
UPDATE public.business
SET supports_orders = TRUE
WHERE category = 'food';

UPDATE public.business
SET supports_bookings = TRUE
WHERE category IN ('salon', 'barber');