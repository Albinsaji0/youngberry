import { useEffect, useState } from "react";
import { MapContainer, TileLayer, useMap, CircleMarker, Circle, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/student/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Users, Loader2, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface VisibleFriend {
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  last_active_at: string | null;
  approximate_lat: number;
  approximate_lng: number;
}

// Component to handle map centering on user location
function MapController({ center }: { center: [number, number] | null }) {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.flyTo(center, 15, { duration: 1.5 });
    }
  }, [center, map]);
  
  return null;
}

// Create custom friend marker icon
function createFriendIcon(initial: string, avatarUrl?: string | null) {
  const html = `
    <div class="friend-marker-icon" style="
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.8));
      border: 3px solid white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 600;
      font-size: 16px;
      ${avatarUrl ? `background-image: url(${avatarUrl}); background-size: cover; background-position: center;` : ''}
    ">
      ${avatarUrl ? '' : initial}
    </div>
  `;
  
  return L.divIcon({
    html,
    className: 'friend-marker',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

export default function StudentMapView() {
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState(false);
  const [friends, setFriends] = useState<VisibleFriend[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<VisibleFriend | null>(null);

  // Default center (London)
  const defaultCenter: [number, number] = [51.515, -0.09];

  useEffect(() => {
    getUserLocation();
    fetchVisibleFriends();
  }, []);

  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(true);
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLoading(false);
      },
      () => {
        setLocationError(true);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const fetchVisibleFriends = async () => {
    try {
      const { data, error } = await supabase.rpc("get_visible_friends");
      
      if (error) throw error;
      
      setFriends(data || []);
    } catch (err) {
      console.error("Error fetching visible friends:", err);
    }
  };

  const getActiveText = (lastActiveAt: string | null) => {
    if (!lastActiveAt) return "Recently active";
    return `Active ${formatDistanceToNow(new Date(lastActiveAt), { addSuffix: false })} ago`;
  };

  return (
    <div className="fixed inset-0 bg-background">
      {/* Map */}
      <MapContainer
        center={userLocation ? [userLocation.lat, userLocation.lng] : defaultCenter}
        zoom={15}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        <MapController center={userLocation ? [userLocation.lat, userLocation.lng] : null} />

        {/* User's approximate location indicator */}
        {userLocation && (
          <>
            {/* Outer glow circle */}
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={100}
              pathOptions={{
                color: "hsl(var(--primary))",
                fillColor: "hsl(var(--primary))",
                fillOpacity: 0.1,
                weight: 1,
                opacity: 0.3,
              }}
            />
            {/* Inner circle */}
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={8}
              pathOptions={{
                color: "white",
                fillColor: "hsl(var(--primary))",
                fillOpacity: 1,
                weight: 3,
              }}
            />
          </>
        )}

        {/* Friend markers */}
        {friends.map((friend) => (
          <Marker
            key={friend.user_id}
            position={[friend.approximate_lat, friend.approximate_lng]}
            icon={createFriendIcon(
              friend.username?.charAt(0).toUpperCase() || "?",
              friend.avatar_url
            )}
            eventHandlers={{
              click: () => setSelectedFriend(friend),
            }}
          />
        ))}
      </MapContainer>

      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-[500]">
          <div className="bg-card rounded-2xl p-6 shadow-xl flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-foreground font-medium">Finding your location...</span>
          </div>
        </div>
      )}

      {/* Empty State Card - only show if no friends visible */}
      {!loading && friends.length === 0 && (
        <div className="absolute top-4 inset-x-4 z-[400]">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">Your Campus Map</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {locationError 
                      ? "Enable location to see your position on the map"
                      : "No friends nearby right now. Add friends and enable location sharing to see each other!"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Friends count indicator */}
      {!loading && friends.length > 0 && (
        <div className="absolute top-4 left-4 z-[400]">
          <div className="bg-card/95 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg border border-border/50 flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">
              {friends.length} {friends.length === 1 ? "friend" : "friends"} nearby
            </span>
          </div>
        </div>
      )}

      {/* Location indicator label */}
      {userLocation && !loading && (
        <div className="absolute bottom-24 left-4 z-[400]">
          <div className="bg-card/95 backdrop-blur-sm rounded-full px-3 py-1.5 shadow-lg border border-border/50 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-medium text-muted-foreground">Your area</span>
          </div>
        </div>
      )}

      {/* Selected Friend Card */}
      {selectedFriend && (
        <>
          <div
            className="fixed inset-0 z-[998]"
            onClick={() => setSelectedFriend(null)}
          />
          <div className="fixed bottom-24 inset-x-4 z-[999] max-w-md mx-auto animate-slide-up">
            <Card className="bg-card border-border shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 border-2 border-primary/20">
                      <AvatarImage src={selectedFriend.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                        {selectedFriend.username?.charAt(0).toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-foreground">
                        @{selectedFriend.username || "Unknown"}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {getActiveText(selectedFriend.last_active_at)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedFriend(null)}
                    className="p-2 rounded-full hover:bg-muted transition-colors"
                  >
                    <X className="h-5 w-5 text-muted-foreground" />
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
}
