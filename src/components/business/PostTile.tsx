import { Play } from "lucide-react";

interface PostTileProps {
  id: string;
  mediaUrl: string;
  mediaType: string;
  onClick?: (id: string) => void;
}

/**
 * Grid tile for business posts (Instagram-style)
 * - Image: shows thumbnail
 * - Video: shows thumbnail with play icon overlay (no video player in grid)
 */
export function PostTile({ id, mediaUrl, mediaType, onClick }: PostTileProps) {
  const isVideo = mediaType === "video";

  return (
    <button
      onClick={() => onClick?.(id)}
      className="relative aspect-square w-full overflow-hidden bg-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
    >
      {isVideo ? (
        <>
          {/* Video thumbnail - use poster or first frame */}
          <video
            src={mediaUrl}
            className="h-full w-full object-cover"
            muted
            playsInline
            preload="metadata"
          />
          {/* Play icon overlay */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-lg">
              <Play className="h-5 w-5 text-foreground fill-current ml-0.5" />
            </div>
          </div>
        </>
      ) : (
        <img
          src={mediaUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform hover:scale-105"
        />
      )}
    </button>
  );
}
