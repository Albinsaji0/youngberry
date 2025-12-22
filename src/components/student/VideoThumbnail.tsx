import { useState, useEffect, useRef } from "react";
import { Play } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface VideoThumbnailProps {
  videoUrl: string;
  alt?: string;
  className?: string;
  showPlayIcon?: boolean;
  duration?: number | null;
}

export function VideoThumbnail({ 
  videoUrl, 
  alt = "Video thumbnail", 
  className = "",
  showPlayIcon = true,
  duration
}: VideoThumbnailProps) {
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!videoUrl) {
      setLoading(false);
      setError(true);
      return;
    }

    const video = document.createElement("video");
    videoRef.current = video;
    video.crossOrigin = "anonymous";
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";

    const handleLoadedMetadata = () => {
      // Seek to 1 second or 10% of video duration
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
          setThumbnail(dataUrl);
          setLoading(false);
        }
      } catch (err) {
        console.error("Error generating video thumbnail:", err);
        setError(true);
        setLoading(false);
      }
    };

    const handleError = () => {
      console.error("Error loading video for thumbnail");
      setError(true);
      setLoading(false);
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);

    video.load();

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
      video.pause();
      video.src = "";
    };
  }, [videoUrl]);

  if (loading) {
    return <Skeleton className={`${className} bg-muted`} />;
  }

  if (error || !thumbnail) {
    // Fallback to video gradient placeholder with play icon
    return (
      <div className={`${className} bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center relative`}>
        {showPlayIcon && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-black/50 rounded-full p-2">
              <Play className="h-6 w-6 text-white fill-white" />
            </div>
          </div>
        )}
        {duration && (
          <div className="absolute bottom-1 right-1 bg-black/70 rounded px-1 py-0.5">
            <span className="text-[10px] text-white">{duration}s</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`${className} relative`}>
      <img
        src={thumbnail}
        alt={alt}
        className="h-full w-full object-cover"
      />
      {showPlayIcon && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-black/50 rounded-full p-2">
            <Play className="h-6 w-6 text-white fill-white" />
          </div>
        </div>
      )}
      {duration && (
        <div className="absolute bottom-1 right-1 bg-black/70 rounded px-1 py-0.5">
          <span className="text-[10px] text-white">{duration}s</span>
        </div>
      )}
    </div>
  );
}
