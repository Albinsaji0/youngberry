-- Add channel column to track how the deal was redeemed
-- Allowed values: 'nfc' | 'qr' | 'code' | 'manual' | 'online'
ALTER TABLE public.redemption 
ADD COLUMN IF NOT EXISTS channel text;

COMMENT ON COLUMN public.redemption.channel IS 'How the deal was redeemed: nfc, qr, code, manual, or online';

-- Add bill_amount to track the original bill value
ALTER TABLE public.redemption 
ADD COLUMN IF NOT EXISTS bill_amount numeric;

COMMENT ON COLUMN public.redemption.bill_amount IS 'Original bill amount before discount';

-- Add discount_amount to track the savings
ALTER TABLE public.redemption 
ADD COLUMN IF NOT EXISTS discount_amount numeric;

COMMENT ON COLUMN public.redemption.discount_amount IS 'Amount saved from the discount';