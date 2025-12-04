-- Create stamp_wallet table for loyalty stamps
CREATE TABLE IF NOT EXISTS public.stamp_wallet (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stamps_earned INTEGER NOT NULL DEFAULT 0,
  rewards_claimed INTEGER NOT NULL DEFAULT 0,
  last_redeemed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create unique index for one wallet per user per business
CREATE UNIQUE INDEX IF NOT EXISTS stamp_wallet_business_user_idx ON public.stamp_wallet(business_id, user_id);

-- Enable RLS
ALTER TABLE public.stamp_wallet ENABLE ROW LEVEL SECURITY;

-- Policy: Business owners can view wallets for their business
CREATE POLICY "Business owners can view their stamp wallets"
ON public.stamp_wallet
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = stamp_wallet.business_id
    AND business.owner_user_id = auth.uid()
  )
);

-- Policy: Users can view their own wallet rows
CREATE POLICY "Users can view their own stamp wallets"
ON public.stamp_wallet
FOR SELECT
USING (user_id = auth.uid());

-- Policy: Admins can manage all wallets
CREATE POLICY "Admins can manage all stamp wallets"
ON public.stamp_wallet
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Policy: Allow authenticated users to insert/update their own wallet
-- (This is needed for the client-side upsert in createRedemption)
CREATE POLICY "Users can upsert their own stamp wallet"
ON public.stamp_wallet
FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own stamp wallet"
ON public.stamp_wallet
FOR UPDATE
USING (user_id = auth.uid());

-- Drop the old trigger that auto-increments stamps on redemption
-- (We'll handle this in the createRedemption helper instead)
DROP TRIGGER IF EXISTS trigger_handle_loyalty_stamp ON public.redemption;