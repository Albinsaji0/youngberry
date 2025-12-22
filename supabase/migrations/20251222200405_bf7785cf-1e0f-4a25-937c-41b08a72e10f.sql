-- Create merchant_post table for Home feed
CREATE TABLE public.merchant_post (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id uuid NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
    caption text,
    media_url text NOT NULL,
    media_type text NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
    video_duration_seconds integer,
    deal_id uuid REFERENCES public.deal(id) ON DELETE SET NULL,
    city text NOT NULL,
    reaction_count integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.merchant_post ENABLE ROW LEVEL SECURITY;

-- RLS Policies for merchant_post
-- Anyone can view posts (public feed)
CREATE POLICY "Anyone can view posts"
ON public.merchant_post
FOR SELECT
USING (true);

-- Business owners can insert posts for their business
CREATE POLICY "Business owners can insert their posts"
ON public.merchant_post
FOR INSERT
WITH CHECK (EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = merchant_post.business_id
    AND business.owner_user_id = auth.uid()
));

-- Business owners can update their posts
CREATE POLICY "Business owners can update their posts"
ON public.merchant_post
FOR UPDATE
USING (EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = merchant_post.business_id
    AND business.owner_user_id = auth.uid()
));

-- Business owners can delete their posts
CREATE POLICY "Business owners can delete their posts"
ON public.merchant_post
FOR DELETE
USING (EXISTS (
    SELECT 1 FROM public.business
    WHERE business.id = merchant_post.business_id
    AND business.owner_user_id = auth.uid()
));

-- Admins can manage all posts
CREATE POLICY "Admins can manage all posts"
ON public.merchant_post
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create post_reaction table
CREATE TABLE public.post_reaction (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id uuid NOT NULL REFERENCES public.merchant_post(id) ON DELETE CASCADE,
    user_id uuid NOT NULL,
    emoji text NOT NULL CHECK (emoji IN ('❤️', '🔥', '😍', '👏', '🙌', '😋')),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE (post_id, user_id)
);

-- Enable RLS
ALTER TABLE public.post_reaction ENABLE ROW LEVEL SECURITY;

-- RLS Policies for post_reaction
-- Anyone can view reactions
CREATE POLICY "Anyone can view reactions"
ON public.post_reaction
FOR SELECT
USING (true);

-- Students/customers can add reactions
CREATE POLICY "Students can add reactions"
ON public.post_reaction
FOR INSERT
WITH CHECK (
    auth.uid() = user_id
    AND (has_role(auth.uid(), 'student'::app_role) OR has_role(auth.uid(), 'customer'::app_role))
);

-- Users can delete their own reactions
CREATE POLICY "Users can delete their own reactions"
ON public.post_reaction
FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger to update reaction count on merchant_post
CREATE OR REPLACE FUNCTION public.update_post_reaction_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.merchant_post
        SET reaction_count = reaction_count + 1
        WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.merchant_post
        SET reaction_count = GREATEST(0, reaction_count - 1)
        WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER update_reaction_count
AFTER INSERT OR DELETE ON public.post_reaction
FOR EACH ROW
EXECUTE FUNCTION public.update_post_reaction_count();

-- Add updated_at trigger for merchant_post
CREATE TRIGGER update_merchant_post_updated_at
BEFORE UPDATE ON public.merchant_post
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for post media
INSERT INTO storage.buckets (id, name, public)
VALUES ('post-media', 'post-media', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for post-media bucket
CREATE POLICY "Anyone can view post media"
ON storage.objects
FOR SELECT
USING (bucket_id = 'post-media');

CREATE POLICY "Business owners can upload post media"
ON storage.objects
FOR INSERT
WITH CHECK (
    bucket_id = 'post-media'
    AND has_role(auth.uid(), 'business'::app_role)
);

CREATE POLICY "Business owners can delete their post media"
ON storage.objects
FOR DELETE
USING (
    bucket_id = 'post-media'
    AND has_role(auth.uid(), 'business'::app_role)
);