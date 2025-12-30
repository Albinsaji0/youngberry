-- Remove overly permissive public SELECT policy on redemption table
-- Students will still be able to view their own redemptions via "Consumers can view their redemptions" policy

DROP POLICY IF EXISTS "Anyone can view redemptions" ON public.redemption;