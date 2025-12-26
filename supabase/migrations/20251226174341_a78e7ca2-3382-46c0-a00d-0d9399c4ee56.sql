-- Add unique constraints for username and friend_code if they don't exist
DO $$ 
BEGIN
  -- Add unique constraint on username (lowercase, case-insensitive)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_username_unique'
  ) THEN
    CREATE UNIQUE INDEX profiles_username_unique ON public.profiles (LOWER(username));
  END IF;
  
  -- Add unique constraint on friend_code
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_friend_code_unique'
  ) THEN
    CREATE UNIQUE INDEX profiles_friend_code_unique ON public.profiles (friend_code);
  END IF;
END $$;

-- Create function to validate and normalize username
CREATE OR REPLACE FUNCTION public.validate_username()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If username is being set or changed
  IF NEW.username IS NOT NULL THEN
    -- Normalize to lowercase
    NEW.username := LOWER(TRIM(NEW.username));
    
    -- Validate format: 3-20 chars, alphanumeric and underscores only
    IF NEW.username !~ '^[a-z0-9_]{3,20}$' THEN
      RAISE EXCEPTION 'Username must be 3-20 characters, lowercase letters, numbers, and underscores only';
    END IF;
    
    -- Prevent changing username if already set (one-time edit only)
    IF OLD.username IS NOT NULL AND OLD.username != '' AND OLD.username != NEW.username THEN
      RAISE EXCEPTION 'Username can only be set once and cannot be changed';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for username validation on update
DROP TRIGGER IF EXISTS validate_username_trigger ON public.profiles;
CREATE TRIGGER validate_username_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_username();