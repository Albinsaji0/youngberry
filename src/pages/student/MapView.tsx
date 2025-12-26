import { useEffect, useState, useMemo } from "react";
import { MapContainer, TileLayer, useMap, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { BottomNav } from "@/components/student/BottomNav";
import { MapModeSwitcher, MapMode } from "@/components/student/map/MapModeSwitcher";
import { FriendBottomSheet, Friend } from "@/components/student/map/FriendMarker";
import { PlaceBottomSheet, Place } from "@/components/student/map/PlaceMarker";
import { PlacesList } from "@/components/student/map/PlacesList";
import { LocationPrivacyToggle, LocationPrivacySheet } from "@/components/student/map/LocationPrivacyToggle";
import { FriendsButton } from "@/components/student/friends/FriendsButton";
import { useFriends } from "@/hooks/useFriends";
import { haversineDistanceMeters } from "@/lib/utils";
import { ChevronUp, Loader2, Users } from "lucide-react";
import { cn } from "@/lib/utils";

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Create custom icons
const createFriendIcon = (emoji: string) => L.divIcon({
  className: "custom-marker",
  html: `<div style="width:40px;height:40px;background:hsl(var(--primary));border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.2)">${emoji}</div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

const createPlaceIcon = (emoji: string, count: number) => L.divIcon({
  className: "custom-marker",
  html: `<div style="position:relative;width:40px;height:40px;background:hsl(25,95%,53%);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:18px;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.2)">${emoji}${count > 0 ? `<span style="position:absolute;top:-6px;right:-6px;width:18px;height:18px;background:hsl(var(--primary));color:white;font-size:10px;font-weight:bold;border-radius:50%;display:flex;align-items:center;justify-content:center">${count}</span>` : ''}</div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

const CATEGORY_ICONS: Record<string, string> = {
  food: "🍔", cafe: "☕", restaurant: "🍽️", nightlife: "🌙",
  bar: "🍻", retail: "🛍️", fitness: "💪", beauty: "💇",
  entertainment: "🎬", other: "📍",
};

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

// Avatar emojis for friends without profile pictures
const AVATAR_EMOJIS = ["😎", "🤓", "🎉", "🌟", "🔥", "💜", "🦄", "🌈", "⭐", "🎯"];

export default function StudentMapView() {
  const [mode, setMode] = useState<MapMode>("friends");
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showPrivacySheet, setShowPrivacySheet] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [showPlacesList, setShowPlacesList] = useState(true);
  const [activeMoment, setActiveMoment] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number] | null>(null);

  const {
    friends: friendProfiles,
    myProfile,
    updatePrivacySettings,
    updateLocation,
  } = useFriends();

  // Default center (London)
  const defaultCenter: [number, number] = [51.515, -0.09];

  // Convert friend profiles to Friend type for markers
  const friends: Friend[] = useMemo(() => {
    return friendProfiles.map((fp, index) => {
      const minutesAgo = fp.last_active_at
        ? Math.floor((Date.now() - new Date(fp.last_active_at).getTime()) / 60000)
        : 999;

      return {
        id: fp.user_id,
        name: fp.username || "Friend",
        avatarEmoji: AVATAR_EMOJIS[index % AVATAR_EMOJIS.length],
        avatarUrl: fp.avatar_url || undefined,
        lastActiveMinutes: minutesAgo,
        lat: fp.approximate_lat || 0,
        lng: fp.approximate_lng || 0,
      };
    }).filter(f => f.lat !== 0 && f.lng !== 0);
  }, [friendProfiles]);

  useEffect(() => {
    fetchPlaces();
    getUserLocation();
  }, []);

  // Update location periodically if sharing is enabled
  useEffect(() => {
    if (!myProfile?.show_on_map || !myProfile?.share_location_with_friends) return;

    const updateMyLocation = () => {
      if (!navigator.geolocation) return;

      navigator.geolocation.getCurrentPosition(
        (position) => {
          updateLocation(position.coords.latitude, position.coords.longitude);
        },
        () => {
          // Silently fail
        }
      );
    };

    updateMyLocation();
    const interval = setInterval(updateMyLocation, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [myProfile?.show_on_map, myProfile?.share_location_with_friends, updateLocation]);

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

  // Filter friends by activity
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

  const handlePrivacyToggle = async (setting: "show_on_map" | "share_location_with_friends", value: boolean) => {
    await updatePrivacySettings({ [setting]: value });

    if (setting === "show_on_map" && value && myProfile?.share_location_with_friends) {
      toast({
        title: "You're now visible",
        description: "Friends can see your approximate area",
      });
    } else if (setting === "share_location_with_friends" && value && myProfile?.show_on_map) {
      toast({
        title: "Location sharing enabled",
        description: "Friends can see your approximate area",
      });
    } else if (!value) {
      toast({
        title: "Privacy updated",
        description: "Your visibility settings have been updated",
      });
    }
  };

  const isFullyVisible = myProfile?.show_on_map && myProfile?.share_location_with_friends;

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
        {mode === "friends" && visibleFriends.map((friend) => (
          <Marker
            key={friend.id}
            position={[friend.lat, friend.lng]}
            icon={createFriendIcon(friend.avatarEmoji)}
            eventHandlers={{ click: () => setSelectedFriend(friend) }}
          />
        ))}
        {mode === "places" && sortedPlaces.map((place) => (
          <Marker
            key={place.id}
            position={[place.lat, place.lng]}
            icon={createPlaceIcon(CATEGORY_ICONS[place.category.toLowerCase()] || "📍", place.activeDealsCount)}
            eventHandlers={{ click: () => handleSelectPlace(place) }}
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

      {/* Friends Button (Add Friend + Requests) */}
      {mode === "friends" && <FriendsButton />}

      {/* Location Privacy Toggle (Friends mode only) */}
      {mode === "friends" && (
        <LocationPrivacyToggle
          isSharing={myProfile?.share_location_with_friends || false}
          showOnMap={myProfile?.show_on_map || false}
          onToggle={() => setShowPrivacySheet(true)}
        />
      )}

      {/* No Friends Message */}
      {mode === "friends" && visibleFriends.length === 0 && !loading && (
        <div className="absolute inset-x-0 top-20 flex justify-center z-[500]">
          <div className="bg-card rounded-2xl p-4 shadow-xl flex items-center gap-3 mx-4 max-w-md">
            <Users className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium text-foreground">No friends on the map</p>
              <p className="text-xs text-muted-foreground">
                Add friends or wait for them to share their location
              </p>
            </div>
          </div>
        </div>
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
            showOnMap={myProfile?.show_on_map || false}
            shareLocation={myProfile?.share_location_with_friends || false}
            onToggleShowOnMap={(val) => handlePrivacyToggle("show_on_map", val)}
            onToggleShareLocation={(val) => handlePrivacyToggle("share_location_with_friends", val)}
            onClose={() => setShowPrivacySheet(false)}
          />
        </>
      )}
    </div>
  );
}
