import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, useMap, CircleMarker, Circle, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { supabase } from "@/integrations/supabase/client";
import { BottomNav } from "@/components/student/BottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MapPin, Users, Store, Loader2, X, Tag, ChevronRight, UserPlus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { MapFriendsPanel } from "@/components/student/map/MapFriendsPanel";

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

type MapMode = "friends" | "places";

interface VisibleFriend {
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  last_active_at: string | null;
  approximate_lat: number;
  approximate_lng: number;
}

interface Place {
  id: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  logo_url: string | null;
  deal_count: number;
  top_deal: string | null;
}

// Component to handle map centering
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
    <div style="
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

// Create custom place marker icon
function createPlaceIcon(category: string) {
  const categoryEmoji: Record<string, string> = {
    food: "🍔",
    cafe: "☕",
    coffee: "☕",
    restaurant: "🍽️",
    bar: "🍺",
    nightlife: "🎉",
    retail: "🛍️",
    beauty: "💅",
    fitness: "💪",
    entertainment: "🎬",
    other: "📍",
  };
  
  const emoji = categoryEmoji[category.toLowerCase()] || categoryEmoji.other;
  
  const html = `
    <div style="
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: white;
      border: 2px solid hsl(var(--border));
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
    ">
      ${emoji}
    </div>
  `;
  
  return L.divIcon({
    html,
    className: 'place-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

export default function StudentMapView() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<MapMode>("friends");
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState(false);
  const [friends, setFriends] = useState<VisibleFriend[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<VisibleFriend | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [friendsPanelOpen, setFriendsPanelOpen] = useState(false);

  // Default center (London)
  const defaultCenter: [number, number] = [51.515, -0.09];

  useEffect(() => {
    getUserLocation();
    fetchVisibleFriends();
    fetchPlaces();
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

  const fetchPlaces = async () => {
    try {
      // Get businesses with coordinates
      const { data: businesses, error: bizError } = await supabase
        .from("business")
        .select("id, name, category, latitude, longitude, logo_url")
        .not("latitude", "is", null)
        .not("longitude", "is", null);

      if (bizError) throw bizError;

      // Get active deals count for each business
      const placesWithDeals = await Promise.all(
        (businesses || []).map(async (biz) => {
          const { data: deals, count } = await supabase
            .from("deal")
            .select("title, discount_percent, discount_amount", { count: "exact" })
            .eq("business_id", biz.id)
            .eq("status", "active")
            .limit(1);

          const topDeal = deals?.[0]
            ? deals[0].discount_percent
              ? `${deals[0].discount_percent}% off`
              : deals[0].discount_amount
              ? `£${deals[0].discount_amount} off`
              : deals[0].title
            : null;

          return {
            id: biz.id,
            name: biz.name,
            category: biz.category || "other",
            lat: biz.latitude!,
            lng: biz.longitude!,
            logo_url: biz.logo_url,
            deal_count: count || 0,
            top_deal: topDeal,
          };
        })
      );

      // Only show places with active deals
      setPlaces(placesWithDeals.filter((p) => p.deal_count > 0));
    } catch (err) {
      console.error("Error fetching places:", err);
    }
  };

  const getActiveText = (lastActiveAt: string | null) => {
    if (!lastActiveAt) return "Recently active";
    return `Active ${formatDistanceToNow(new Date(lastActiveAt), { addSuffix: false })} ago`;
  };

  const handleViewDeals = (businessId: string) => {
    navigate(`/student/deals?business=${businessId}`);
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

        {/* Friend markers - only in friends mode */}
        {mode === "friends" && friends.map((friend) => (
          <Marker
            key={friend.user_id}
            position={[friend.approximate_lat, friend.approximate_lng]}
            icon={createFriendIcon(
              friend.username?.charAt(0).toUpperCase() || "?",
              friend.avatar_url
            )}
            eventHandlers={{
              click: () => {
                setSelectedFriend(friend);
                setSelectedPlace(null);
              },
            }}
          />
        ))}

        {/* Place markers - only in places mode */}
        {mode === "places" && places.map((place) => (
          <Marker
            key={place.id}
            position={[place.lat, place.lng]}
            icon={createPlaceIcon(place.category)}
            eventHandlers={{
              click: () => {
                setSelectedPlace(place);
                setSelectedFriend(null);
              },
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

      {/* Top Controls */}
      {!loading && (
        <div className="absolute top-4 inset-x-4 z-[400] flex items-center justify-between gap-2">
          {/* Mode Switcher */}
          <div className="bg-card/95 backdrop-blur-sm rounded-full p-1 shadow-lg border border-border/50 flex gap-1">
            <button
              onClick={() => {
                setMode("friends");
                setSelectedPlace(null);
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all",
                mode === "friends"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Users className="h-4 w-4" />
              Friends
              {friends.length > 0 && (
                <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                  {friends.length}
                </Badge>
              )}
            </button>
            <button
              onClick={() => {
                setMode("places");
                setSelectedFriend(null);
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all",
                mode === "places"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Store className="h-4 w-4" />
              Places
              {places.length > 0 && (
                <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                  {places.length}
                </Badge>
              )}
            </button>
          </div>

          {/* Friends Button */}
          <Button
            onClick={() => setFriendsPanelOpen(true)}
            size="sm"
            variant="outline"
            className="bg-card/95 backdrop-blur-sm shadow-lg border-border/50 rounded-full h-10 px-4"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Manage
          </Button>
        </div>
      )}

      {/* Empty State - Friends mode */}
      {!loading && mode === "friends" && friends.length === 0 && !selectedFriend && (
        <div className="absolute top-20 inset-x-4 z-[400]">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">No friends nearby</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Add friends and enable location sharing to see each other on the map!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Empty State - Places mode */}
      {!loading && mode === "places" && places.length === 0 && !selectedPlace && (
        <div className="absolute top-20 inset-x-4 z-[400]">
          <Card className="bg-card/95 backdrop-blur-sm border-border/50 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <Store className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">No deals nearby</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Check back soon for deals from local businesses!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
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
          <div className="fixed bottom-24 inset-x-4 z-[999] max-w-md mx-auto animate-fade-in">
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

      {/* Selected Place Card */}
      {selectedPlace && (
        <>
          <div
            className="fixed inset-0 z-[998]"
            onClick={() => setSelectedPlace(null)}
          />
          <div className="fixed bottom-24 inset-x-4 z-[999] max-w-md mx-auto animate-fade-in">
            <Card className="bg-card border-border shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1">
                    <Avatar className="h-12 w-12 rounded-xl border border-border">
                      <AvatarImage src={selectedPlace.logo_url || undefined} />
                      <AvatarFallback className="rounded-xl bg-muted">
                        <Store className="h-5 w-5 text-muted-foreground" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground truncate">
                        {selectedPlace.name}
                      </h3>
                      {selectedPlace.top_deal && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <Tag className="h-3.5 w-3.5 text-primary" />
                          <span className="text-sm text-primary font-medium">
                            {selectedPlace.top_deal}
                          </span>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {selectedPlace.deal_count} active {selectedPlace.deal_count === 1 ? "deal" : "deals"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedPlace(null)}
                    className="p-2 rounded-full hover:bg-muted transition-colors"
                  >
                    <X className="h-5 w-5 text-muted-foreground" />
                  </button>
                </div>
                <Button
                  className="w-full mt-3"
                  onClick={() => handleViewDeals(selectedPlace.id)}
                >
                  View deals
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Friends Panel */}
      <MapFriendsPanel
        open={friendsPanelOpen}
        onOpenChange={(open) => {
          setFriendsPanelOpen(open);
          // Refresh friends data when panel closes
          if (!open) {
            fetchVisibleFriends();
          }
        }}
      />

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
}
