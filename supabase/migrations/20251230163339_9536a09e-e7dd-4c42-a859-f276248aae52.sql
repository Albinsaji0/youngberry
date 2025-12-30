-- Add mood/moment fields to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS active_moment text NULL,
ADD COLUMN IF NOT EXISTS active_moment_updated_at timestamptz NULL;

-- Create index for querying users by active moment
CREATE INDEX IF NOT EXISTS profiles_active_moment_idx ON public.profiles (active_moment);