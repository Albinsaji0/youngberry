-- Add username and friend_code to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS username text UNIQUE,
ADD COLUMN IF NOT EXISTS friend_code text UNIQUE,
ADD COLUMN IF NOT EXISTS avatar_url text,
ADD COLUMN IF NOT EXISTS show_on_map boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS share_location_with_friends boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS last_active_at timestamp with time zone DEFAULT now(),
ADD COLUMN IF NOT EXISTS approximate_lat numeric,
ADD COLUMN IF NOT EXISTS approximate_lng numeric;

-- Create index for username lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_friend_code ON public.profiles(friend_code);

-- Create friend_request_status enum
DO $$ BEGIN
  CREATE TYPE friend_request_status AS ENUM ('pending', 'accepted', 'declined', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create friend_request table
CREATE TABLE IF NOT EXISTS public.friend_request (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status friend_request_status NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT friend_request_no_self_request CHECK (sender_user_id != receiver_user_id),
  CONSTRAINT friend_request_unique_pending UNIQUE (sender_user_id, receiver_user_id)
);

-- Create friendship table
CREATE TABLE IF NOT EXISTS public.friendship (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id_a uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id_b uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT friendship_no_self_friend CHECK (user_id_a != user_id_b),
  CONSTRAINT friendship_ordered_pair CHECK (user_id_a < user_id_b),
  CONSTRAINT friendship_unique_pair UNIQUE (user_id_a, user_id_b)
);

-- Create blocked_friend table for hiding specific friends
CREATE TABLE IF NOT EXISTS public.blocked_friend (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT blocked_friend_no_self_block CHECK (user_id != blocked_user_id),
  CONSTRAINT blocked_friend_unique UNIQUE (user_id, blocked_user_id)
);

-- Enable RLS
ALTER TABLE public.friend_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendship ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_friend ENABLE ROW LEVEL SECURITY;

-- RLS policies for friend_request
CREATE POLICY "Users can view their own friend requests"
  ON public.friend_request FOR SELECT
  USING (auth.uid() = sender_user_id OR auth.uid() = receiver_user_id);

CREATE POLICY "Users can send friend requests"
  ON public.friend_request FOR INSERT
  WITH CHECK (auth.uid() = sender_user_id);

CREATE POLICY "Users can update their own friend requests"
  ON public.friend_request FOR UPDATE
  USING (auth.uid() = sender_user_id OR auth.uid() = receiver_user_id);

CREATE POLICY "Users can delete their own sent requests"
  ON public.friend_request FOR DELETE
  USING (auth.uid() = sender_user_id);

-- RLS policies for friendship
CREATE POLICY "Users can view their friendships"
  ON public.friendship FOR SELECT
  USING (auth.uid() = user_id_a OR auth.uid() = user_id_b);

CREATE POLICY "Users can create friendships via function"
  ON public.friendship FOR INSERT
  WITH CHECK (auth.uid() = user_id_a OR auth.uid() = user_id_b);

CREATE POLICY "Users can delete their friendships"
  ON public.friendship FOR DELETE
  USING (auth.uid() = user_id_a OR auth.uid() = user_id_b);

-- RLS policies for blocked_friend
CREATE POLICY "Users can view their blocked friends"
  ON public.blocked_friend FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can block friends"
  ON public.blocked_friend FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unblock friends"
  ON public.blocked_friend FOR DELETE
  USING (auth.uid() = user_id);

-- Function to generate unique friend code
CREATE OR REPLACE FUNCTION public.generate_friend_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_code text;
  code_exists boolean;
BEGIN
  LOOP
    -- Generate 6 character alphanumeric code
    new_code := upper(substring(md5(random()::text) from 1 for 6));
    
    -- Check if code already exists
    SELECT EXISTS(SELECT 1 FROM profiles WHERE friend_code = new_code) INTO code_exists;
    
    EXIT WHEN NOT code_exists;
  END LOOP;
  
  RETURN new_code;
END;
$$;

-- Function to accept friend request and create friendship
CREATE OR REPLACE FUNCTION public.accept_friend_request(request_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request RECORD;
  v_user_a uuid;
  v_user_b uuid;
BEGIN
  -- Get the request
  SELECT * INTO v_request
  FROM friend_request
  WHERE id = request_id AND receiver_user_id = auth.uid() AND status = 'pending';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or not authorized';
  END IF;
  
  -- Order user IDs for friendship table constraint
  IF v_request.sender_user_id < v_request.receiver_user_id THEN
    v_user_a := v_request.sender_user_id;
    v_user_b := v_request.receiver_user_id;
  ELSE
    v_user_a := v_request.receiver_user_id;
    v_user_b := v_request.sender_user_id;
  END IF;
  
  -- Update request status
  UPDATE friend_request
  SET status = 'accepted', updated_at = now()
  WHERE id = request_id;
  
  -- Create friendship (ignore if exists)
  INSERT INTO friendship (user_id_a, user_id_b)
  VALUES (v_user_a, v_user_b)
  ON CONFLICT (user_id_a, user_id_b) DO NOTHING;
  
  RETURN true;
END;
$$;

-- Function to get user by friend code
CREATE OR REPLACE FUNCTION public.get_user_by_friend_code(code text)
RETURNS TABLE(user_id uuid, username text, avatar_url text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.user_id, p.username, p.avatar_url
  FROM profiles p
  WHERE p.friend_code = upper(code)
  LIMIT 1;
$$;

-- Function to search users by username
CREATE OR REPLACE FUNCTION public.search_users_by_username(search_term text)
RETURNS TABLE(user_id uuid, username text, avatar_url text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.user_id, p.username, p.avatar_url
  FROM profiles p
  WHERE p.username ILIKE '%' || search_term || '%'
  AND p.user_id != auth.uid()
  LIMIT 10;
$$;

-- Function to get friends with map visibility
CREATE OR REPLACE FUNCTION public.get_visible_friends()
RETURNS TABLE(
  user_id uuid,
  username text,
  avatar_url text,
  last_active_at timestamp with time zone,
  approximate_lat numeric,
  approximate_lng numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.user_id,
    p.username,
    p.avatar_url,
    p.last_active_at,
    p.approximate_lat,
    p.approximate_lng
  FROM profiles p
  JOIN friendship f ON (
    (f.user_id_a = auth.uid() AND f.user_id_b = p.user_id) OR
    (f.user_id_b = auth.uid() AND f.user_id_a = p.user_id)
  )
  WHERE p.show_on_map = true
    AND p.share_location_with_friends = true
    AND p.last_active_at > now() - interval '60 minutes'
    AND p.approximate_lat IS NOT NULL
    AND p.approximate_lng IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM blocked_friend bf
      WHERE bf.user_id = auth.uid() AND bf.blocked_user_id = p.user_id
    );
$$;

-- Update trigger for profiles updated_at
CREATE OR REPLACE FUNCTION public.update_profile_timestamp()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Trigger to generate friend_code on profile insert if not set
CREATE OR REPLACE FUNCTION public.set_friend_code_on_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.friend_code IS NULL THEN
    NEW.friend_code := public.generate_friend_code();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_friend_code_trigger ON public.profiles;
CREATE TRIGGER set_friend_code_trigger
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_friend_code_on_insert();

-- Generate friend codes for existing profiles that don't have one
UPDATE public.profiles
SET friend_code = public.generate_friend_code()
WHERE friend_code IS NULL;