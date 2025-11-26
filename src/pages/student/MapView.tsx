import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Navigation, Search, ExternalLink, ArrowRight, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDistance, haversineDistanceMeters } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Business {
  id: string;
  name: string;
  category: string | null;
  address: string | null;
  city: string | null;
  postcode: string | null;
  postcode_area: string | null;
  latitude: number | null;
  longitude: number | null;
  activeDealsCount: number;
  topDeal?: string | null;
  distance_meters?: number | null;
}

export default function StudentMapView() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentLocation, setStudentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchBusinesses();
    // Attempt to get location automatically
    handleUseLocation(true);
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


  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const { data: businessData, error } = await supabase
        .from("business")
        .select("id, name, category, address, city, postcode, postcode_area, latitude, longitude");

      if (error) throw error;

      // Fetch deal counts and top deal for each business
      const businessesWithDeals = await Promise.all(
        (businessData || []).map(async (business) => {
          const { data: deals, count } = await supabase
            .from("deal")
            .select("*", { count: 'exact' })
            .eq("business_id", business.id)
            .eq("status", "active")
            .order("is_boosted", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(1);

          const topDeal = deals && deals.length > 0 
            ? `${deals[0].discount_percent ? `${deals[0].discount_percent}% off` : deals[0].discount_amount ? `£${deals[0].discount_amount} off` : deals[0].title}`
            : null;

          return {
            ...business,
            activeDealsCount: count || 0,
            topDeal,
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

  const handleUseLocation = (silent = false) => {
    if (!navigator.geolocation) {
      if (!silent) {
        toast({
          title: "Location not supported",
          description: "Your browser doesn't support location services.",
          variant: "destructive",
        });
      }
      setLocationDenied(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStudentLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocationDenied(false);
        if (!silent) {
          toast({
            title: "Location set",
            description: "Now showing businesses near you.",
          });
        }
      },
      (error) => {
        setLocationDenied(true);
        if (!silent) {
          toast({
            title: "Couldn't get location",
            description: "Please enable location services.",
            variant: "destructive",
          });
        }
      }
    );
  };

  const openInGoogleMaps = (business: Business) => {
    if (business.latitude && business.longitude) {
      window.open(
        `https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`,
        '_blank'
      );
    } else if (business.address || business.postcode) {
      const query = encodeURIComponent(
        `${business.address || ''} ${business.city || ''} ${business.postcode || ''}`.trim()
      );
      window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    }
  };

  const filteredBusinesses = businesses.filter((business) =>
    business.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    business.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedByDistance = studentLocation
    ? [
        { label: "Very Close (< 500m)", businesses: filteredBusinesses.filter(b => (b.distance_meters ?? Infinity) < 500) },
        { label: "Walking Distance (500m - 1km)", businesses: filteredBusinesses.filter(b => (b.distance_meters ?? Infinity) >= 500 && (b.distance_meters ?? Infinity) < 1000) },
        { label: "Nearby (1km - 3km)", businesses: filteredBusinesses.filter(b => (b.distance_meters ?? Infinity) >= 1000 && (b.distance_meters ?? Infinity) < 3000) },
        { label: "Further Away (> 3km)", businesses: filteredBusinesses.filter(b => (b.distance_meters ?? Infinity) >= 3000) },
      ].filter(group => group.businesses.length > 0)
    : [];

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">Nearby Businesses</h1>
          <Alert className="bg-muted/50 border-muted">
            <Info className="h-4 w-4" />
            <AlertDescription>
              Interactive map view coming soon. For now, explore businesses with Youngberry deals near you.
            </AlertDescription>
          </Alert>
        </div>

        {/* Search */}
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

          {!studentLocation && !locationDenied && (
            <Button
              variant="outline"
              onClick={() => handleUseLocation(false)}
              className="w-full"
            >
              <Navigation className="h-4 w-4 mr-2" />
              Use my location to see distances
            </Button>
          )}

          {locationDenied && (
            <Alert variant="default">
              <MapPin className="h-4 w-4" />
              <AlertDescription>
                We couldn't access your location. Showing businesses by area instead.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Loading State */}
        {loading && <ListSkeleton count={5} showHeader={false} />}

        {/* Empty State */}
        {!loading && filteredBusinesses.length === 0 && (
          <EmptyState
            icon={<MapPin className="h-12 w-12" />}
            title="No Youngberry deals near you yet"
            description="Try changing your area or check back soon for new businesses."
          />
        )}

        {/* Business List - With Location */}
        {!loading && filteredBusinesses.length > 0 && studentLocation && (
          <div className="space-y-6">
            {groupedByDistance.map((group) => (
              <div key={group.label}>
                <h2 className="text-lg font-semibold mb-3 flex items-center gap-2 text-foreground">
                  <MapPin className="h-5 w-5 text-primary" />
                  {group.label}
                </h2>
                <div className="space-y-3">
                  {group.businesses.map((business) => (
                    <Card key={business.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-1">{business.name}</h3>
                            <p className="text-sm text-muted-foreground mb-2">
                              {business.postcode_area && `${business.postcode_area} • `}
                              {business.address && `${business.address}, `}
                              {business.city && `${business.city} `}
                              {business.postcode}
                            </p>
                            <div className="flex gap-2 mb-3">
                              <Badge variant="secondary">{business.category || "General"}</Badge>
                              <Badge variant="outline">
                                {business.activeDealsCount} deal{business.activeDealsCount !== 1 ? 's' : ''}
                              </Badge>
                            </div>
                            {business.topDeal && (
                              <p className="text-sm font-medium text-primary">
                                💰 {business.topDeal}
                              </p>
                            )}
                          </div>
                          {business.distance_meters !== null && business.distance_meters !== undefined && (
                            <div className="text-right ml-4">
                              <p className="text-sm font-semibold text-primary">
                                {formatDistance(business.distance_meters)}
                              </p>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            asChild
                            className="flex-1"
                          >
                            <Link to={`/student/deal/${business.id}`}>
                              View Deals
                              <ArrowRight className="h-4 w-4 ml-1" />
                            </Link>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              openInGoogleMaps(business);
                            }}
                          >
                            <ExternalLink className="h-4 w-4 mr-1" />
                            Maps
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Business List - Without Location */}
        {!loading && filteredBusinesses.length > 0 && !studentLocation && (
          <div className="space-y-3">
            {filteredBusinesses
              .sort((a, b) => {
                // Sort by postcode_area, then name
                const areaA = a.postcode_area || '';
                const areaB = b.postcode_area || '';
                if (areaA !== areaB) return areaA.localeCompare(areaB);
                return a.name.localeCompare(b.name);
              })
              .map((business) => (
                <Card key={business.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div>
                      <h3 className="font-semibold text-lg mb-1">{business.name}</h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        {business.postcode_area && `${business.postcode_area} • `}
                        {business.address && `${business.address}, `}
                        {business.city && `${business.city} `}
                        {business.postcode}
                      </p>
                      <div className="flex gap-2 mb-3">
                        <Badge variant="secondary">{business.category || "General"}</Badge>
                        <Badge variant="outline">
                          {business.activeDealsCount} deal{business.activeDealsCount !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                      {business.topDeal && (
                        <p className="text-sm font-medium text-primary">
                          💰 {business.topDeal}
                        </p>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex gap-2">
                      <Button
                        variant="default"
                        size="sm"
                        asChild
                        className="flex-1"
                      >
                        <Link to={`/student/deal/${business.id}`}>
                          View Deals
                          <ArrowRight className="h-4 w-4 ml-1" />
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          openInGoogleMaps(business);
                        }}
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Maps
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}