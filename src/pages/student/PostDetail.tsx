import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight, Play, Pause, Tag, Heart, Flame, Star, ThumbsUp, PartyPopper, Cookie, Loader2, MapPin, Share2, CheckCircle2, Video, ChevronDown, ChevronUp, Sparkles, Volume2, VolumeX, Maximize2 } from "lucide-react";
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
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [animatingEmoji, setAnimatingEmoji] = useState<string | null>(null);
  const [dealButtonPressed, setDealButtonPressed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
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

  const handlePlayVideo = useCallback(() => {
    setIsVideoPlaying(true);
    setIsVideoPaused(false);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.play();
      }
    }, 100);
    // Hide controls after 2 seconds
    resetControlsTimeout();
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (!videoRef.current) return;
    
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsVideoPaused(false);
    } else {
      videoRef.current.pause();
      setIsVideoPaused(true);
    }
    setShowControls(true);
    resetControlsTimeout();
  }, []);

  const handleMuteToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  }, [isMuted]);

  const handleFullscreen = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      } else if ((videoRef.current as any).webkitRequestFullscreen) {
        (videoRef.current as any).webkitRequestFullscreen();
      }
    }
  }, []);

  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (!isVideoPaused) {
        setShowControls(false);
      }
    }, 2500);
  }, [isVideoPaused]);

  const isCaptionLong = post?.caption && post.caption.length > 150;

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b">
          <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-3 w-20 mt-1" />
            </div>
          </div>
        </header>
        <div className="max-w-lg mx-auto">
          <Skeleton className="aspect-square w-full" />
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-2xl">
              <Skeleton className="h-14 w-14 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24 mt-1" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex justify-center gap-2 py-3">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-12 rounded-2xl" />
              ))}
            </div>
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
    <div className={`min-h-screen bg-background ${post.deal ? "pb-32" : "pb-20"}`}>
      {/* Header with Merchant Info */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate(-1)} 
            className="shrink-0 hover:bg-muted/80 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          
          {/* Merchant Info in Header - Navigate to business profile */}
          <button 
            className="flex-1 min-w-0 flex items-center gap-3 hover:opacity-80 transition-opacity"
            onClick={() => navigate(`/student/business/${post.business.id}`)}
          >
            <div className="h-10 w-10 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-primary/10 shadow-sm">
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
            <div className="min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <p className="font-semibold truncate">{post.business.name}</p>
                {post.business.is_verified && (
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0 fill-primary/10" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </p>
            </div>
          </button>
          
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleShare} 
            className="shrink-0 hover:bg-muted/80 transition-colors"
          >
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <div className="max-w-lg mx-auto">
        {/* Media Section - Full Width */}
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
                      <Video className="h-16 w-16 text-muted-foreground/40" />
                    </div>
                  )}
                  
                  {/* Play Icon Overlay - Pulsing */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <div className="bg-background/95 backdrop-blur-sm rounded-full p-5 shadow-xl transition-all duration-300 group-hover:scale-110 group-active:scale-90">
                      <Play className="h-10 w-10 text-primary fill-primary animate-pulse" />
                    </div>
                  </div>
                  
                  {/* Video Badge */}
                  <div className="absolute top-4 right-4 bg-black/70 backdrop-blur-sm rounded-xl px-3 py-1.5 flex items-center gap-2">
                    <Video className="h-4 w-4 text-white" />
                    <span className="text-sm font-medium text-white">Video</span>
                    {post.video_duration_seconds && (
                      <span className="text-sm text-white/70">
                        • {Math.floor(post.video_duration_seconds)}s
                      </span>
                    )}
                  </div>
                </button>
              ) : (
                /* Video Player - Tap to toggle play/pause */
                <div 
                  className="relative w-full aspect-square cursor-pointer"
                  onClick={handleTogglePlay}
                >
                  <video
                    ref={videoRef}
                    src={post.media_url}
                    className="w-full h-full object-contain bg-black animate-fade-in"
                    autoPlay
                    muted={isMuted}
                    playsInline
                    loop
                    onPlay={() => setIsVideoPaused(false)}
                    onPause={() => setIsVideoPaused(true)}
                  />

                  {/* Play/Pause Overlay */}
                  <div 
                    className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
                      showControls || isVideoPaused ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <div className={`bg-black/50 backdrop-blur-sm rounded-full p-4 transition-all duration-200 ${
                      isVideoPaused ? "scale-100" : "scale-90"
                    }`}>
                      {isVideoPaused ? (
                        <Play className="h-10 w-10 text-white fill-white" />
                      ) : (
                        <Pause className="h-10 w-10 text-white fill-white" />
                      )}
                    </div>
                  </div>

                  {/* Video Controls Overlay */}
                  <div 
                    className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 flex items-center justify-between transition-opacity duration-300 ${
                      showControls || isVideoPaused ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    {/* Duration Badge */}
                    {post.video_duration_seconds && (
                      <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm rounded-lg px-2 py-1">
                        <Video className="h-3.5 w-3.5 text-white" />
                        <span className="text-xs text-white font-medium">
                          {Math.floor(post.video_duration_seconds)}s
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {/* Mute Toggle */}
                      <button
                        onClick={handleMuteToggle}
                        className="bg-black/50 backdrop-blur-sm rounded-full p-2 transition-transform active:scale-90 pointer-events-auto"
                      >
                        {isMuted ? (
                          <VolumeX className="h-5 w-5 text-white" />
                        ) : (
                          <Volume2 className="h-5 w-5 text-white" />
                        )}
                      </button>

                      {/* Fullscreen Toggle */}
                      <button
                        onClick={handleFullscreen}
                        className="bg-black/50 backdrop-blur-sm rounded-full p-2 transition-transform active:scale-90 pointer-events-auto"
                      >
                        <Maximize2 className="h-5 w-5 text-white" />
                      </button>
                    </div>
                  </div>
                </div>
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

        {/* Content Section */}
        <div className="p-4 space-y-5">
          {/* Merchant Info Card */}
          <button 
            className="w-full flex items-center gap-4 p-4 bg-muted/40 rounded-2xl hover:bg-muted/60 transition-colors text-left"
            onClick={() => {/* Future: navigate to merchant page */}}
          >
            <div className="h-14 w-14 rounded-full bg-background overflow-hidden flex items-center justify-center shadow-md ring-2 ring-primary/10">
              {post.business.logo_url ? (
                <img
                  src={post.business.logo_url}
                  alt={post.business.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold text-muted-foreground">
                  {post.business.name.charAt(0)}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-lg">{post.business.name}</p>
                {post.business.is_verified && (
                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0 fill-primary/10" />
                )}
              </div>
              {post.business.city && (
                <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {post.business.city}
                </p>
              )}
            </div>
            <ArrowRight className="h-5 w-5 text-muted-foreground" />
          </button>

          {/* Caption Section - Expandable */}
          {post.caption && (
            <div className="space-y-2">
              <div 
                className={`overflow-hidden transition-all duration-300 ease-out ${
                  captionExpanded ? "max-h-[500px]" : "max-h-[4.5rem]"
                }`}
              >
                <p className="text-foreground leading-relaxed text-[15px]">
                  {post.caption}
                </p>
              </div>
              {isCaptionLong && (
                <button
                  onClick={() => setCaptionExpanded(!captionExpanded)}
                  className="text-sm text-primary font-medium flex items-center gap-1 hover:underline transition-all active:scale-95"
                >
                  {captionExpanded ? (
                    <>Show less <ChevronUp className="h-4 w-4 transition-transform" /></>
                  ) : (
                    <>Read more <ChevronDown className="h-4 w-4 transition-transform" /></>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Reaction Row */}
          <div className="py-4 border-y border-border/50 space-y-4">
            <div className="flex items-center justify-center gap-2.5">
              {EMOJI_OPTIONS.map(({ emoji }) => (
                <button
                  key={emoji}
                  className={`
                    h-13 w-13 rounded-2xl flex items-center justify-center text-2xl
                    transition-all duration-200 ease-out
                    ${userReaction === emoji 
                      ? "bg-primary/20 ring-2 ring-primary/40 scale-110 shadow-md" 
                      : "bg-muted/60 hover:bg-muted hover:scale-105 active:scale-90"
                    }
                    ${animatingEmoji === emoji ? "animate-scale-in" : ""}
                  `}
                  style={{ height: 52, width: 52 }}
                  onClick={() => handleReaction(emoji)}
                  disabled={reacting}
                  aria-label={`React with ${emoji}`}
                >
                  {reacting && animatingEmoji === emoji ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  ) : (
                    <span className={`transition-transform duration-200 ${userReaction === emoji ? "scale-115" : ""}`}>
                      {emoji}
                    </span>
                  )}
                </button>
              ))}
            </div>
            
            {/* Social Proof Badges */}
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

          {/* Deal Section (if attached) */}
          {post.deal && (
            <div className="pt-2 pb-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-primary">Deal Available</span>
              </div>
              
              <Link 
                to={`/student/deals/${post.deal.id}`}
                className="block"
                onMouseDown={() => setDealButtonPressed(true)}
                onMouseUp={() => setDealButtonPressed(false)}
                onMouseLeave={() => setDealButtonPressed(false)}
                onTouchStart={() => setDealButtonPressed(true)}
                onTouchEnd={() => setDealButtonPressed(false)}
              >
                <div 
                  className={`
                    flex items-center gap-4 p-4 rounded-2xl border border-primary/20 
                    bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5
                    shadow-sm transition-all duration-200
                    ${dealButtonPressed ? "scale-[0.98] shadow-none" : "hover:shadow-md hover:border-primary/30"}
                  `}
                >
                  {/* Deal Image */}
                  {post.deal.deal_image_url ? (
                    <img
                      src={post.deal.deal_image_url}
                      alt={post.deal.title}
                      className="h-16 w-16 rounded-xl object-cover shadow-sm"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-xl bg-primary/15 flex items-center justify-center">
                      <Tag className="h-7 w-7 text-primary" />
                    </div>
                  )}
                  
                  {/* Deal Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground line-clamp-1">{post.deal.title}</p>
                    {(post.deal.discount_percent || post.deal.discount_amount) && (
                      <Badge className="mt-1.5 bg-primary/20 text-primary border-0 font-semibold text-xs">
                        {post.deal.discount_percent
                          ? `${post.deal.discount_percent}% off`
                          : `£${post.deal.discount_amount} off`}
                      </Badge>
                    )}
                  </div>
                  
                  <ArrowRight className="h-5 w-5 text-primary shrink-0" />
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Floating View Deal Button */}
      {post.deal && (
        <div className="fixed bottom-20 left-0 right-0 px-4 pb-4 z-40">
          <div className="max-w-lg mx-auto">
            <Link to={`/student/deals/${post.deal.id}`} className="block">
              <Button 
                size="lg"
                className={`
                  w-full h-14 rounded-full shadow-2xl text-lg font-semibold
                  transition-all duration-200
                  ${dealButtonPressed ? "scale-[0.98]" : "active:scale-[0.98]"}
                `}
              >
                <Tag className="h-5 w-5 mr-2" />
                View Deal
              </Button>
            </Link>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
