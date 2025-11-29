import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sparkles, MapPin, ShoppingBag, Coffee, Utensils, Dumbbell, Scissors, GraduationCap, Gift, Search, PoundSterling, Navigation, Bell, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { NotificationBell } from "@/components/student/NotificationBell";
import { NotificationDrawer } from "@/components/student/NotificationDrawer";
import { DealListSkeleton } from "@/components/student/DealSkeleton";
import { haversineDistanceMeters, formatDistance } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { useIsMobile } from "@/hooks/use-mobile";

interface Deal {
  id: string;
  title: string;
  description: string;
  category: string;
  image_url: string | null;
  image_alt: string | null;
  is_boosted: boolean;
  boost_expires_at: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  start_date: string | null;
  end_date: string | null;
  days_of_week: number[] | null;
  start_time: string | null;
  end_time: string | null;
  business: {
    id: string;
    name: string;
    address: string | null;
    city: string | null;
    postcode: string | null;
    postcode_area: string | null;
    latitude: number | null;
    longitude: number | null;
  };
  distance_meters?: number | null;
}

const getCategoryIcon = (category: string) => {
  switch (category.toLowerCase()) {
    case "food":
      return Utensils;
    case "coffee":
      return Coffee;
    case "entertainment":
      return Gift;
    case "groceries":
      return ShoppingBag;
    case "hair & beauty":
      return Scissors;
    case "tech":
      return ShoppingBag;
    case "travel":
      return MapPin;
    default:
      return ShoppingBag;
  }
};

export default function StudentHome() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [validNowOnly, setValidNowOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeBoostIndex, setActiveBoostIndex] = useState(0);
  const [studentLocation, setStudentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [totalSavings, setTotalSavings] = useState(0);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const isMobile = useIsMobile();

  useEffect(() => {
    fetchAreas();
    fetchDeals();
    fetchTotalSavings();
  }, [selectedArea]);

  const fetchTotalSavings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      const monthStart = new Date(currentYear, currentMonth, 1).toISOString();

      const { data: redemptions } = await supabase
        .from("redemption")
        .select(`
          id,
          deal:deal_id (
            discount_amount,
            discount_percent
          ),
          business:business_id (
            avg_ticket_value,
            avg_discount_percent
          )
        `)
        .eq("student_user_id", user.id)
        .gte("redeemed_at", monthStart);

      if (redemptions) {
        const savings = redemptions.reduce((sum, r: any) => {
          let saving = 0;
          if (r.deal?.discount_amount) {
            saving = r.deal.discount_amount;
          } else if (r.deal?.discount_percent && r.business?.avg_ticket_value) {
            saving = r.business.avg_ticket_value * (r.deal.discount_percent / 100);
          } else if (r.business?.avg_ticket_value && r.business?.avg_discount_percent) {
            saving = r.business.avg_ticket_value * (r.business.avg_discount_percent / 100);
          }
          return sum + saving;
        }, 0);
        setTotalSavings(savings);
      }
    } catch (error) {
      console.error("Error fetching savings:", error);
    }
  };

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
    setError(null);
    try {
      let query = supabase
        .from("deal")
        .select(`
          *,
          business:business_id (
            id,
            name,
            address,
            city,
            postcode,
            postcode_area,
            latitude,
            longitude
          )
        `)
        .eq("status", "active");

      if (selectedArea) {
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

      let transformedDeals = (data || []).map((deal: any) => ({
        ...deal,
        business: deal.business,
      }));

      // Calculate distances if student location is available
      if (studentLocation) {
        transformedDeals = transformedDeals.map((deal: Deal) => {
          const distance = haversineDistanceMeters(
            studentLocation.lat,
            studentLocation.lng,
            deal.business.latitude,
            deal.business.longitude
          );
          return { ...deal, distance_meters: distance };
        });

        // Filter by radius
        if (radiusKm !== null) {
          transformedDeals = transformedDeals.filter((deal: Deal) => {
            if (deal.distance_meters === null || deal.distance_meters === undefined) return false;
            return deal.distance_meters <= radiusKm * 1000;
          });
        }

        // Sort by distance
        transformedDeals.sort((a: Deal, b: Deal) => {
          const distA = a.distance_meters ?? Infinity;
          const distB = b.distance_meters ?? Infinity;
          return distA - distB;
        });
      }

      setDeals(transformedDeals);
    } catch (error) {
      console.error("Error fetching deals:", error);
      setError("Couldn't load deals. Please check your connection and try again.");
      toast({
        title: "Error",
        description: "Couldn't load deals. Please try again.",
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
          description: "Now showing deals near you.",
        });
        fetchDeals();
      },
      (error) => {
        toast({
          title: "Couldn't get location",
          description: "Please enable location or select an area manually.",
          variant: "destructive",
        });
        console.error("Geolocation error:", error);
      }
    );
  };

  const isValidNow = (deal: Deal) => {
    const now = new Date();
    
    // Check date range
    if (deal.start_date && new Date(deal.start_date) > now) return false;
    if (deal.end_date && new Date(deal.end_date) < now) return false;
    
    // Check day of week (0=Monday in our system, JS uses 0=Sunday)
    if (deal.days_of_week && deal.days_of_week.length > 0) {
      const jsDay = now.getDay(); // 0=Sun, 1=Mon, etc
      const ourDay = jsDay === 0 ? 6 : jsDay - 1; // Convert to 0=Mon
      if (!deal.days_of_week.includes(ourDay)) return false;
    }
    
    // Check time of day
    if (deal.start_time && deal.end_time) {
      const nowTime = now.toTimeString().slice(0, 5); // HH:MM
      if (nowTime < deal.start_time || nowTime > deal.end_time) return false;
    }
    
    return true;
  };

  const filterDeals = (dealsToFilter: Deal[]) => {
    return dealsToFilter.filter((deal) => {
      const matchesCategory = !selectedCategory || deal.category === selectedCategory;
      const matchesSearch =
        !searchQuery ||
        deal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        deal.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        deal.business.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesValidNow = !validNowOnly || isValidNow(deal);
      return matchesCategory && matchesSearch && matchesValidNow;
    });
  };

  // Get boosted deals
  const activeBoostedDeals = deals.filter((deal) => {
    if (!deal.is_boosted) return false;
    if (!deal.boost_expires_at) return true;
    return new Date(deal.boost_expires_at) > new Date();
  });

  const boostedDeals = filterDeals(activeBoostedDeals);
  const regularDeals = filterDeals(deals.filter((deal) => !activeBoostedDeals.includes(deal)));

  // Auto-advance carousel on mobile
  useEffect(() => {
    if (!isMobile || boostedDeals.length <= 1) return;

    const interval = setInterval(() => {
      setActiveBoostIndex((prev) => (prev + 1) % boostedDeals.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isMobile, boostedDeals.length]);

  // Carousel navigation helpers
  const handlePrevDeal = () => {
    setActiveBoostIndex((prev) => (prev === 0 ? boostedDeals.length - 1 : prev - 1));
  };

  const handleNextDeal = () => {
    setActiveBoostIndex((prev) => (prev + 1) % boostedDeals.length);
  };

  // Group regular deals by category
  const dealsByCategory: Record<string, Deal[]> = {};
  regularDeals.forEach((deal) => {
    const category = deal.category || "Other";
    if (!dealsByCategory[category]) {
      dealsByCategory[category] = [];
    }
    dealsByCategory[category].push(deal);
  });

  // Define category order
  const categoryOrder = ["Food", "Entertainment", "Groceries"];
  const sortedCategories = [
    ...categoryOrder.filter(cat => dealsByCategory[cat]),
    ...Object.keys(dealsByCategory)
      .filter(cat => !categoryOrder.includes(cat))
      .sort()
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header Bar */}
      <header className="sticky top-0 z-50 bg-blue-50/50 border-b border-blue-100/50">
        <div className="max-w-5xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Left - minimal for now */}
            <div className="w-8" />
            
            {/* Center - Youngberry title */}
            <h1 className="text-xl font-bold text-foreground">Youngberry</h1>
            
            {/* Right - Search + Icons */}
            <div className="flex items-center gap-2">
              <div className="relative hidden sm:block w-48">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-sm bg-white"
                />
              </div>
              <NotificationBell onClick={() => setNotificationDrawerOpen(true)} />
            </div>
          </div>
        </div>
        
        {/* Categories Strip - Full Width */}
        <div className="border-t border-blue-100/50 bg-blue-50/30">
          <div className="max-w-5xl mx-auto px-4 py-2">
            <div className="hidden sm:grid sm:grid-cols-7 gap-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`h-8 rounded-full px-3 text-sm font-medium transition-colors ${
                  !selectedCategory
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                All
              </button>
              {["Food", "Coffee", "Hair & Beauty", "Entertainment", "Groceries", "Tech"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-8 rounded-full px-3 text-sm font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            {/* Mobile: horizontal scroll */}
            <div className="flex sm:hidden gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`h-8 rounded-full px-3 text-sm font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                  !selectedCategory
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                All
              </button>
              {["Food", "Coffee", "Hair & Beauty", "Entertainment", "Groceries", "Tech"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-8 rounded-full px-3 text-sm font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <NotificationDrawer 
        open={notificationDrawerOpen} 
        onOpenChange={setNotificationDrawerOpen}
      />

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 py-4">
        {/* Mobile Search (visible on small screens only) */}
        <div className="sm:hidden mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search businesses or deals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Use My Location Chip + Filters */}
        <div className="flex items-center justify-between mb-4 gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleUseLocation}
            disabled={loading}
            className="flex-shrink-0"
          >
            <Navigation className="h-3.5 w-3.5 mr-1.5" />
            Use my location
          </Button>
          
          <div className="flex items-center gap-2">
            {studentLocation && radiusKm !== null && (
              <Badge variant="secondary" className="text-xs">
                Within {radiusKm}km
              </Badge>
            )}
            <div className="flex items-center gap-1.5">
              <Switch
                id="valid-now"
                checked={validNowOnly}
                onCheckedChange={setValidNowOnly}
              />
              <Label htmlFor="valid-now" className="text-xs cursor-pointer whitespace-nowrap">
                Valid now
              </Label>
            </div>
          </div>
        </div>

        {/* Radius selector (appears when location is enabled) */}
        {studentLocation && (
          <div className="mb-4">
            <Select
              value={radiusKm?.toString() || "any"}
              onValueChange={(val) => {
                setRadiusKm(val === "any" ? null : parseFloat(val));
                fetchDeals();
              }}
            >
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Any distance" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any distance</SelectItem>
                <SelectItem value="0.5">Within 500m</SelectItem>
                <SelectItem value="1">Within 1km</SelectItem>
                <SelectItem value="2">Within 2km</SelectItem>
                <SelectItem value="5">Within 5km</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Boosted Deals */}
        {loading ? (
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Featured
            </h2>
            <DealListSkeleton count={isMobile ? 1 : 3} />
          </div>
        ) : boostedDeals.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Featured
            </h2>
            
            {isMobile ? (
              /* MOBILE: Carousel with one card, arrows, and dots */
              (() => {
                const safeIndex = activeBoostIndex >= boostedDeals.length ? 0 : activeBoostIndex;
                const deal = boostedDeals[safeIndex];
                const isBoosted = deal.is_boosted && (!deal.boost_expires_at || new Date(deal.boost_expires_at) > new Date());

                return (
                  <>
                    <div className="relative">
                      <Link to={`/student/deals/${deal.id}`} className="block">
                        <Card className="transition-all hover:shadow-lg cursor-pointer overflow-hidden">
                          {deal.image_url && (
                            <div className="aspect-video w-full overflow-hidden bg-muted">
                              <img
                                src={deal.image_url}
                                alt={deal.image_alt || deal.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            </div>
                          )}
                          <CardHeader className="pb-3">
                            <div className="flex items-center gap-2 mb-2">
                              {isBoosted && (
                                <Badge className="bg-primary">
                                  <Sparkles className="h-3 w-3 mr-1" />
                                  Boosted
                                </Badge>
                              )}
                              {(deal.discount_percent || deal.discount_amount) && (
                                <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                                  {deal.discount_amount 
                                    ? `£${deal.discount_amount} OFF` 
                                    : `${deal.discount_percent}% OFF`}
                                </Badge>
                              )}
                            </div>
                            <CardTitle className="text-lg line-clamp-2">{deal.title}</CardTitle>
                            {deal.description && (
                              <CardDescription className="line-clamp-2">
                                {deal.description}
                              </CardDescription>
                            )}
                          </CardHeader>
                          <CardContent>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                              <MapPin className="h-3 w-3" />
                              <span className="truncate">{deal.business.name}</span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="secondary">{deal.category}</Badge>
                              {deal.business.postcode_area && (
                                <Badge variant="outline">{deal.business.postcode_area}</Badge>
                              )}
                              {deal.distance_meters !== undefined && deal.distance_meters !== null && (
                                <span className="text-xs text-muted-foreground">
                                  {formatDistance(deal.distance_meters)}
                                </span>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      </Link>

                      {/* Left/Right Arrows (only if multiple deals) */}
                      {boostedDeals.length > 1 && (
                        <>
                          <Button
                            variant="secondary"
                            size="icon"
                            className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background shadow-md z-10"
                            onClick={(e) => {
                              e.preventDefault();
                              handlePrevDeal();
                            }}
                            aria-label="Previous deal"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="icon"
                            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background shadow-md z-10"
                            onClick={(e) => {
                              e.preventDefault();
                              handleNextDeal();
                            }}
                            aria-label="Next deal"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>

                    {/* Pagination Dots */}
                    {boostedDeals.length > 1 && (
                      <div className="flex items-center justify-center gap-2 mt-4">
                        {boostedDeals.map((_, index) => (
                          <button
                            key={index}
                            onClick={() => setActiveBoostIndex(index)}
                            className={`h-2 rounded-full transition-all ${
                              index === safeIndex 
                                ? 'w-6 bg-primary' 
                                : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                            }`}
                            aria-label={`Go to featured deal ${index + 1}`}
                          />
                        ))}
                      </div>
                    )}
                  </>
                );
              })()
            ) : (
              /* DESKTOP: Stacked list of boosted cards */
              <div className="space-y-4">
                {boostedDeals.map((deal) => {
                  const isBoosted = deal.is_boosted && (!deal.boost_expires_at || new Date(deal.boost_expires_at) > new Date());

                  return (
                    <Link to={`/student/deals/${deal.id}`} key={deal.id} className="block">
                      <Card className="transition-all hover:shadow-lg cursor-pointer overflow-hidden">
                        <div className="flex flex-col sm:flex-row">
                          {deal.image_url && (
                            <div className="sm:w-64 aspect-video sm:aspect-square overflow-hidden bg-muted flex-shrink-0">
                              <img
                                src={deal.image_url}
                                alt={deal.image_alt || deal.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            </div>
                          )}
                          <div className="flex-1">
                            <CardHeader className="pb-3">
                              <div className="flex items-center gap-2 mb-2">
                                {isBoosted && (
                                  <Badge className="bg-primary">
                                    <Sparkles className="h-3 w-3 mr-1" />
                                    Boosted
                                  </Badge>
                                )}
                                {(deal.discount_percent || deal.discount_amount) && (
                                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                                    {deal.discount_amount 
                                      ? `£${deal.discount_amount} OFF` 
                                      : `${deal.discount_percent}% OFF`}
                                  </Badge>
                                )}
                              </div>
                              <CardTitle className="text-lg line-clamp-2">{deal.title}</CardTitle>
                              {deal.description && (
                                <CardDescription className="line-clamp-2">
                                  {deal.description}
                                </CardDescription>
                              )}
                            </CardHeader>
                            <CardContent>
                              <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                                <MapPin className="h-3 w-3" />
                                <span className="truncate">{deal.business.name}</span>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="secondary">{deal.category}</Badge>
                                {deal.business.postcode_area && (
                                  <Badge variant="outline">{deal.business.postcode_area}</Badge>
                                )}
                                {deal.distance_meters !== undefined && deal.distance_meters !== null && (
                                  <span className="text-xs text-muted-foreground">
                                    {formatDistance(deal.distance_meters)}
                                  </span>
                                )}
                              </div>
                            </CardContent>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Regular Deals by Category */}
        {loading ? (
          <DealListSkeleton count={6} />
        ) : error ? (
          <EmptyState
            icon={<RefreshCw className="h-12 w-12" />}
            title="Couldn't load deals"
            description={error}
            action={{
              label: "Retry",
              onClick: fetchDeals,
            }}
          />
        ) : regularDeals.length === 0 && boostedDeals.length === 0 ? (
          <EmptyState
            icon={<Search className="h-12 w-12" />}
            title="No deals match your filters"
            description="Try increasing distance, changing category, or adjusting your search criteria."
            action={{
              label: "Clear Filters",
              onClick: () => {
                setSelectedCategory(null);
                setSearchQuery("");
                setValidNowOnly(false);
                setRadiusKm(null);
              },
            }}
          />
        ) : regularDeals.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="font-medium">All deals are boosted!</p>
            <p className="text-sm mt-2">Check out the boosted deals above.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {sortedCategories.map((category) => {
              const categoryDeals = dealsByCategory[category];
              if (!categoryDeals || categoryDeals.length === 0) return null;

              return (
                <div key={category}>
                  <h2 className="text-xl font-bold mb-4">{category}</h2>
                  <div className="relative">
                    <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory">
                      {categoryDeals.map((deal) => (
                        <Link 
                          to={`/student/deals/${deal.id}`} 
                          key={deal.id} 
                          className="flex-shrink-0 w-[210px] snap-start"
                        >
                          <Card className="transition-all hover:shadow-lg cursor-pointer h-full overflow-hidden flex flex-col">
                            {/* Fixed aspect ratio image area - always shown */}
                            <div className="aspect-[16/9] w-full overflow-hidden bg-muted relative">
                              {deal.image_url ? (
                                <img
                                  src={deal.image_url}
                                  alt={deal.image_alt || deal.title}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.src = '/placeholder.svg';
                                  }}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-muted">
                                  <ShoppingBag className="h-12 w-12 text-muted-foreground/30" />
                                </div>
                              )}
                            </div>
                            <CardHeader className="pb-3 flex-1">
                              <div className="flex items-center gap-2 mb-2 min-h-[24px]">
                                {(deal.discount_percent || deal.discount_amount) && (
                                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-xs">
                                    {deal.discount_amount 
                                      ? `£${deal.discount_amount} OFF` 
                                      : `${deal.discount_percent}% OFF`}
                                  </Badge>
                                )}
                              </div>
                              <CardTitle className="text-base line-clamp-2 min-h-[2.5rem]">{deal.title}</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                              <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                                <MapPin className="h-3 w-3 flex-shrink-0" />
                                <span className="truncate">{deal.business.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="text-xs">{deal.category}</Badge>
                                {deal.business.postcode_area && (
                                  <Badge variant="outline" className="text-xs">{deal.business.postcode_area}</Badge>
                                )}
                              </div>
                              {deal.distance_meters !== undefined && deal.distance_meters !== null && (
                                <div className="text-xs text-muted-foreground mt-2">
                                  {formatDistance(deal.distance_meters)}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
