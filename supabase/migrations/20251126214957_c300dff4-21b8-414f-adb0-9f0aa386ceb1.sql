-- Add student preferences table
CREATE TABLE IF NOT EXISTS public.student_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notify_new_deals boolean DEFAULT true,
  notify_favourite_deals boolean DEFAULT true,
  notify_updates boolean DEFAULT true,
  default_distance_km numeric DEFAULT 1,
  use_location boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.student_preferences ENABLE ROW LEVEL SECURITY;

-- Users can view their own preferences
CREATE POLICY "Users can view their own preferences"
ON public.student_preferences
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own preferences
CREATE POLICY "Users can insert their own preferences"
ON public.student_preferences
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own preferences
CREATE POLICY "Users can update their own preferences"
ON public.student_preferences
FOR UPDATE
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_student_preferences_updated_at
BEFORE UPDATE ON public.student_preferences
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Extend support_request to support students
ALTER TABLE public.support_request
ALTER COLUMN business_id DROP NOT NULL;

-- Add student_user_id column to support_request
ALTER TABLE public.support_request
ADD COLUMN IF NOT EXISTS student_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add role column to support_request
ALTER TABLE public.support_request
ADD COLUMN IF NOT EXISTS role text DEFAULT 'business';

-- Add constraint to ensure either business_id or student_user_id is set
ALTER TABLE public.support_request
ADD CONSTRAINT support_request_user_check 
CHECK (
  (business_id IS NOT NULL AND student_user_id IS NULL) OR
  (business_id IS NULL AND student_user_id IS NOT NULL)
);

-- Add policy for students to insert their support requests
CREATE POLICY "Students can insert their support requests"
ON public.support_request
FOR INSERT
WITH CHECK (auth.uid() = student_user_id AND role = 'student');

-- Add policy for students to view their support requests
CREATE POLICY "Students can view their support requests"
ON public.support_request
FOR SELECT
USING (auth.uid() = student_user_id);

-- Add phone_number and university to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS phone_number text,
ADD COLUMN IF NOT EXISTS university text;