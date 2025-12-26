import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { ReactNode } from "react";

export interface Friend {
  id: string;
  name: string;
  avatarEmoji: string;
  moment?: string;
  lastActiveMinutes: number;
  lat: number;
  lng: number;
}

interface FriendMarkerProps {
  friend: Friend;
  isGlowing?: boolean;
  onSelect: (friend: Friend) => void;
}

const MOMENT_ICONS: Record<string, string> = {
  food: "🍔",
  coffee: "☕",
  party: "🎉",
  study: "📚",
  shopping: "🛍️",
  gym: "💪",
};

export function FriendMarker({ friend, isGlowing, onSelect }: FriendMarkerProps) {
  const momentIcon = friend.moment ? MOMENT_ICONS[friend.moment] || "✨" : null;

  const createIcon = () => {
    const glowClass = isGlowing ? "animate-pulse-glow" : "";
    
    return L.divIcon({
      className: "custom-marker",
      html: `
        <div class="relative animate-float">
          ${momentIcon ? `<div class="absolute -top-6 left-1/2 -translate-x-1/2 text-lg bg-card rounded-full px-1.5 py-0.5 shadow-md">${momentIcon}</div>` : ""}
          <div class="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-2xl shadow-lg border-2 border-card ${glowClass}" style="display: flex; align-items: center; justify-content: center;">
            ${friend.avatarEmoji}
          </div>
          <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-green-500 rounded-full border-2 border-card"></div>
        </div>
      `,
      iconSize: [48, 60],
      iconAnchor: [24, 60],
    });
  };

  return (
    <Marker
      position={[friend.lat, friend.lng]}
      icon={createIcon()}
      eventHandlers={{
        click: () => onSelect(friend),
      }}
    />
  );
}

export function FriendBottomSheet({ friend, onClose }: { friend: Friend; onClose: () => void }) {
  const momentIcon = friend.moment ? MOMENT_ICONS[friend.moment] || "✨" : null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[1000] animate-slide-up">
      <div className="bg-card rounded-t-3xl shadow-2xl p-6 pb-8 max-w-lg mx-auto">
        <div className="w-12 h-1 bg-muted rounded-full mx-auto mb-4" onClick={onClose} />
        
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-3xl shadow-lg">
            {friend.avatarEmoji}
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-foreground">{friend.name}</h3>
            <p className="text-sm text-muted-foreground">
              Active {friend.lastActiveMinutes < 5 
                ? "just now" 
                : `${friend.lastActiveMinutes} mins ago`}
            </p>
          </div>
        </div>

        {friend.moment && (
          <div className="mt-4 flex items-center gap-2 bg-muted/50 rounded-xl px-4 py-3">
            <span className="text-2xl">{momentIcon}</span>
            <span className="text-sm font-medium text-foreground capitalize">
              {friend.moment} moment
            </span>
          </div>
        )}
      </div>
    </div>
  );
}