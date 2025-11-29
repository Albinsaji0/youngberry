-- Update redemption RLS policies to allow both students and customers
DROP POLICY IF EXISTS "Students can insert their own redemptions" ON public.redemption;
DROP POLICY IF EXISTS "Students can view their redemptions" ON public.redemption;

CREATE POLICY "Consumers can insert their own redemptions"
ON public.redemption
FOR INSERT
TO authenticated
WITH CHECK (
  (auth.uid() = student_user_id) AND 
  (has_role(auth.uid(), 'student'::app_role) OR has_role(auth.uid(), 'customer'::app_role))
);

CREATE POLICY "Consumers can view their redemptions"
ON public.redemption
FOR SELECT
TO authenticated
USING (
  auth.uid() = student_user_id
);

-- Update loyalty_progress RLS policies to allow both students and customers
DROP POLICY IF EXISTS "Students can view their own loyalty progress" ON public.loyalty_progress;

CREATE POLICY "Consumers can view their own loyalty progress"
ON public.loyalty_progress
FOR SELECT
TO authenticated
USING (
  (auth.uid() = student_user_id) AND
  (has_role(auth.uid(), 'student'::app_role) OR has_role(auth.uid(), 'customer'::app_role))
);

-- Add comments for clarity on the column naming
COMMENT ON COLUMN public.redemption.student_user_id IS 'User ID of the consumer (student or customer) who redeemed';
COMMENT ON COLUMN public.loyalty_progress.student_user_id IS 'User ID of the consumer (student or customer) with loyalty progress';