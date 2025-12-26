-- Allow users to view profiles of their friends
CREATE POLICY "Users can view friend profiles"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM friendship f
    WHERE (
      (f.user_id_a = auth.uid() AND f.user_id_b = profiles.user_id) OR
      (f.user_id_b = auth.uid() AND f.user_id_a = profiles.user_id)
    )
  )
);