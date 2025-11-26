import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselApi } from "@/components/ui/carousel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { MapPin, Utensils, Tv, ShoppingCart, Scissors, Smartphone, Plane, Dumbbell, GraduationCap, Sparkles, Search, Navigation } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import Autoplay from "embla-carousel-autoplay";
import { haversineDistanceMeters, formatDistance } from "@/lib/utils";

interface Deal {
  id: string;
  title: string;
  description: string;
  category: string;
  is_boosted: boolean;
  boost_expires_at: string | null;
  image_url: string | null;
  image_alt: string | null;
  businessName: string;
  postcode: string;
  latitude: number | null;
  longitude: number | null;
  _distanceMeters?: number | null;
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "Food & Restaurants":
      return Utensils;
    case "Entertainment":
      return Tv;
    case "Groceries":
      return ShoppingCart;
    case "Hair & Beauty":
      return Scissors;
    case "Tech & Electronics":
      return Smartphone;
    case "Travel":
      return Plane;
    case "Fitness & Health":
      return Dumbbell;
    case "Education":
      return GraduationCap;
    default:
      return ShoppingCart;
  }
};

export default function StudentHome() {
  const navigate = useNavigate();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>("All Areas");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  
  // Location and radius state
  const [studentLocation, setStudentLocation] = useState<{
    latitude: number;
    longitude: number;
    source: "gps" | "manual";
  } | null>(null);
  const [radiusMeters, setRadiusMeters] = useState<number>(1000); // Default 1km
  const [locationLoading, setLocationLoading] = useState(false);

  const categories = [
    "Food & Restaurants",
    "Entertainment",
    "Groceries",
    "Hair & Beauty",
    "Tech & Electronics",
    "Travel",
    "Fitness & Health",
    "Education",
  ];

  useEffect(() => {
    fetchAreas();
  }, []);

  useEffect(() => {
    fetchDeals();
  }, [selectedArea, studentLocation, radiusMeters]);

  useEffect(() => {
    if (!api) {
      return;
    }

    setCurrent(api.selectedScrollSnap());

    api.on("select", () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  const fetchAreas = async () => {
    try {
      const { data, error } = await supabase
        .from("business")
        .select("postcode_prefix")
        .not("postcode_prefix", "is", null);

      if (error) throw error;

      const uniqueAreas = [...new Set(data.map((b) => b.postcode_prefix).filter(Boolean))];
      setAreas(uniqueAreas as string[]);
    } catch (error) {
      console.error("Error fetching areas:", error);
    }
  };

  const fetchDeals = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("deal")
        .select(`
          *,
          business:business_id (
            name,
            postcode_prefix,
            postcode,
            latitude,
            longitude
          )
        `)
        .eq("status", "active");

      if (selectedArea !== "All Areas") {
        const { data: businessesInArea } = await supabase
          .from("business")
          .select("id")
          .eq("postcode_prefix", selectedArea);

        if (businessesInArea && businessesInArea.length > 0) {
          const businessIds = businessesInArea.map((b) => b.id);
          query = query.in("business_id", businessIds);
        }
      }

      const { data, error } = await query;

      if (error) throw error;

      let transformedDeals: Deal[] = (data || []).map((deal: any) => ({
        id: deal.id,
        title: deal.title,
        description: deal.description,
        category: deal.category,
        is_boosted: deal.is_boosted,
        boost_expires_at: deal.boost_expires_at,
        image_url: deal.image_url,
        image_alt: deal.image_alt,
        businessName: deal.business?.name || "",
        postcode: deal.business?.postcode_prefix || deal.business?.postcode || "",
        latitude: deal.business?.latitude ?? null,
        longitude: deal.business?.longitude ?? null,
      }));

      // Calculate distances if student location is available
      if (studentLocation) {
        transformedDeals = transformedDeals.map((deal) => {
          const distance = haversineDistanceMeters(
            studentLocation.latitude,
            studentLocation.longitude,
            deal.latitude,
            deal.longitude
          );
          return { ...deal, _distanceMeters: distance };
        });

        // Filter by radius
        transformedDeals = transformedDeals.filter((deal) => {
          if (deal._distanceMeters === null || deal._distanceMeters === undefined) return false; // Exclude deals without coordinates
          return deal._distanceMeters <= radiusMeters;
        });

        // Sort by distance (nearest first)
        transformedDeals.sort((a, b) => {
          const distA = a._distanceMeters ?? Infinity;
          const distB = b._distanceMeters ?? Infinity;
          if (distA === Infinity) return 1;
          if (distB === Infinity) return -1;
          return distA - distB;
        });
      }

      setDeals(transformedDeals);
    } catch (error) {
      console.error("Error fetching deals:", error);
      toast({
        title: "Error",
        description: "Couldn't load deals. Please check your connection and try again.",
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

    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStudentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          source: "gps",
        });
        setLocationLoading(false);
        toast({
          title: "Location set",
          description: "Now showing deals near you.",
        });
      },
      (error) => {
        setLocationLoading(false);
        toast({
          title: "Couldn't get location",
          description: "Please enable location or pick an area manually.",
          variant: "destructive",
        });
        console.error("Geolocation error:", error);
      }
    );
  };

  // Filter logic
  const filterDeals = (dealsToFilter: Deal[]) => {
    let filtered = dealsToFilter;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (deal) =>
          deal.title.toLowerCase().includes(query) ||
          deal.businessName.toLowerCase().includes(query) ||
          deal.category.toLowerCase().includes(query)
      );
    }

    // Apply category filter
    if (selectedCategory) {
      filtered = filtered.filter((deal) => deal.category === selectedCategory);
    }

    return filtered;
  };

  // Get boosted deals with active boosts
  const activeBoostedDeals = deals.filter((deal) => {
    if (!deal.is_boosted) return false;
    if (!deal.boost_expires_at) return true;
    return new Date(deal.boost_expires_at) > new Date();
  });

  const boostedDeals = filterDeals(activeBoostedDeals);
  const regularDeals = filterDeals(deals.filter((deal) => !deal.is_boosted));

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold">Youngberry</h1>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            <Select value={selectedArea} onValueChange={setSelectedArea}>
              <SelectTrigger className="w-32 bg-primary-foreground/10 border-0 text-primary-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Areas">All Areas</SelectItem>
                {areas.map((area) => (
                  <SelectItem key={area} value={area}>
                    {area}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Location and Radius Controls */}
        <div className="mb-6 space-y-3">
          <div className="flex gap-2 items-center">
            <Button
              variant="outline"
              size="sm"
              onClick={handleUseLocation}
              disabled={locationLoading}
              className="flex-1"
            >
              <Navigation className="h-4 w-4 mr-2" />
              {locationLoading ? "Getting location..." : studentLocation ? "Location set" : "Use my location"}
            </Button>
            {studentLocation && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setStudentLocation(null)}
              >
                Clear
              </Button>
            )}
          </div>

          {studentLocation && (
            <div className="flex gap-2 items-center">
              <span className="text-sm text-muted-foreground whitespace-nowrap">Radius:</span>
              <div className="flex gap-1 flex-1">
                {[500, 1000, 2000, 5000].map((radius) => (
                  <Button
                    key={radius}
                    variant={radiusMeters === radius ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRadiusMeters(radius)}
                    className="flex-1 text-xs"
                  >
                    {radius < 1000 ? `${radius}m` : `${radius / 1000}km`}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {studentLocation && (
            <p className="text-xs text-muted-foreground">
              Showing deals within {radiusMeters < 1000 ? `${radiusMeters}m` : `${radiusMeters / 1000}km`} of you.
            </p>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search for restaurants, shops…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 rounded-full"
          />
        </div>

        {/* Category Chips */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
          <Badge
            variant={selectedCategory === null ? "default" : "outline"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Badge>
          {categories.map((category) => (
            <Badge
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              className="cursor-pointer whitespace-nowrap"
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </Badge>
          ))}
        </div>

        {/* Boosted Deals Carousel */}
        {boostedDeals.length > 0 ? (
          <div className="mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Boosted Deals
            </h2>
            <div className="relative">
              <Carousel 
                className="w-full"
                setApi={setApi}
                plugins={boostedDeals.length > 1 ? [
                  Autoplay({
                    delay: 3000,
                    stopOnInteraction: true,
                    stopOnMouseEnter: true,
                  }),
                ] : []}
                opts={{
                  loop: boostedDeals.length > 1,
                  align: "start",
                }}
              >
                <CarouselContent className="-ml-2 md:-ml-4">
                  {boostedDeals.map((deal) => {
                    const CategoryIcon = getCategoryIcon(deal.category);
                    return (
                      <CarouselItem key={deal.id} className="pl-2 md:pl-4 basis-[85%] md:basis-1/2 lg:basis-1/3">
                        <Card 
                          className="overflow-hidden border-primary/20 shadow-lg cursor-pointer hover:shadow-xl transition-shadow"
                          onClick={() => navigate(`/student/deals/${deal.id}`)}
                        >
                          <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5">
                            {deal.image_url ? (
                              <img
                                src={deal.image_url}
                                alt={deal.image_alt || deal.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                {CategoryIcon && <CategoryIcon className="h-16 w-16 text-primary/40" />}
                              </div>
                            )}
                            <Badge className="absolute top-2 right-2 bg-primary">
                              <Sparkles className="h-3 w-3 mr-1" />
                              Boosted
                            </Badge>
                          </div>
                          <CardContent className="p-4">
                            <h3 className="font-semibold text-lg mb-1">{deal.title}</h3>
                            <p className="text-sm text-muted-foreground mb-2">{deal.businessName}</p>
                            <Badge variant="secondary">{deal.category}</Badge>
                          </CardContent>
                        </Card>
                      </CarouselItem>
                    );
                  })}
                </CarouselContent>
                {boostedDeals.length > 1 && (
                  <>
                    <CarouselPrevious className="hidden md:flex" />
                    <CarouselNext className="hidden md:flex" />
                  </>
                )}
              </Carousel>
              
              {/* Pagination Dots */}
              {boostedDeals.length > 1 && (
                <div className="flex justify-center gap-2 mt-4">
                  {boostedDeals.map((_, index) => (
                    <button
                      key={index}
                      className={`h-2 rounded-full transition-all ${
                        index === current
                          ? "w-6 bg-primary"
                          : "w-2 bg-primary/30 hover:bg-primary/50"
                      }`}
                      onClick={() => api?.scrollTo(index)}
                      aria-label={`Go to slide ${index + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : selectedCategory && !loading ? (
          <div className="mb-6 p-8 text-center bg-muted/50 rounded-lg">
            <p className="text-muted-foreground">No boosted deals in this category yet.</p>
          </div>
        ) : null}

        {/* Deals by Category */}
        {!loading && regularDeals.length === 0 && boostedDeals.length === 0 && searchQuery.trim() && (
          <div className="text-center py-12 bg-muted/50 rounded-lg">
            <p className="text-muted-foreground">No deals match your search. Try another keyword.</p>
          </div>
        )}

        {!loading && regularDeals.length === 0 && boostedDeals.length === 0 && !searchQuery.trim() && deals.length === 0 && (
          <div className="text-center py-12 bg-muted/50 rounded-lg">
            <p className="text-muted-foreground">
              {studentLocation 
                ? `No deals within ${radiusMeters < 1000 ? `${radiusMeters}m` : `${radiusMeters / 1000}km`}. Try increasing your radius or choosing another area.`
                : "No deals in your area yet – try another area or check back soon."
              }
            </p>
          </div>
        )}

        {categories.map((category) => {
          const categoryDeals = regularDeals.filter(
            (deal) => deal.category === category && (!selectedCategory || category === selectedCategory)
          );

          if (categoryDeals.length === 0) return null;

          return (
            <div key={category} className="mb-8">
              <h2 className="text-lg font-bold mb-4">{category}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoryDeals.map((deal) => {
                  const CategoryIcon = getCategoryIcon(deal.category);
                  return (
                    <Card 
                      key={deal.id}
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => navigate(`/student/deals/${deal.id}`)}
                    >
                      <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-secondary/20 to-secondary/5">
                        {deal.image_url ? (
                          <img
                            src={deal.image_url}
                            alt={deal.image_alt || deal.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            {CategoryIcon && <CategoryIcon className="h-12 w-12 text-secondary/40" />}
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-semibold mb-1">{deal.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          {deal.businessName} • {deal.postcode}
                          {deal._distanceMeters !== undefined && deal._distanceMeters !== null && (
                            <span className="ml-2 text-primary font-medium">
                              {formatDistance(deal._distanceMeters)}
                            </span>
                          )}
                        </p>
                        <p className="text-sm line-clamp-2">{deal.description}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <BottomNav />
    </div>
  );
}
