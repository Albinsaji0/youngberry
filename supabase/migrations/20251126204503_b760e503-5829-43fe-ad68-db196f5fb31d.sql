-- Add new fields to deal table for enhanced features
ALTER TABLE public.deal
ADD COLUMN IF NOT EXISTS image_urls text[],
ADD COLUMN IF NOT EXISTS max_redemptions_per_student integer,
ADD COLUMN IF NOT EXISTS cooldown_days integer,
ADD COLUMN IF NOT EXISTS exclusions_text text,
ADD COLUMN IF NOT EXISTS tags text[];

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  deal_id uuid REFERENCES public.deal(id) ON DELETE CASCADE,
  business_id uuid REFERENCES public.business(id) ON DELETE CASCADE,
  read_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on notifications
ALTER TABLE public.notification ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "Users can view their own notifications"
ON public.notification
FOR SELECT
USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications"
ON public.notification
FOR UPDATE
USING (auth.uid() = user_id);

-- Admins can insert notifications
CREATE POLICY "Admins can insert notifications"
ON public.notification
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create favourites table
CREATE TABLE IF NOT EXISTS public.favourite (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  business_id uuid REFERENCES public.business(id) ON DELETE CASCADE,
  deal_id uuid REFERENCES public.deal(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, business_id, deal_id)
);

-- Enable RLS on favourites
ALTER TABLE public.favourite ENABLE ROW LEVEL SECURITY;

-- Users can manage their own favourites
CREATE POLICY "Users can view their own favourites"
ON public.favourite
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own favourites"
ON public.favourite
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own favourites"
ON public.favourite
FOR DELETE
USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_notification_user_id ON public.notification(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_read_at ON public.notification(read_at) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_favourite_user_id ON public.favourite(user_id);
CREATE INDEX IF NOT EXISTS idx_deal_tags ON public.deal USING GIN(tags);