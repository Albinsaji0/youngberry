-- Create event tracking table for observability
CREATE TABLE public.event_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  role TEXT,
  event_type TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for efficient querying
CREATE INDEX idx_event_log_user_id ON event_log(user_id);
CREATE INDEX idx_event_log_event_type ON event_log(event_type);
CREATE INDEX idx_event_log_created_at ON event_log(created_at DESC);
CREATE INDEX idx_event_log_entity ON event_log(entity_type, entity_id);

-- RLS policies
ALTER TABLE public.event_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all event logs"
  ON public.event_log FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can insert their own events"
  ON public.event_log FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Add last_redeemed_at to track redemption timestamps for spam prevention
ALTER TABLE public.redemption
ADD COLUMN IF NOT EXISTS last_action_at TIMESTAMPTZ DEFAULT now();

-- Add index for last action timestamp
CREATE INDEX idx_redemption_last_action ON redemption(student_user_id, last_action_at DESC);