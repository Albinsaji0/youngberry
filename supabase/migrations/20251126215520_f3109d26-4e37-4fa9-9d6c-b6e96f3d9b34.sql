-- Add missing business profile fields
ALTER TABLE public.business
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS postcode text,
ADD COLUMN IF NOT EXISTS banner_url text,
ADD COLUMN IF NOT EXISTS tags text[],
ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;

-- Support request updates already have student_user_id and role from previous migration
-- Just ensure status values are consistent
-- Add a comment column for admin responses
ALTER TABLE public.support_request
ADD COLUMN IF NOT EXISTS admin_response text,
ADD COLUMN IF NOT EXISTS resolved_at timestamp with time zone;