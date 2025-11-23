-- ========================================
-- BOOST CREDITS SYSTEM MIGRATION
-- ========================================

-- 1. Add boost_credits column to business table (if not exists)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business' 
    AND column_name = 'boost_credits'
  ) THEN
    ALTER TABLE public.business 
    ADD COLUMN boost_credits INTEGER NOT NULL DEFAULT 0;
  END IF;
END $$;

-- 2. Add boost_expires_at column to deal table (if not exists)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'deal' 
    AND column_name = 'boost_expires_at'
  ) THEN
    ALTER TABLE public.deal 
    ADD COLUMN boost_expires_at TIMESTAMPTZ;
  END IF;
END $$;

-- 3. Create boost_transaction table (if not exists)
CREATE TABLE IF NOT EXISTS public.boost_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('purchase', 'spend')),
  credits INTEGER NOT NULL,
  amount_paid DECIMAL(10,2),
  currency TEXT DEFAULT 'GBP',
  related_deal_id UUID REFERENCES public.deal(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Create indexes on boost_transaction (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE schemaname = 'public' 
    AND tablename = 'boost_transaction' 
    AND indexname = 'idx_boost_transaction_business_id'
  ) THEN
    CREATE INDEX idx_boost_transaction_business_id ON public.boost_transaction(business_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE schemaname = 'public' 
    AND tablename = 'boost_transaction' 
    AND indexname = 'idx_boost_transaction_created_at'
  ) THEN
    CREATE INDEX idx_boost_transaction_created_at ON public.boost_transaction(created_at);
  END IF;
END $$;

-- 5. Enable RLS on boost_transaction
ALTER TABLE public.boost_transaction ENABLE ROW LEVEL SECURITY;

-- 6. Drop existing policies if they exist (to make idempotent)
DROP POLICY IF EXISTS "Business owners can view their boost transactions" ON public.boost_transaction;
DROP POLICY IF EXISTS "Business owners can insert boost transactions" ON public.boost_transaction;
DROP POLICY IF EXISTS "Admins can manage all boost transactions" ON public.boost_transaction;

-- 7. Create RLS policies for boost_transaction

-- Business owners can SELECT their own transactions
CREATE POLICY "Business owners can view their boost transactions"
ON public.boost_transaction
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = boost_transaction.business_id
    AND business.owner_user_id = auth.uid()
  )
);

-- Business owners can INSERT transactions for their businesses
CREATE POLICY "Business owners can insert boost transactions"
ON public.boost_transaction
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = boost_transaction.business_id
    AND business.owner_user_id = auth.uid()
  )
);

-- Admins can manage all transactions
CREATE POLICY "Admins can manage all boost transactions"
ON public.boost_transaction
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));