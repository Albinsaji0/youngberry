import { useEffect, useState, useMemo, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { BottomNav } from "@/components/student/BottomNav";
import { MapModeSwitcher, MapMode } from "@/components/student/map/MapModeSwitcher";
import { FriendMarker, FriendBottomSheet, Friend } from "@/components/student/map/FriendMarker";
import { PlaceMarker, PlaceBottomSheet, Place } from "@/components/student/map/PlaceMarker";
import { PlacesList } from "@/components/student/map/PlacesList";
import { LocationPrivacyToggle, LocationPrivacySheet } from "@/components/student/map/LocationPrivacyToggle";
import { haversineDistanceMeters } from "@/lib/utils";
import { ChevronUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Component to handle map centering
function MapController({ center }: { center: [number, number] | null }) {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.flyTo(center, 14, { duration: 1 });
    }
  }, [center, map]);
  
  return null;
}

// Mock friends data for MVP (will be replaced with real data)
const MOCK_FRIENDS: Friend[] = [
  { id: "1", name: "Alex", avatarEmoji: "😎", moment: "coffee", lastActiveMinutes: 3, lat: 51.515, lng: -0.09 },
  { id: "2", name: "Sam", avatarEmoji: "🤓", moment: "study", lastActiveMinutes: 15, lat: 51.512, lng: -0.095 },
  { id: "3", name: "Jamie", avatarEmoji: "🎉", lastActiveMinutes: 45, lat: 51.518, lng: -0.085 },
];

export default function StudentMapView() {
  const [mode, setMode] = useState<MapMode>("friends");
  const [places, setPlaces] = useState<Place[]>([]);
  const [friends] = useState<Friend[]>(MOCK_FRIENDS);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocationSharing, setIsLocationSharing] = useState(false);
  const [showPrivacySheet, setShowPrivacySheet] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [showPlacesList, setShowPlacesList] = useState(true);
  const [activeMoment, setActiveMoment] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number] | null>(null);

  // Default center (London)
  const defaultCenter: [number, number] = [51.515, -0.09];

  useEffect(() => {
    fetchPlaces();
    getUserLocation();
  }, []);

  const getUserLocation = () => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(loc);
        setMapCenter([loc.lat, loc.lng]);
      },
      () => {
        // Silently fail, use default center
      }
    );
  };

  const fetchPlaces = async () => {
    setLoading(true);
    try {
      const { data: businessData, error } = await supabase
        .from("business")
        .select("id, name, category, address, city, postcode, latitude, longitude, logo_url");

      if (error) throw error;

      // Fetch deal counts for each business
      const placesWithDeals = await Promise.all(
        (businessData || [])
          .filter(b => b.latitude && b.longitude)
          .map(async (business) => {
            const { data: deals, count } = await supabase
              .from("deal")
              .select("*", { count: "exact" })
              .eq("business_id", business.id)
              .eq("status", "active")
              .order("is_boosted", { ascending: false })
              .limit(1);

            const topDeal = deals?.[0]
              ? deals[0].discount_percent
                ? `${deals[0].discount_percent}% off`
                : deals[0].discount_amount
                ? `£${deals[0].discount_amount} off`
                : deals[0].title
              : null;

            return {
              id: business.id,
              name: business.name,
              category: business.category || "other",
              address: [business.address, business.city, business.postcode].filter(Boolean).join(", "),
              lat: business.latitude!,
              lng: business.longitude!,
              logoUrl: business.logo_url || undefined,
              activeDealsCount: count || 0,
              topDeal: topDeal || undefined,
            } as Place;
          })
      );

      setPlaces(placesWithDeals.filter((p) => p.activeDealsCount > 0));
    } catch (error) {
      console.error("Error fetching places:", error);
      toast({
        title: "Error",
        description: "Couldn't load places",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Sort places by distance if user location is available
  const sortedPlaces = useMemo(() => {
    if (!userLocation) return places;

    return [...places]
      .map((place) => ({
        ...place,
        distance: haversineDistanceMeters(userLocation.lat, userLocation.lng, place.lat, place.lng),
      }))
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  }, [places, userLocation]);

  // Filter friends by moment and activity
  const visibleFriends = useMemo(() => {
    return friends.filter((f) => f.lastActiveMinutes <= 60);
  }, [friends]);

  // Highlight friends/places based on active moment
  const highlightedPlaces = useMemo(() => {
    if (!activeMoment) return [];
    const momentToCategory: Record<string, string[]> = {
      coffee: ["cafe", "coffee"],
      food: ["food", "restaurant"],
      party: ["nightlife", "bar"],
      study: ["cafe", "library"],
    };
    const categories = momentToCategory[activeMoment] || [];
    return places.filter((p) => categories.includes(p.category.toLowerCase())).map((p) => p.id);
  }, [activeMoment, places]);

  const handleSelectPlace = (place: Place) => {
    setSelectedPlace(place);
    setMapCenter([place.lat, place.lng]);
  };

  const handleLocationSharingToggle = (sharing: boolean) => {
    setIsLocationSharing(sharing);
    if (sharing) {
      toast({
        title: "Location sharing enabled",
        description: "Friends can now see your approximate area",
      });
    } else {
      toast({
        title: "Location sharing disabled",
        description: "You're now hidden from the map",
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-background">
      {/* Map */}
      <MapContainer
        center={userLocation ? [userLocation.lat, userLocation.lng] : defaultCenter}
        zoom={14}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        <MapController center={mapCenter} />

        {/* Friends Mode */}
        {mode === "friends" &&
          visibleFriends.map((friend) => (
            <FriendMarker
              key={friend.id}
              friend={friend}
              isGlowing={activeMoment ? friend.moment === activeMoment : false}
              onSelect={(f) => setSelectedFriend(f)}
            />
          ))}

        {/* Places Mode */}
        {mode === "places" &&
          sortedPlaces.map((place) => (
            <PlaceMarker
              key={place.id}
              place={place}
              isHighlighted={highlightedPlaces.includes(place.id)}
              onSelect={handleSelectPlace}
            />
          ))}
      </MapContainer>

      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-[500]">
          <div className="bg-card rounded-2xl p-6 shadow-xl flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-foreground font-medium">Loading map...</span>
          </div>
        </div>
      )}

      {/* Location Privacy Toggle (Friends mode only) */}
      {mode === "friends" && (
        <LocationPrivacyToggle
          isSharing={isLocationSharing}
          onToggle={() => setShowPrivacySheet(true)}
        />
      )}

      {/* Places List (Places mode only) */}
      {mode === "places" && !selectedPlace && (
        <div className="fixed bottom-36 inset-x-0 z-[900]">
          <div className="max-w-lg mx-auto">
            <button
              onClick={() => setShowPlacesList(!showPlacesList)}
              className="w-full bg-card rounded-t-2xl shadow-xl p-3 flex items-center justify-center"
            >
              <ChevronUp
                className={cn(
                  "w-5 h-5 text-muted-foreground transition-transform",
                  showPlacesList && "rotate-180"
                )}
              />
            </button>
            {showPlacesList && (
              <div className="bg-card shadow-xl rounded-b-2xl">
                <PlacesList
                  places={sortedPlaces}
                  selectedPlaceId={selectedPlace?.id}
                  onSelectPlace={handleSelectPlace}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode Switcher */}
      <MapModeSwitcher mode={mode} onModeChange={setMode} />

      {/* Bottom Nav */}
      <BottomNav />

      {/* Friend Bottom Sheet */}
      {selectedFriend && (
        <>
          <div
            className="fixed inset-0 bg-foreground/20 z-[999]"
            onClick={() => setSelectedFriend(null)}
          />
          <FriendBottomSheet
            friend={selectedFriend}
            onClose={() => setSelectedFriend(null)}
          />
        </>
      )}

      {/* Place Bottom Sheet */}
      {selectedPlace && (
        <>
          <div
            className="fixed inset-0 bg-foreground/20 z-[999]"
            onClick={() => setSelectedPlace(null)}
          />
          <PlaceBottomSheet
            place={selectedPlace}
            onClose={() => setSelectedPlace(null)}
          />
        </>
      )}

      {/* Privacy Settings Sheet */}
      {showPrivacySheet && (
        <>
          <div
            className="fixed inset-0 bg-foreground/20 z-[1000]"
            onClick={() => setShowPrivacySheet(false)}
          />
          <LocationPrivacySheet
            isSharing={isLocationSharing}
            onToggle={handleLocationSharingToggle}
            onClose={() => setShowPrivacySheet(false)}
          />
        </>
      )}
    </div>
  );
}