import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight, Play, Tag, Heart, Flame, Star, ThumbsUp, PartyPopper, Cookie, Loader2, Users, MapPin, Share2 } from "lucide-react";
import { BottomNav } from "@/components/student/BottomNav";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface PostDetail {
  id: string;
  business_id: string;
  caption: string | null;
  media_url: string;
  media_type: "image" | "video";
  video_duration_seconds: number | null;
  deal_id: string | null;
  city: string;
  category: string | null;
  reaction_count: number;
  created_at: string;
  business: {
    id: string;
    name: string;
    logo_url: string | null;
    city: string | null;
    address: string | null;
  };
  deal?: {
    id: string;
    title: string;
    description: string | null;
    discount_percent: number | null;
    discount_amount: number | null;
    deal_image_url: string | null;
  } | null;
}

const EMOJI_OPTIONS = [
  { emoji: "❤️", icon: Heart, label: "Love" },
  { emoji: "🔥", icon: Flame, label: "Fire" },
  { emoji: "😍", icon: Star, label: "Heart Eyes" },
  { emoji: "👏", icon: ThumbsUp, label: "Clap" },
  { emoji: "🙌", icon: PartyPopper, label: "Celebrate" },
  { emoji: "😋", icon: Cookie, label: "Yummy" },
];

export default function PostDetailPage() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [reacting, setReacting] = useState(false);
  const [reactionCount, setReactionCount] = useState(0);

  useEffect(() => {
    if (postId) {
      fetchPost();
    }
  }, [postId]);

  const fetchPost = async () => {
    if (!postId) return;
    
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("merchant_post")
        .select(`
          *,
          business:business_id (
            id,
            name,
            logo_url,
            city,
            address
          ),
          deal:deal_id (
            id,
            title,
            description,
            discount_percent,
            discount_amount,
            deal_image_url
          )
        `)
        .eq("id", postId)
        .single();

      if (error) throw error;
      setPost(data as PostDetail);
      setReactionCount(data.reaction_count || 0);

      // Fetch user's reaction
      if (user) {
        const { data: reactionData } = await supabase
          .from("post_reaction")
          .select("emoji")
          .eq("post_id", postId)
          .eq("user_id", user.id)
          .single();
        
        if (reactionData) {
          setUserReaction(reactionData.emoji);
        }
      }
    } catch (error) {
      console.error("Error fetching post:", error);
      toast({
        title: "Error",
        description: "Couldn't load post. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (emoji: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to react to posts.",
          variant: "destructive",
        });
        return;
      }

      setReacting(true);

      if (userReaction === emoji) {
        // Remove reaction
        const { error } = await supabase
          .from("post_reaction")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        
        if (error) throw error;
        setUserReaction(null);
        setReactionCount(prev => Math.max(0, prev - 1));
      } else {
        // Add/update reaction
        if (userReaction) {
          await supabase
            .from("post_reaction")
            .delete()
            .eq("post_id", postId)
            .eq("user_id", user.id);
        }
        
        const { error } = await supabase
          .from("post_reaction")
          .insert({
            post_id: postId,
            user_id: user.id,
            emoji,
          });
        
        if (error) throw error;
        
        const wasReacted = userReaction !== null;
        setUserReaction(emoji);
        if (!wasReacted) {
          setReactionCount(prev => prev + 1);
        }
      }
    } catch (error) {
      console.error("Error toggling reaction:", error);
      toast({
        title: "Error",
        description: "Couldn't update reaction. Please try again.",
        variant: "destructive",
      });
    } finally {
      setReacting(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share && post) {
      try {
        await navigator.share({
          title: post.business.name,
          text: post.caption || `Check out this post from ${post.business.name}`,
          url: window.location.href,
        });
      } catch (err) {
        // User cancelled
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="sticky top-0 z-50 bg-background border-b">
          <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Skeleton className="h-6 w-32" />
          </div>
        </header>
        <div className="max-w-lg mx-auto">
          <Skeleton className="aspect-square w-full" />
          <div className="p-4 space-y-4">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="sticky top-0 z-50 bg-background border-b">
          <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <span className="font-semibold">Post not found</span>
          </div>
        </header>
        <div className="max-w-lg mx-auto p-4 text-center">
          <p className="text-muted-foreground">This post is no longer available.</p>
          <Button className="mt-4" onClick={() => navigate("/student/home")}>
            Go to Home
          </Button>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate">{post.business.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={handleShare}>
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <div className="max-w-lg mx-auto">
        {/* Media */}
        <div className="relative bg-muted">
          {post.media_type === "video" ? (
            <div className="relative">
              <video
                src={post.media_url}
                className="w-full max-h-[70vh] object-contain bg-black"
                controls
                autoPlay
                playsInline
              />
            </div>
          ) : (
            <img
              src={post.media_url}
              alt={post.caption || "Post"}
              className="w-full max-h-[70vh] object-contain"
            />
          )}
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Business Info */}
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-muted overflow-hidden flex items-center justify-center">
              {post.business.logo_url ? (
                <img
                  src={post.business.logo_url}
                  alt={post.business.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-lg font-semibold text-muted-foreground">
                  {post.business.name.charAt(0)}
                </span>
              )}
            </div>
            <div className="flex-1">
              <p className="font-semibold">{post.business.name}</p>
              {post.business.city && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {post.business.city}
                </p>
              )}
            </div>
          </div>

          {/* Caption */}
          {post.caption && (
            <p className="text-foreground">{post.caption}</p>
          )}

          {/* Reaction Bar */}
          <div className="flex items-center justify-between py-2 border-y">
            <div className="flex items-center gap-1">
              {EMOJI_OPTIONS.map(({ emoji }) => (
                <Button
                  key={emoji}
                  variant="ghost"
                  size="sm"
                  className={`h-10 w-10 p-0 ${userReaction === emoji ? "bg-primary/10 ring-2 ring-primary/20" : ""}`}
                  onClick={() => handleReaction(emoji)}
                  disabled={reacting}
                >
                  {reacting && userReaction === emoji ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span className="text-xl">{emoji}</span>
                  )}
                </Button>
              ))}
            </div>
            {reactionCount > 0 && (
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Users className="h-4 w-4" />
                {reactionCount} student{reactionCount !== 1 ? "s" : ""} reacted
              </span>
            )}
          </div>

          {/* Deal CTA */}
          {post.deal && (
            <Card className="overflow-hidden border-primary/20 bg-primary/5">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  {post.deal.deal_image_url && (
                    <img
                      src={post.deal.deal_image_url}
                      alt={post.deal.title}
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium text-primary">Deal Attached</span>
                    </div>
                    <p className="font-semibold mt-1 line-clamp-2">{post.deal.title}</p>
                    {(post.deal.discount_percent || post.deal.discount_amount) && (
                      <Badge variant="secondary" className="mt-1">
                        {post.deal.discount_percent
                          ? `${post.deal.discount_percent}% off`
                          : `£${post.deal.discount_amount} off`}
                      </Badge>
                    )}
                  </div>
                </div>
                <Link to={`/student/deals/${post.deal.id}`} className="block">
                  <Button className="w-full gap-2">
                    Take me to the deal
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
