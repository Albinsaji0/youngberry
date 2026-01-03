import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Play, Pause, Video, CheckCircle2, Volume2, VolumeX, Maximize2, Tag } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useVideoThumbnail } from "@/hooks/useVideoThumbnail";

interface PostDetail {
  id: string;
  business_id: string;
  caption: string | null;
  media_url: string;
  media_type: "image" | "video";
  video_duration_seconds: number | null;
  deal_id: string | null;
  reaction_count: number;
  created_at: string;
  business: {
    id: string;
    name: string;
    logo_url: string | null;
    is_verified: boolean | null;
  };
  deal?: {
    id: string;
    title: string;
  } | null;
}

export default function BusinessPostDetailPage() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showControls, setShowControls] = useState(true);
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
      const { data, error } = await supabase
        .from("merchant_post")
        .select(`
          id,
          business_id,
          caption,
          media_url,
          media_type,
          video_duration_seconds,
          deal_id,
          reaction_count,
          created_at,
          business:business_id (
            id,
            name,
            logo_url,
            is_verified
          ),
          deal:deal_id (
            id,
            title
          )
        `)
        .eq("id", postId)
        .single();

      if (error) throw error;
      setPost(data as PostDetail);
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

  const handlePlayVideo = useCallback(() => {
    setIsVideoPlaying(true);
    setIsVideoPaused(false);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.play();
      }
    }, 100);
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

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-20 mt-1" />
          </div>
        </div>
        <Skeleton className="aspect-square w-full max-w-lg rounded-2xl" />
        <Skeleton className="h-4 w-full max-w-lg" />
        <Skeleton className="h-4 w-2/3 max-w-lg" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="font-semibold">Post not found</span>
        </div>
        <p className="text-muted-foreground">This post is no longer available.</p>
        <Button onClick={() => navigate("/business/media")}>
          Back to Media
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
          className="shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <div className="h-10 w-10 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-primary/10">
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

        <div className="min-w-0 flex-1">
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

        {/* Reaction count badge */}
        {post.reaction_count > 0 && (
          <Badge variant="secondary" className="shrink-0">
            ❤️ {post.reaction_count}
          </Badge>
        )}
      </div>

      {/* Media */}
      <div className="relative bg-black rounded-2xl overflow-hidden max-w-lg">
        {post.media_type === "video" ? (
          <div className="relative">
            {!isVideoPlaying ? (
              <button
                onClick={handlePlayVideo}
                className="relative w-full aspect-square focus:outline-none group"
                aria-label="Play video"
              >
                {thumbnail ? (
                  <img
                    src={thumbnail}
                    alt="Video thumbnail"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center">
                    <Video className="h-16 w-16 text-muted-foreground/40" />
                  </div>
                )}

                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <div className="bg-background/95 backdrop-blur-sm rounded-full p-5 shadow-xl transition-all group-hover:scale-110">
                    <Play className="h-10 w-10 text-primary fill-primary" />
                  </div>
                </div>

                {post.video_duration_seconds && (
                  <div className="absolute top-4 right-4 bg-black/70 backdrop-blur-sm rounded-xl px-3 py-1.5 flex items-center gap-2">
                    <Video className="h-4 w-4 text-white" />
                    <span className="text-sm font-medium text-white">
                      {Math.floor(post.video_duration_seconds)}s
                    </span>
                  </div>
                )}
              </button>
            ) : (
              <div
                className="relative w-full aspect-square cursor-pointer"
                onClick={handleTogglePlay}
              >
                <video
                  ref={videoRef}
                  src={post.media_url}
                  className="w-full h-full object-contain bg-black"
                  autoPlay
                  muted={isMuted}
                  playsInline
                  loop
                  onPlay={() => setIsVideoPaused(false)}
                  onPause={() => setIsVideoPaused(true)}
                />

                <div
                  className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
                    showControls || isVideoPaused ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div className="bg-black/50 backdrop-blur-sm rounded-full p-4">
                    {isVideoPaused ? (
                      <Play className="h-10 w-10 text-white fill-white" />
                    ) : (
                      <Pause className="h-10 w-10 text-white fill-white" />
                    )}
                  </div>
                </div>

                <div
                  className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 flex items-center justify-between transition-opacity duration-300 ${
                    showControls || isVideoPaused ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div />
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleMuteToggle}
                      className="p-2 bg-black/50 backdrop-blur-sm rounded-full hover:bg-black/70 transition-colors"
                    >
                      {isMuted ? (
                        <VolumeX className="h-5 w-5 text-white" />
                      ) : (
                        <Volume2 className="h-5 w-5 text-white" />
                      )}
                    </button>
                    <button
                      onClick={handleFullscreen}
                      className="p-2 bg-black/50 backdrop-blur-sm rounded-full hover:bg-black/70 transition-colors"
                    >
                      <Maximize2 className="h-5 w-5 text-white" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <img
            src={post.media_url}
            alt={post.caption || "Post image"}
            className="w-full aspect-square object-cover"
          />
        )}
      </div>

      {/* Caption */}
      {post.caption && (
        <p className="text-foreground max-w-lg whitespace-pre-wrap">{post.caption}</p>
      )}

      {/* Deal attachment */}
      {post.deal && (
        <div className="max-w-lg">
          <Button
            variant="outline"
            className="w-full justify-start gap-3"
            onClick={() => navigate(`/business/deals/${post.deal!.id}`)}
          >
            <Tag className="h-4 w-4 text-primary" />
            <span className="truncate">Attached deal: {post.deal.title}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
