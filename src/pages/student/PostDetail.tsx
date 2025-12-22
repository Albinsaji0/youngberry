import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight, Play, Tag, Heart, Flame, Star, ThumbsUp, PartyPopper, Cookie, Loader2, MapPin, Share2, CheckCircle2, Video, ChevronDown, ChevronUp } from "lucide-react";
import { BottomNav } from "@/components/student/BottomNav";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { SocialProofBadge } from "@/components/student/SocialProofBadge";
import { useVideoThumbnail } from "@/hooks/useVideoThumbnail";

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
    is_verified: boolean | null;
  };
  deal?: {
    id: string;
    title: string;
    description: string | null;
    discount_percent: number | null;
    discount_amount: number | null;
    deal_image_url: string | null;
    redemption_count: number;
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
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [animatingEmoji, setAnimatingEmoji] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const thumbnail = useVideoThumbnail(post?.media_type === "video" ? post.media_url : null);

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
            address,
            is_verified
          ),
          deal:deal_id (
            id,
            title,
            description,
            discount_percent,
            discount_amount,
            deal_image_url,
            redemption_count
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
      setAnimatingEmoji(emoji);

      // Reset animation after duration
      setTimeout(() => setAnimatingEmoji(null), 300);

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

  const handlePlayVideo = () => {
    setIsVideoPlaying(true);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.play();
      }
    }, 100);
  };

  const isCaptionLong = post?.caption && post.caption.length > 150;

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b">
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
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24 mt-1" />
              </div>
            </div>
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
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b">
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
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0 flex items-center gap-3">
            {/* Merchant Logo in Header */}
            <div className="h-9 w-9 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-background shadow-sm">
              {post.business.logo_url ? (
                <img
                  src={post.business.logo_url}
                  alt={post.business.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-sm font-semibold text-muted-foreground">
                  {post.business.name.charAt(0)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-semibold truncate">{post.business.name}</p>
                {post.business.is_verified && (
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleShare} className="shrink-0">
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <div className="max-w-lg mx-auto">
        {/* Media Section */}
        <div className="relative bg-black">
          {post.media_type === "video" ? (
            <div className="relative">
              {!isVideoPlaying ? (
                /* Thumbnail with Play Overlay */
                <button
                  onClick={handlePlayVideo}
                  className="relative w-full aspect-square focus:outline-none group"
                  aria-label="Play video"
                >
                  {/* Thumbnail */}
                  {thumbnail ? (
                    <img
                      src={thumbnail}
                      alt="Video thumbnail"
                      className="w-full h-full object-cover transition-transform duration-200 group-active:scale-[0.98]"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center">
                      <Video className="h-12 w-12 text-muted-foreground/50" />
                    </div>
                  )}
                  
                  {/* Play Icon Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <div className="bg-background/90 backdrop-blur-sm rounded-full p-4 shadow-lg transition-all duration-200 group-hover:scale-110 group-active:scale-95 animate-pulse">
                      <Play className="h-8 w-8 text-primary fill-primary" />
                    </div>
                  </div>
                  
                  {/* Video Badge */}
                  <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-sm rounded-lg px-2 py-1 flex items-center gap-1.5">
                    <Video className="h-3.5 w-3.5 text-white" />
                    <span className="text-xs font-medium text-white">Video</span>
                    {post.video_duration_seconds && (
                      <span className="text-xs text-white/80">
                        {Math.floor(post.video_duration_seconds)}s
                      </span>
                    )}
                  </div>
                </button>
              ) : (
                /* Video Player */
                <video
                  ref={videoRef}
                  src={post.media_url}
                  className="w-full aspect-square object-contain bg-black animate-fade-in"
                  controls
                  autoPlay
                  playsInline
                />
              )}
            </div>
          ) : (
            /* Image */
            <img
              src={post.media_url}
              alt={post.caption || "Post"}
              className="w-full aspect-square object-cover"
            />
          )}
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Merchant Info Card */}
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-2xl">
            <div className="h-14 w-14 rounded-full bg-background overflow-hidden flex items-center justify-center shadow-sm ring-2 ring-background">
              {post.business.logo_url ? (
                <img
                  src={post.business.logo_url}
                  alt={post.business.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xl font-semibold text-muted-foreground">
                  {post.business.name.charAt(0)}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-semibold text-lg">{post.business.name}</p>
                {post.business.is_verified && (
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                )}
              </div>
              {post.business.city && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {post.business.city}
                </p>
              )}
            </div>
          </div>

          {/* Caption */}
          {post.caption && (
            <div className="space-y-1">
              <p className={`text-foreground leading-relaxed ${!captionExpanded && isCaptionLong ? "line-clamp-3" : ""}`}>
                {post.caption}
              </p>
              {isCaptionLong && (
                <button
                  onClick={() => setCaptionExpanded(!captionExpanded)}
                  className="text-sm text-primary font-medium flex items-center gap-1 hover:underline transition-all"
                >
                  {captionExpanded ? (
                    <>Show less <ChevronUp className="h-4 w-4" /></>
                  ) : (
                    <>Read more <ChevronDown className="h-4 w-4" /></>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Reaction Row */}
          <div className="py-3 border-y space-y-3">
            <div className="flex items-center justify-center gap-2">
              {EMOJI_OPTIONS.map(({ emoji }) => (
                <button
                  key={emoji}
                  className={`
                    h-12 w-12 rounded-2xl flex items-center justify-center text-2xl
                    transition-all duration-200 
                    ${userReaction === emoji 
                      ? "bg-primary/15 ring-2 ring-primary/30 scale-110" 
                      : "bg-muted/50 hover:bg-muted active:scale-90"
                    }
                    ${animatingEmoji === emoji ? "animate-scale-in" : ""}
                  `}
                  onClick={() => handleReaction(emoji)}
                  disabled={reacting}
                  aria-label={`React with ${emoji}`}
                >
                  {reacting && animatingEmoji === emoji ? (
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  ) : (
                    <span className={`transition-transform ${userReaction === emoji ? "scale-110" : ""}`}>
                      {emoji}
                    </span>
                  )}
                </button>
              ))}
            </div>
            
            {/* Social Proof */}
            <div className="flex items-center justify-center gap-3 flex-wrap">
              {reactionCount > 0 && (
                <SocialProofBadge type="reactions" count={reactionCount} />
              )}
              {post.deal?.redemption_count && post.deal.redemption_count > 0 && (
                <SocialProofBadge type="redemptions" count={post.deal.redemption_count} />
              )}
              {post.city && reactionCount >= 5 && (
                <SocialProofBadge type="popular" city={post.city} />
              )}
            </div>
          </div>

          {/* Deal CTA */}
          {post.deal && (
            <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 shadow-lg shadow-primary/5">
              <CardContent className="p-4 space-y-4">
                <div className="flex items-start gap-3">
                  {post.deal.deal_image_url ? (
                    <img
                      src={post.deal.deal_image_url}
                      alt={post.deal.title}
                      className="h-20 w-20 rounded-xl object-cover shadow-sm"
                    />
                  ) : (
                    <div className="h-20 w-20 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Tag className="h-8 w-8 text-primary/50" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Tag className="h-4 w-4 text-primary" />
                      <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                        Deal Attached
                      </span>
                    </div>
                    <p className="font-semibold text-lg line-clamp-2 leading-tight">{post.deal.title}</p>
                    {(post.deal.discount_percent || post.deal.discount_amount) && (
                      <Badge className="mt-2 bg-primary/20 text-primary border-0 font-semibold">
                        {post.deal.discount_percent
                          ? `${post.deal.discount_percent}% off`
                          : `£${post.deal.discount_amount} off`}
                      </Badge>
                    )}
                  </div>
                </div>
                <Link to={`/student/deals/${post.deal.id}`} className="block">
                  <Button 
                    className="w-full gap-2 h-12 text-base font-semibold rounded-2xl shadow-md transition-all duration-200 active:scale-[0.98]"
                    size="lg"
                  >
                    Take me to the deal
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Sticky Deal CTA (if deal exists and scrolled past) */}
      {post.deal && (
        <div className="fixed bottom-16 left-0 right-0 p-3 bg-background/95 backdrop-blur-sm border-t z-40 max-w-lg mx-auto">
          <Link to={`/student/deals/${post.deal.id}`} className="block">
            <Button 
              className="w-full gap-2 h-12 text-base font-semibold rounded-2xl shadow-lg transition-all duration-200 active:scale-[0.98]"
              size="lg"
            >
              <Tag className="h-5 w-5" />
              View Deal
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
