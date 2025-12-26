import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Circle, CircleMarker, useMap } from "react-leaflet";
import { Button } from "@/components/ui/button";
import { Users, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BottomNav } from "@/components/student/BottomNav";
import { MapModeSwitcher, MapMode } from "@/components/student/map/MapModeSwitcher";
import { LocationPrivacyToggle } from "@/components/student/map/LocationPrivacyToggle";
import { FriendMarker, Friend, FriendBottomSheet } from "@/components/student/map/FriendMarker";
import { PlaceMarker, Place, PlaceBottomSheet } from "@/components/student/map/PlaceMarker";
import { MapFriendsPanel } from "@/components/student/map/MapFriendsPanel";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER: [number, number] = [51.5074, -0.1278];
const DEFAULT_ZOOM = 14;

function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, DEFAULT_ZOOM);
  }, [center, map]);
  return null;
}

export default function MapView() {
  const [mode, setMode] = useState<MapMode>("places");
  const [isSharing, setIsSharing] = useState(true);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [showFriendsPanel, setShowFriendsPanel] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);

  useEffect(() => {
    initializeMap();
  }, []);

  const initializeMap = async () => {
    setLoading(true);
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setUserLocation([position.coords.latitude, position.coords.longitude]);
          },
          () => {
            setUserLocation(DEFAULT_CENTER);
          }
        );
      } else {
        setUserLocation(DEFAULT_CENTER);
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("share_location_with_friends")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profile) {
        setIsSharing(profile.share_location_with_friends ?? true);
      }

      await Promise.all([fetchFriends(), fetchPlaces()]);
    } catch (err) {
      console.error("Error initializing map:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFriends = async () => {
    try {
      const { data, error } = await supabase.rpc("get_visible_friends");
      if (error) throw error;

      const mappedFriends: Friend[] = (data || []).map((f: any, idx: number) => ({
        id: f.user_id,
        name: f.username || "Unknown",
        avatarEmoji: "😊",
        lastActiveMinutes: f.last_active_at
          ? Math.floor((Date.now() - new Date(f.last_active_at).getTime()) / 60000)
          : 999,
        lat: f.approximate_lat || DEFAULT_CENTER[0] + (Math.random() - 0.5) * 0.02,
        lng: f.approximate_lng || DEFAULT_CENTER[1] + (Math.random() - 0.5) * 0.02,
      }));

      setFriends(mappedFriends);
    } catch (err) {
      console.error("Error fetching friends:", err);
    }
  };

  const fetchPlaces = async () => {
    try {
      const { data, error } = await supabase
        .from("business")
        .select("id, name, category, address, latitude, longitude, logo_url")
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .eq("is_suspended", false)
        .limit(50);

      if (error) throw error;

      const { data: deals } = await supabase
        .from("deal")
        .select("business_id, title")
        .eq("status", "active");

      const dealsByBusiness = (deals || []).reduce((acc: Record<string, any[]>, deal) => {
        if (!acc[deal.business_id]) acc[deal.business_id] = [];
        acc[deal.business_id].push(deal);
        return acc;
      }, {});

      const mappedPlaces: Place[] = (data || []).map((b: any) => ({
        id: b.id,
        name: b.name,
        category: b.category || "other",
        address: b.address || "",
        lat: b.latitude,
        lng: b.longitude,
        logoUrl: b.logo_url,
        activeDealsCount: dealsByBusiness[b.id]?.length || 0,
        topDeal: dealsByBusiness[b.id]?.[0]?.title,
      }));

      setPlaces(mappedPlaces);
    } catch (err) {
      console.error("Error fetching places:", err);
    }
  };

  const handleSharingToggle = async (sharing: boolean) => {
    setIsSharing(sharing);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase
        .from("profiles")
        .update({ share_location_with_friends: sharing })
        .eq("user_id", user.id);

      toast.success(sharing ? "Location sharing enabled" : "Location hidden from friends");
    } catch (err) {
      console.error("Error updating sharing:", err);
    }
  };

  const mapCenter = userLocation || DEFAULT_CENTER;

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <div className="h-screen w-full relative">
        <MapContainer
          center={mapCenter}
          zoom={DEFAULT_ZOOM}
          className="h-full w-full z-0"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapController center={mapCenter} />

          {userLocation && (
            <CircleMarker
              center={userLocation}
              radius={8}
              pathOptions={{
                color: "hsl(var(--primary))",
                fillColor: "hsl(var(--primary))",
                fillOpacity: 1,
              }}
            />
          )}

          {userLocation && isSharing && (
            <Circle
              center={userLocation}
              radius={500}
              pathOptions={{
                color: "hsl(var(--primary))",
                fillColor: "hsl(var(--primary))",
                fillOpacity: 0.1,
                weight: 2,
                dashArray: "5, 10",
              }}
            />
          )}

          {mode === "friends" &&
            friends.map((friend) => (
              <FriendMarker
                key={friend.id}
                friend={friend}
                onSelect={setSelectedFriend}
              />
            ))}

          {mode === "places" &&
            places.map((place) => (
              <PlaceMarker
                key={place.id}
                place={place}
                onSelect={setSelectedPlace}
              />
            ))}
        </MapContainer>

        <LocationPrivacyToggle isSharing={isSharing} onToggle={handleSharingToggle} />

        <MapModeSwitcher mode={mode} onModeChange={setMode} />

        {mode === "friends" && (
          <Button
            onClick={() => setShowFriendsPanel(true)}
            className="fixed bottom-36 right-4 z-[1000] rounded-full shadow-lg"
            size="icon"
          >
            <Users className="h-5 w-5" />
          </Button>
        )}

        {selectedFriend && (
          <FriendBottomSheet
            friend={selectedFriend}
            onClose={() => setSelectedFriend(null)}
          />
        )}

        {selectedPlace && (
          <PlaceBottomSheet
            place={selectedPlace}
            onClose={() => setSelectedPlace(null)}
          />
        )}

        <BottomNav />
      </div>

      <MapFriendsPanel
        open={showFriendsPanel}
        onOpenChange={setShowFriendsPanel}
        onFriendSelect={(friendId) => {
          const friend = friends.find((f) => f.id === friendId);
          if (friend) setSelectedFriend(friend);
          setShowFriendsPanel(false);
        }}
      />
    </>
  );
}
