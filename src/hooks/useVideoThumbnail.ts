import { useState, useEffect } from "react";

export function useVideoThumbnail(videoUrl: string | null): string | null {
  const [thumbnail, setThumbnail] = useState<string | null>(null);

  useEffect(() => {
    if (!videoUrl) {
      setThumbnail(null);
      return;
    }

    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";

    const handleLoadedData = () => {
      // Seek to 1 second or 25% of video, whichever is smaller
      const seekTime = Math.min(1, video.duration * 0.25);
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
          const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
          setThumbnail(dataUrl);
        }
      } catch (error) {
        console.error("Error generating video thumbnail:", error);
        setThumbnail(null);
      } finally {
        video.remove();
      }
    };

    const handleError = () => {
      console.error("Error loading video for thumbnail");
      setThumbnail(null);
      video.remove();
    };

    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);

    video.load();

    return () => {
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
      video.remove();
    };
  }, [videoUrl]);

  return thumbnail;
}
