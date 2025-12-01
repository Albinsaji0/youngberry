-- Allow business owners to delete their own deals
CREATE POLICY "Business owners can delete their own deals"
ON public.deal
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.business
    WHERE business.id = deal.business_id
      AND business.owner_user_id = auth.uid()
  )
);