import { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, Tag, Heart, Flame, Star, ThumbsUp, PartyPopper, Cookie, Loader2, ArrowRight, Users, Video, Volume2, VolumeX } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

interface MerchantPost {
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
  };
  deal?: {
    id: string;
    title: string;
    discount_percent: number | null;
    discount_amount: number | null;
  } | null;
  user_reaction?: string | null;
}

interface PostCardProps {
  post: MerchantPost;
  onReaction: (postId: string, emoji: string) => void;
  isReacting: boolean;
}

const EMOJI_OPTIONS = [
  { emoji: "❤️", icon: Heart, label: "Love" },
  { emoji: "🔥", icon: Flame, label: "Fire" },
  { emoji: "😍", icon: Star, label: "Heart Eyes" },
  { emoji: "👏", icon: ThumbsUp, label: "Clap" },
  { emoji: "🙌", icon: PartyPopper, label: "Celebrate" },
  { emoji: "😋", icon: Cookie, label: "Yummy" },
];

export function PostCard({ post, onReaction, isReacting }: PostCardProps) {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showPlayIcon, setShowPlayIcon] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [animatingEmoji, setAnimatingEmoji] = useState<string | null>(null);

  // Generate thumbnail from video
  useEffect(() => {
    if (post.media_type !== "video" || !post.media_url) return;

    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.src = post.media_url;
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";

    const handleLoadedMetadata = () => {
      const seekTime = Math.min(1, video.duration * 0.1);
      video.currentTime = seekTime;
    };

    const handleSeeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 240;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
          setThumbnailUrl(dataUrl);
        }
      } catch (err) {
        console.error("Error generating thumbnail:", err);
      }
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("seeked", handleSeeked);
    video.load();

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("seeked", handleSeeked);
      video.pause();
      video.src = "";
    };
  }, [post.media_url, post.media_type]);

  // Intersection Observer for auto-play at 50% visibility
  useEffect(() => {
    if (post.media_type !== "video") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const isIntersecting = entry.intersectionRatio >= 0.5;
          setIsVisible(isIntersecting);

          if (isIntersecting && videoRef.current && videoLoaded) {
            videoRef.current.play().catch(() => {});
            setIsPlaying(true);
            // Fade out play icon after auto-play starts
            setTimeout(() => setShowPlayIcon(false), 500);
          } else if (!isIntersecting && videoRef.current) {
            videoRef.current.pause();
            setIsPlaying(false);
            setShowPlayIcon(true);
          }
        });
      },
      { threshold: [0, 0.5, 1] }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [post.media_type, videoLoaded]);

  const handleVideoTap = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
      setShowPlayIcon(true);
    } else {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
      setTimeout(() => setShowPlayIcon(false), 500);
    }
  }, [isPlaying]);

  const handleMuteToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  }, [isMuted]);

  const handleMediaAreaClick = useCallback((e: React.MouseEvent) => {
    // For videos, tap toggles play/pause
    if (post.media_type === "video") {
      handleVideoTap(e);
    } else {
      // For images, navigate to post detail
      navigate(`/student/posts/${post.id}`);
    }
  }, [post.media_type, post.id, navigate, handleVideoTap]);

  const handleNavigateToPost = useCallback(() => {
    navigate(`/student/posts/${post.id}`);
  }, [navigate, post.id]);

  const handleReactionClick = (emoji: string) => {
    setAnimatingEmoji(emoji);
    setTimeout(() => setAnimatingEmoji(null), 300);
    onReaction(post.id, emoji);
  };

  return (
    <Card className="overflow-hidden rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300">
      {/* Post Header - Tappable to go to business profile */}
      <button
        onClick={() => navigate(`/student/business/${post.business.id}`)}
        className="w-full p-3 flex items-center gap-3 hover:bg-muted/30 transition-colors text-left"
      >
        <div className="h-10 w-10 rounded-full bg-muted overflow-hidden flex items-center justify-center ring-2 ring-primary/5">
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
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{post.business.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
          </p>
        </div>
      </button>

      {/* Media Section */}
      <div 
        ref={containerRef}
        className="relative aspect-square bg-muted cursor-pointer overflow-hidden"
        onClick={handleMediaAreaClick}
      >
        {post.media_type === "video" ? (
          <>
            {/* Video Element */}
            <video
              ref={videoRef}
              src={post.media_url}
              className={`h-full w-full object-cover transition-opacity duration-500 ${
                videoLoaded ? "opacity-100" : "opacity-0"
              }`}
              muted={isMuted}
              playsInline
              loop
              preload="metadata"
              onLoadedData={() => setVideoLoaded(true)}
              poster={thumbnailUrl || undefined}
            />

            {/* Thumbnail Fallback (while video loads) */}
            {!videoLoaded && thumbnailUrl && (
              <img
                src={thumbnailUrl}
                alt="Video thumbnail"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}

            {/* Gradient overlay when not playing for better visibility */}
            {!videoLoaded && !thumbnailUrl && (
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center">
                <Video className="h-12 w-12 text-muted-foreground/50" />
              </div>
            )}

            {/* Play/Pause Icon Overlay */}
            <div 
              className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
                showPlayIcon || !isPlaying ? "opacity-100" : "opacity-0"
              }`}
            >
              <div className={`bg-black/50 backdrop-blur-sm rounded-full p-3 transition-transform duration-200 ${
                isPlaying ? "scale-90" : "scale-100"
              }`}>
                {isPlaying ? (
                  <Pause className="h-8 w-8 text-white fill-white" />
                ) : (
                  <Play className={`h-8 w-8 text-white fill-white ${!videoLoaded ? "animate-pulse" : ""}`} />
                )}
              </div>
            </div>

            {/* Video Badge */}
            <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded-lg px-2 py-1 flex items-center gap-1.5">
              <Video className="h-3.5 w-3.5 text-white" />
              <span className="text-xs font-medium text-white">Video</span>
              {post.video_duration_seconds && (
                <span className="text-xs text-white/70">
                  {Math.floor(post.video_duration_seconds)}s
                </span>
              )}
            </div>

            {/* Mute Toggle Button */}
            {videoLoaded && (
              <button
                onClick={handleMuteToggle}
                className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm rounded-full p-2 transition-transform active:scale-90"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-white" />
                ) : (
                  <Volume2 className="h-4 w-4 text-white" />
                )}
              </button>
            )}

            {/* Tap to view detail hint - shows briefly on video */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNavigateToPost();
              }}
              className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 text-xs text-white font-medium transition-transform active:scale-95"
            >
              View Post
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <img
            src={post.media_url}
            alt={post.caption || "Post"}
            className="h-full w-full object-cover transition-transform duration-200 active:scale-[0.98]"
          />
        )}
      </div>

      {/* Caption & Reactions */}
      <CardContent className="p-3 space-y-3">
        {post.caption && (
          <p className="text-sm line-clamp-2">{post.caption}</p>
        )}
        
        {/* Go to Deal Button - only if deal attached */}
        {post.deal && (
          <Link to={`/student/deals/${post.deal.id}`}>
            <Button variant="outline" size="sm" className="w-full gap-2 rounded-xl hover:bg-primary/5 transition-colors">
              <Tag className="h-4 w-4" />
              View Deal
              {post.deal.discount_percent
                ? ` – ${post.deal.discount_percent}% off`
                : post.deal.discount_amount
                ? ` – £${post.deal.discount_amount} off`
                : ""}
              <ArrowRight className="h-4 w-4 ml-auto" />
            </Button>
          </Link>
        )}
        
        {/* Reaction Bar with Animations */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            {EMOJI_OPTIONS.map(({ emoji }) => (
              <Button
                key={emoji}
                variant="ghost"
                size="sm"
                className={`h-9 w-9 p-0 rounded-xl transition-all duration-200 ${
                  post.user_reaction === emoji 
                    ? "bg-primary/15 ring-2 ring-primary/30 scale-110" 
                    : "hover:bg-muted active:scale-90"
                } ${animatingEmoji === emoji ? "scale-125" : ""}`}
                onClick={() => handleReactionClick(emoji)}
                disabled={isReacting}
              >
                {isReacting && animatingEmoji === emoji ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span className={`text-lg transition-transform duration-150 ${
                    animatingEmoji === emoji ? "scale-125" : ""
                  }`}>
                    {emoji}
                  </span>
                )}
              </Button>
            ))}
          </div>
          {post.reaction_count > 0 && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Users className="h-3 w-3" />
              <span className="tabular-nums">{post.reaction_count}</span> student{post.reaction_count !== 1 ? "s" : ""} reacted
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
