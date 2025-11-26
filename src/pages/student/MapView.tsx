import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Navigation, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDistance, haversineDistanceMeters } from "@/lib/utils";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { toast } from "@/hooks/use-toast";

interface Business {
  id: string;
  name: string;
  category: string;
  address: string | null;
  city: string | null;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  activeDealsCount: number;
  distance_meters?: number | null;
}

export default function StudentMapView() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentLocation, setStudentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [useMapView, setUseMapView] = useState(false);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    fetchMapboxToken();
    fetchBusinesses();
  }, []);

  useEffect(() => {
    if (studentLocation && businesses.length > 0) {
      const businessesWithDistance = businesses.map((business) => ({
        ...business,
        distance_meters: haversineDistanceMeters(
          studentLocation.lat,
          studentLocation.lng,
          business.latitude,
          business.longitude
        ),
      }));
      businessesWithDistance.sort((a, b) => (a.distance_meters ?? Infinity) - (b.distance_meters ?? Infinity));
      setBusinesses(businessesWithDistance);
    }
  }, [studentLocation]);

  useEffect(() => {
    if (useMapView && mapboxToken && mapContainer.current && !map.current && studentLocation) {
      initializeMap();
    }
  }, [useMapView, mapboxToken, studentLocation]);

  const fetchMapboxToken = async () => {
    // In production, fetch from Supabase secrets
    // For now, we'll show an input for the user to provide it
    const token = prompt("Please enter your Mapbox public token (get one from https://mapbox.com/)");
    if (token) {
      setMapboxToken(token);
    }
  };

  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const { data: businessData, error } = await supabase
        .from("business")
        .select("id, name, category, address, city, postcode, latitude, longitude");

      if (error) throw error;

      // Fetch deal counts for each business
      const businessesWithDeals = await Promise.all(
        (businessData || []).map(async (business) => {
          const { count } = await supabase
            .from("deal")
            .select("*", { count: 'exact', head: true })
            .eq("business_id", business.id)
            .eq("status", "active");

          return {
            ...business,
            activeDealsCount: count || 0,
          };
        })
      );

      setBusinesses(businessesWithDeals.filter((b) => b.activeDealsCount > 0));
    } catch (error) {
      console.error("Error fetching businesses:", error);
      toast({
        title: "Error",
        description: "Couldn't load businesses",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not supported",
        description: "Your browser doesn't support location services.",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStudentLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        toast({
          title: "Location set",
          description: "Now showing businesses near you.",
        });
      },
      (error) => {
        toast({
          title: "Couldn't get location",
          description: "Please enable location services.",
          variant: "destructive",
        });
      }
    );
  };

  const initializeMap = () => {
    if (!mapContainer.current || !mapboxToken || !studentLocation) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [studentLocation.lng, studentLocation.lat],
      zoom: 13,
    });

    // Add user location marker
    new mapboxgl.Marker({ color: '#007bff' })
      .setLngLat([studentLocation.lng, studentLocation.lat])
      .addTo(map.current);

    // Add business markers
    businesses.forEach((business) => {
      if (business.latitude && business.longitude) {
        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(
          `<div class="p-2">
            <h3 class="font-bold">${business.name}</h3>
            <p class="text-sm text-gray-600">${business.category}</p>
            <p class="text-sm mt-1">${business.activeDealsCount} active deal${business.activeDealsCount !== 1 ? 's' : ''}</p>
            <a href="/student/categories/${business.category}" class="text-blue-600 text-sm underline mt-2 block">View deals</a>
          </div>`
        );

        new mapboxgl.Marker({ color: '#10b981' })
          .setLngLat([business.longitude, business.latitude])
          .setPopup(popup)
          .addTo(map.current!);
      }
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
  };

  const filteredBusinesses = businesses.filter((business) =>
    business.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    business.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedByDistance = [
    { label: "Nearby (< 500m)", businesses: filteredBusinesses.filter(b => (b.distance_meters ?? Infinity) < 500) },
    { label: "Walking distance (500m - 2km)", businesses: filteredBusinesses.filter(b => (b.distance_meters ?? Infinity) >= 500 && (b.distance_meters ?? Infinity) < 2000) },
    { label: "Further away (> 2km)", businesses: filteredBusinesses.filter(b => (b.distance_meters ?? Infinity) >= 2000) },
    { label: "Unknown distance", businesses: filteredBusinesses.filter(b => b.distance_meters === null || b.distance_meters === undefined) },
  ].filter(group => group.businesses.length > 0);

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Find Businesses</h1>
          {studentLocation && mapboxToken && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUseMapView(!useMapView)}
            >
              {useMapView ? "List view" : "Map view"}
            </Button>
          )}
        </div>

        {/* Search & Location */}
        <div className="space-y-3 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search businesses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {!studentLocation && (
            <Button
              variant="outline"
              onClick={handleUseLocation}
              className="w-full"
            >
              <Navigation className="h-4 w-4 mr-2" />
              Use my location to see distances
            </Button>
          )}
        </div>

        {/* Map View */}
        {useMapView && mapboxToken ? (
          <div ref={mapContainer} className="w-full h-[500px] rounded-lg shadow-lg mb-6" />
        ) : loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="h-4 bg-muted rounded w-1/3 mb-2" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredBusinesses.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">No businesses found</p>
            </CardContent>
          </Card>
        ) : studentLocation ? (
          <div className="space-y-6">
            {groupedByDistance.map((group) => (
              <div key={group.label}>
                <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  {group.label}
                </h2>
                <div className="space-y-3">
                  {group.businesses.map((business) => (
                    <Link
                      key={business.id}
                      to={`/student/categories/${business.category}`}
                    >
                      <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold mb-1">{business.name}</h3>
                              <p className="text-sm text-muted-foreground mb-2">
                                {business.address && `${business.address}, `}
                                {business.city && `${business.city} `}
                                {business.postcode}
                              </p>
                              <div className="flex gap-2">
                                <Badge variant="secondary">{business.category}</Badge>
                                <Badge variant="outline">
                                  {business.activeDealsCount} deal{business.activeDealsCount !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                            </div>
                            {business.distance_meters !== null && business.distance_meters !== undefined && (
                              <div className="text-right ml-4">
                                <p className="text-sm font-medium text-primary">
                                  {formatDistance(business.distance_meters)}
                                </p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBusinesses.map((business) => (
              <Link
                key={business.id}
                to={`/student/categories/${business.category}`}
              >
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardContent className="pt-6">
                    <h3 className="font-semibold mb-1">{business.name}</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      {business.address && `${business.address}, `}
                      {business.city && `${business.city} `}
                      {business.postcode}
                    </p>
                    <div className="flex gap-2">
                      <Badge variant="secondary">{business.category}</Badge>
                      <Badge variant="outline">
                        {business.activeDealsCount} deal{business.activeDealsCount !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}