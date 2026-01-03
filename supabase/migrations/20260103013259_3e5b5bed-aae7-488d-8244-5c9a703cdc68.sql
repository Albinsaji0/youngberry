-- Create table: business_follow (students follow businesses)
CREATE TABLE IF NOT EXISTS public.business_follow (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_user_id uuid NOT NULL,
  business_id uuid NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Unique constraint: one follow per student-business pair
ALTER TABLE public.business_follow
ADD CONSTRAINT business_follow_student_business_unique UNIQUE (student_user_id, business_id);

-- Index for follower count queries (by business)
CREATE INDEX IF NOT EXISTS business_follow_business_idx ON public.business_follow (business_id);

-- Index for "my following" list queries (by student)
CREATE INDEX IF NOT EXISTS business_follow_student_idx ON public.business_follow (student_user_id);

-- Enable Row Level Security
ALTER TABLE public.business_follow ENABLE ROW LEVEL SECURITY;

-- RLS: Students can SELECT only their own follows
CREATE POLICY "Students can view their own follows"
ON public.business_follow
FOR SELECT
USING (auth.uid() = student_user_id);

-- RLS: Students can INSERT only their own follows
CREATE POLICY "Students can follow businesses"
ON public.business_follow
FOR INSERT
WITH CHECK (auth.uid() = student_user_id);

-- RLS: Students can DELETE only their own follows
CREATE POLICY "Students can unfollow businesses"
ON public.business_follow
FOR DELETE
USING (auth.uid() = student_user_id);

-- RLS: Admins can manage all follows
CREATE POLICY "Admins can manage all follows"
ON public.business_follow
FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role));