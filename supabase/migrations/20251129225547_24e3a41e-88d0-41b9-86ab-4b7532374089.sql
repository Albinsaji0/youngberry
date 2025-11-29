-- Add last_reward_redeemed_at column to loyalty_progress
ALTER TABLE public.loyalty_progress 
ADD COLUMN IF NOT EXISTS last_reward_redeemed_at TIMESTAMPTZ NULL;

COMMENT ON COLUMN public.loyalty_progress.last_reward_redeemed_at IS 'Timestamp of when the user last redeemed a reward for this business';

-- Create secure function to redeem a loyalty reward
CREATE OR REPLACE FUNCTION public.redeem_loyalty_reward(p_business_id UUID)
RETURNS public.loyalty_progress
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_business RECORD;
  v_progress RECORD;
  v_updated_progress public.loyalty_progress;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Check user has student or customer role
  IF NOT (public.has_role(v_user_id, 'student'::app_role) OR public.has_role(v_user_id, 'customer'::app_role)) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  -- Load business and check loyalty is enabled
  SELECT * INTO v_business
  FROM public.business
  WHERE id = p_business_id;

  IF NOT FOUND OR v_business.loyalty_enabled = FALSE THEN
    RAISE EXCEPTION 'Loyalty not enabled for this business';
  END IF;

  -- Load loyalty progress for this user and business (with row lock)
  SELECT * INTO v_progress
  FROM public.loyalty_progress
  WHERE business_id = p_business_id 
    AND student_user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No stamps to redeem';
  END IF;

  -- Check user has enough stamps
  IF v_progress.stamps_count < v_business.loyalty_stamps_required THEN
    RAISE EXCEPTION 'Not enough stamps to collect reward';
  END IF;

  -- Perform the redemption
  UPDATE public.loyalty_progress
  SET 
    stamps_count = stamps_count - v_business.loyalty_stamps_required,
    rewards_redeemed = rewards_redeemed + 1,
    last_reward_redeemed_at = now()
  WHERE id = v_progress.id
  RETURNING * INTO v_updated_progress;

  RETURN v_updated_progress;
END;
$$;