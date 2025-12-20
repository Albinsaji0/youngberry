import { useEffect, useRef, useState } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { X, Search, Heart, MapPin, Clock, Star, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ShopModalV2Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dealId: string | null;
}

type FulfilmentType = "delivery" | "pickup";

export function ShopModalV2({ open, onOpenChange, dealId }: ShopModalV2Props) {
  const [showStickyHeader, setShowStickyHeader] = useState(false);
  const [fulfilmentType, setFulfilmentType] = useState<FulfilmentType>("pickup");
  const heroRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // TODO: load deal + business data by dealId
  // useEffect(() => {
  //   if (dealId && open) {
  //     // fetch deal data from supabase
  //   }
  // }, [dealId, open]);

  // Intersection Observer to detect when hero scrolls out of view
  useEffect(() => {
    if (!open) {
      setShowStickyHeader(false);
      return;
    }

    const heroElement = heroRef.current;
    if (!heroElement) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show sticky header when hero is NOT intersecting (scrolled away)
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
  }, [open]);

  const handleClose = () => {
    onOpenChange(false);
  };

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
              Business Name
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
            {/* Placeholder gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-primary/20 to-muted" />
            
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
          </div>

          {/* Shop Identity Block */}
          <div className="px-4 py-4 border-b">
            <h1 className="text-2xl font-bold mb-1">Business Name</h1>
            <p className="text-sm text-muted-foreground">
              Category • 0.5 mi • $$
            </p>
          </div>

          {/* Fulfilment Segmented Control */}
          <div className="px-4 py-3 border-b">
            <div className="relative flex bg-muted rounded-full p-1">
              {/* Sliding indicator */}
              <div
                className={cn(
                  "absolute top-1 bottom-1 w-[calc(50%-4px)] bg-background rounded-full shadow-sm transition-transform duration-200",
                  fulfilmentType === "delivery"
                    ? "translate-x-0"
                    : "translate-x-full"
                )}
              />
              <button
                onClick={() => setFulfilmentType("delivery")}
                className={cn(
                  "flex-1 py-2 text-sm font-medium rounded-full relative z-10 transition-colors",
                  fulfilmentType === "delivery"
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                Delivery
              </button>
              <button
                onClick={() => setFulfilmentType("pickup")}
                className={cn(
                  "flex-1 py-2 text-sm font-medium rounded-full relative z-10 transition-colors",
                  fulfilmentType === "pickup"
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                Pick-up
              </button>
            </div>
          </div>

          {/* Quick Info Pills Row */}
          <div className="px-4 py-3 border-b overflow-x-auto">
            <div className="flex gap-2 min-w-max">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full text-sm">
                <Clock className="h-3.5 w-3.5" />
                <span>15-25 min</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full text-sm">
                <MapPin className="h-3.5 w-3.5" />
                <span>0.5 mi</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full text-sm">
                <Star className="h-3.5 w-3.5 fill-current" />
                <span>4.8 (200+)</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full text-sm">
                <span>£0.99 delivery</span>
              </div>
            </div>
          </div>

          {/* Promo/Message Card */}
          <div className="px-4 py-3">
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl p-4 shadow-sm border border-primary/10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">Student Deal Available</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Show your student ID at checkout
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
          </div>

          {/* TODO: Deal | Menu segmented tabs (food only) */}
          {/* This will be a tab switcher for food businesses */}

          {/* TODO: menu section chips + scroll-spy */}
          {/* Horizontal chip row that syncs with scroll position */}

          {/* TODO: ordering_enabled gating for add-to-cart */}
          {/* Check business_order_settings.ordering_enabled before showing cart actions */}

          {/* Content Placeholder Area */}
          <div className="px-4 py-4 space-y-4">
            {/* Skeleton blocks */}
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-3">
                <div className="h-5 w-32 bg-muted rounded animate-pulse" />
                <div className="space-y-2">
                  {[1, 2].map((j) => (
                    <div
                      key={j}
                      className="flex gap-3 p-3 rounded-lg border bg-card"
                    >
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-3/4 bg-muted rounded animate-pulse" />
                        <div className="h-3 w-1/2 bg-muted rounded animate-pulse" />
                        <div className="h-3 w-1/4 bg-muted rounded animate-pulse" />
                      </div>
                      <div className="h-20 w-20 bg-muted rounded-lg animate-pulse flex-shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom padding for safe area */}
          <div className="h-8" />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
