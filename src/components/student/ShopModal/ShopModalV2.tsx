import { useEffect, useRef, useState, useCallback } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { X, Search, Heart, MapPin, Clock, ExternalLink, Calendar, Tag, Percent, BadgeCheck, AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useCategoryConfig } from "@/hooks/useCategoryConfig";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

interface ShopModalV2Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dealId: string | null;
}

type ActiveTab = "deal" | "menu";

interface DealData {
  id: string;
  title: string;
  description: string | null;
  category: string;
  deal_image_url: string | null;
  image_alt: string | null;
  discount_type: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  original_price: number | null;
  discount_price: number | null;
  average_order_value: number | null;
  start_date: string | null;
  end_date: string | null;
  days_of_week: number[] | null;
  start_time: string | null;
  end_time: string | null;
  fulfilment_type: string | null;
  delivery_url: string | null;
  is_boosted: boolean;
  boost_expires_at: string | null;
  exclusions_text: string | null;
  business: {
    id: string;
    name: string;
    logo_url: string | null;
    banner_url: string | null;
    main_image_url: string | null;
    category: string;
    city: string | null;
    postcode_area: string | null;
    opening_hours: any;
    is_verified: boolean | null;
  };
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDaysOfWeek(days: number[] | null): string {
  if (!days || days.length === 0) return "All days";
  if (days.length === 7) return "Every day";
  
  const sorted = [...days].sort((a, b) => a - b);
  
  // Check for weekdays (Mon-Fri = 1-5)
  if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) {
    return "Weekdays";
  }
  
  // Check for weekends
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) {
    return "Weekends";
  }
  
  return sorted.map(d => DAY_NAMES[d]).join(", ");
}

function formatTimeRange(start: string | null, end: string | null): string {
  if (!start && !end) return "";
  if (start && end) return `${start.slice(0, 5)} – ${end.slice(0, 5)}`;
  if (start) return `From ${start.slice(0, 5)}`;
  return `Until ${end!.slice(0, 5)}`;
}

export function ShopModalV2({ open, onOpenChange, dealId }: ShopModalV2Props) {
  const [showStickyHeader, setShowStickyHeader] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("deal");
  const [deal, setDeal] = useState<DealData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const businessCategory = deal?.business?.category ?? null;
  const { supportsMenu, config: categoryConfig, loading: categoryLoading } = useCategoryConfig(businessCategory);

  // Fetch deal + business data
  const fetchDeal = useCallback(async () => {
    if (!dealId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from("deal")
        .select(`
          id, title, description, category, deal_image_url, image_alt,
          discount_type, discount_percent, discount_amount, original_price, discount_price,
          average_order_value,
          start_date, end_date, days_of_week, start_time, end_time,
          fulfilment_type, delivery_url,
          is_boosted, boost_expires_at,
          exclusions_text,
          status,
          business:business_id (
            id, name, logo_url, banner_url, main_image_url,
            category, city, postcode_area,
            opening_hours,
            is_verified
          )
        `)
        .eq("id", dealId)
        .eq("status", "active")
        .maybeSingle();
      
      if (fetchError) throw fetchError;
      
      if (!data) {
        setError("not_found");
        return;
      }
      
      if (!data.business) {
        setError("business_unavailable");
        return;
      }
      
      setDeal(data as unknown as DealData);
    } catch (err: any) {
      console.error("Error fetching deal:", err);
      setError("network");
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  // Load data when modal opens
  useEffect(() => {
    if (open && dealId) {
      fetchDeal();
    }
  }, [open, dealId, fetchDeal]);

  // Reset state on close
  useEffect(() => {
    if (!open) {
      setShowStickyHeader(false);
      setDeal(null);
      setError(null);
      setActiveTab("deal");
    }
  }, [open]);

  // Intersection Observer to detect when hero scrolls out of view
  useEffect(() => {
    if (!open) return;

    const heroElement = heroRef.current;
    if (!heroElement) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyHeader(!entry.isIntersecting);
      },
      {
        root: scrollContainerRef.current,
        threshold: 0,
        rootMargin: "-1px 0px 0px 0px",
      }
    );

    observer.observe(heroElement);

    return () => observer.disconnect();
  }, [open, loading]);

  const handleClose = () => {
    onOpenChange(false);
  };

  // Derive hero image
  const heroImage = deal?.business?.banner_url || deal?.business?.main_image_url || null;
  
  // Category display name
  const categoryDisplayName = categoryConfig?.display_name || deal?.business?.category || "";
  
  // Location string
  const locationString = [deal?.business?.city, deal?.business?.postcode_area]
    .filter(Boolean)
    .join(", ");

  // Render discount badge
  const renderDiscountBadge = () => {
    if (!deal) return null;
    
    if (deal.discount_percent) {
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-sm font-semibold">
          <Percent className="h-4 w-4" />
          {deal.discount_percent}% OFF
        </div>
      );
    }
    
    if (deal.discount_amount) {
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-sm font-semibold">
          <Tag className="h-4 w-4" />
          £{deal.discount_amount.toFixed(2)} OFF
        </div>
      );
    }
    
    if (deal.original_price && deal.discount_price) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground line-through text-sm">
            £{deal.original_price.toFixed(2)}
          </span>
          <span className="inline-flex items-center px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-sm font-semibold">
            £{deal.discount_price.toFixed(2)}
          </span>
        </div>
      );
    }
    
    return null;
  };

  // Render validity info
  const renderValidityInfo = () => {
    if (!deal) return null;
    
    const parts: string[] = [];
    
    const daysStr = formatDaysOfWeek(deal.days_of_week);
    if (daysStr) parts.push(daysStr);
    
    const timeStr = formatTimeRange(deal.start_time, deal.end_time);
    if (timeStr) parts.push(timeStr);
    
    if (deal.end_date) {
      const endDate = new Date(deal.end_date);
      parts.push(`Until ${format(endDate, "d MMM yyyy")}`);
    }
    
    if (parts.length === 0) return null;
    
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Calendar className="h-4 w-4 flex-shrink-0" />
        <span>{parts.join(" • ")}</span>
      </div>
    );
  };

  // Error states
  if (error === "not_found") {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="h-[100dvh] max-h-[100dvh] flex flex-col p-0 rounded-none">
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Deal not available</h2>
            <p className="text-muted-foreground mb-6">
              This deal is no longer available or has expired.
            </p>
            <Button onClick={handleClose}>Close</Button>
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  if (error === "business_unavailable") {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="h-[100dvh] max-h-[100dvh] flex flex-col p-0 rounded-none">
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Business unavailable</h2>
            <p className="text-muted-foreground mb-6">
              This business is currently unavailable.
            </p>
            <Button onClick={handleClose}>Close</Button>
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  if (error === "network") {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="h-[100dvh] max-h-[100dvh] flex flex-col p-0 rounded-none">
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h2 className="text-xl font-semibold mb-2">Connection error</h2>
            <p className="text-muted-foreground mb-6">
              Unable to load deal details. Please check your connection and try again.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={handleClose}>Close</Button>
              <Button onClick={fetchDeal}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="h-[100dvh] max-h-[100dvh] flex flex-col p-0 rounded-none">
        {/* Sticky Header - appears after hero scrolls away */}
        <div
          className={cn(
            "absolute top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b transition-all duration-300",
            showStickyHeader
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-full pointer-events-none"
          )}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <button
              onClick={handleClose}
              className="p-2 -ml-2 rounded-full hover:bg-muted transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <span className="font-semibold text-base truncate px-4">
              {loading ? "Loading..." : deal?.business?.name || "Business"}
            </span>
            <div className="flex items-center gap-1">
              <button className="p-2 rounded-full hover:bg-muted transition-colors">
                <Search className="h-5 w-5" />
              </button>
              <button className="p-2 rounded-full hover:bg-muted transition-colors">
                <Heart className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Single Scroll Container */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden"
        >
          {/* Hero Image Area */}
          <div ref={heroRef} className="relative h-[220px] flex-shrink-0">
            {heroImage ? (
              <img
                src={heroImage}
                alt={deal?.business?.name || "Business"}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-primary/20 to-muted" />
            )}
            
            {/* Gradient overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            
            {/* Close button overlay */}
            <button
              onClick={handleClose}
              className="absolute top-4 left-4 z-10 p-2 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background transition-colors shadow-lg"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Favourite button */}
            <button className="absolute top-4 right-4 z-10 p-2 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background transition-colors shadow-lg">
              <Heart className="h-5 w-5" />
            </button>

            {/* Boosted badge */}
            {deal?.is_boosted && (
              <div className="absolute bottom-4 left-4 z-10 px-2 py-1 bg-amber-500 text-white text-xs font-semibold rounded">
                Featured
              </div>
            )}
          </div>

          {/* Shop Identity Block */}
          <div className="px-4 py-4 border-b">
            <div className="flex items-start gap-3">
              {/* Logo */}
              {loading ? (
                <Skeleton className="h-14 w-14 rounded-xl flex-shrink-0" />
              ) : deal?.business?.logo_url ? (
                <img
                  src={deal.business.logo_url}
                  alt={deal.business.name}
                  className="h-14 w-14 rounded-xl object-cover flex-shrink-0"
                />
              ) : (
                <div className="h-14 w-14 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                  <span className="text-lg font-bold text-muted-foreground">
                    {deal?.business?.name?.charAt(0)?.toUpperCase() || "?"}
                  </span>
                </div>
              )}
              
              <div className="flex-1 min-w-0">
                {loading ? (
                  <>
                    <Skeleton className="h-7 w-48 mb-2" />
                    <Skeleton className="h-4 w-32" />
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <h1 className="text-xl font-bold truncate">{deal?.business?.name}</h1>
                      {deal?.business?.is_verified && (
                        <BadgeCheck className="h-5 w-5 text-primary flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      {categoryDisplayName}
                      {locationString && (
                        <>
                          <span>•</span>
                          <MapPin className="h-3 w-3" />
                          {locationString}
                        </>
                      )}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Segmented Tabs (Deal | Menu) - only show if supportsMenu */}
          {!loading && !categoryLoading && supportsMenu && (
            <div className="px-4 py-3 border-b">
              <div className="relative flex bg-muted rounded-full p-1">
                {/* Sliding indicator */}
                <div
                  className={cn(
                    "absolute top-1 bottom-1 w-[calc(50%-4px)] bg-background rounded-full shadow-sm transition-transform duration-200",
                    activeTab === "deal"
                      ? "translate-x-0"
                      : "translate-x-full"
                  )}
                />
                <button
                  onClick={() => setActiveTab("deal")}
                  className={cn(
                    "flex-1 py-2 text-sm font-medium rounded-full relative z-10 transition-colors",
                    activeTab === "deal"
                      ? "text-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  Deal
                </button>
                <button
                  onClick={() => setActiveTab("menu")}
                  className={cn(
                    "flex-1 py-2 text-sm font-medium rounded-full relative z-10 transition-colors",
                    activeTab === "menu"
                      ? "text-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  Menu
                </button>
              </div>
            </div>
          )}

          {/* Tab Content */}
          {activeTab === "deal" ? (
            /* Deal Tab Content */
            <div className="px-4 py-4 space-y-5">
              {loading ? (
                /* Loading skeleton */
                <div className="space-y-4">
                  <Skeleton className="h-8 w-28" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-5 w-48" />
                </div>
              ) : deal ? (
                <>
                  {/* Deal Image */}
                  {deal.deal_image_url && (
                    <div className="rounded-xl overflow-hidden">
                      <img
                        src={deal.deal_image_url}
                        alt={deal.image_alt || deal.title}
                        className="w-full h-48 object-cover"
                      />
                    </div>
                  )}

                  {/* Discount Badge */}
                  {renderDiscountBadge()}

                  {/* Title */}
                  <h2 className="text-xl font-bold">{deal.title}</h2>

                  {/* Description */}
                  {deal.description && (
                    <p className="text-muted-foreground">{deal.description}</p>
                  )}

                  {/* Validity Info */}
                  {renderValidityInfo()}

                  {/* Fulfilment Badge */}
                  {deal.fulfilment_type && (
                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full text-sm">
                        {deal.fulfilment_type === "delivery" ? (
                          <>
                            <Clock className="h-3.5 w-3.5" />
                            <span>Delivery</span>
                          </>
                        ) : deal.fulfilment_type === "pickup" ? (
                          <>
                            <MapPin className="h-3.5 w-3.5" />
                            <span>Pick-up</span>
                          </>
                        ) : (
                          <span className="capitalize">{deal.fulfilment_type}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* External Order Button */}
                  {deal.delivery_url && (
                    <a
                      href={deal.delivery_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 w-full justify-center py-3 px-4 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Order online
                    </a>
                  )}

                  {/* Exclusions / Terms */}
                  {deal.exclusions_text && (
                    <div className="pt-4 border-t">
                      <h3 className="text-sm font-semibold mb-2">Terms & Conditions</h3>
                      <p className="text-sm text-muted-foreground">{deal.exclusions_text}</p>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          ) : (
            /* Menu Tab Content - Placeholder */
            <div className="px-4 py-8 text-center">
              <p className="text-muted-foreground">
                Menu items will be added in Prompt 3
              </p>
              {/* TODO: menu section chips + scroll-spy */}
              {/* TODO: ordering_enabled gating for add-to-cart */}
            </div>
          )}

          {/* Bottom padding for safe area */}
          <div className="h-8" />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
