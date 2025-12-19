import { useState, useEffect } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { supabase } from "@/integrations/supabase/client";
import { ShopModalHero } from "./ShopModalHero";
import { ShopModalTabs } from "./ShopModalTabs";
import { DealTabContent } from "./DealTabContent";
import { MenuTabContent } from "./MenuTabContent";
import { ShopModalSkeleton } from "./ShopModalSkeleton";
import { trackEvent } from "@/lib/eventTracking";

interface Deal {
  id: string;
  title: string;
  description: string | null;
  category: string;
  deal_image_url: string | null;
  image_alt: string | null;
  is_boosted: boolean;
  boost_expires_at: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  discount_type: string | null;
  original_price: number | null;
  discount_price: number | null;
  average_order_value: number | null;
  max_redemptions_per_student: number | null;
  cooldown_days: number | null;
  exclusions_text: string | null;
  tags: string[] | null;
  start_date: string | null;
  end_date: string | null;
  days_of_week: number[] | null;
  start_time: string | null;
  end_time: string | null;
  fulfilment_type: string | null;
  delivery_url: string | null;
  business: {
    id: string;
    name: string;
    logo_url: string | null;
    banner_url: string | null;
    main_image_url: string | null;
    category: string | null;
    tags: string[] | null;
    supports_orders: boolean;
    supports_bookings: boolean;
    address: string | null;
    city: string | null;
    postcode: string | null;
    postcode_area: string | null;
    latitude: number | null;
    longitude: number | null;
    opening_hours: any;
    is_verified: boolean | null;
    loyalty_enabled: boolean;
    loyalty_stamps_required: number;
    loyalty_reward_description: string | null;
  };
}

interface ShopModalProps {
  dealId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ShopModal({ dealId, isOpen, onClose }: ShopModalProps) {
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"deal" | "menu">("deal");
  const [isFavourite, setIsFavourite] = useState(false);
  const [redemptionCount, setRedemptionCount] = useState(0);
  const [lastRedemptionDate, setLastRedemptionDate] = useState<Date | null>(null);
  const [loyaltyProgress, setLoyaltyProgress] = useState(0);

  // Determine if this is a food merchant
  const isFoodMerchant = (business: Deal["business"]): boolean => {
    const foodCategories = ["food", "drink", "coffee", "restaurant", "cafe", "bar"];
    const categoryMatch = foodCategories.includes(business.category?.toLowerCase() || "");
    const supportsOrders = business.supports_orders === true;
    return categoryMatch || supportsOrders;
  };

  useEffect(() => {
    if (isOpen && dealId) {
      setActiveTab("deal");
      fetchDeal();
      checkFavourite();
      checkRedemptionStatus();
    }
  }, [isOpen, dealId]);

  useEffect(() => {
    if (deal?.business.id && deal.business.loyalty_enabled) {
      loadLoyaltyProgress();
    }
  }, [deal?.business.id]);

  const fetchDeal = async () => {
    if (!dealId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from("deal")
        .select(`
          id,
          title,
          description,
          category,
          deal_image_url,
          image_alt,
          is_boosted,
          boost_expires_at,
          discount_percent,
          discount_amount,
          discount_type,
          original_price,
          discount_price,
          average_order_value,
          max_redemptions_per_student,
          cooldown_days,
          exclusions_text,
          tags,
          start_date,
          end_date,
          days_of_week,
          start_time,
          end_time,
          fulfilment_type,
          delivery_url,
          business:business_id (
            id,
            name,
            logo_url,
            banner_url,
            main_image_url,
            category,
            tags,
            supports_orders,
            supports_bookings,
            address,
            city,
            postcode,
            postcode_area,
            latitude,
            longitude,
            opening_hours,
            is_verified,
            loyalty_enabled,
            loyalty_stamps_required,
            loyalty_reward_description
          )
        `)
        .eq("id", dealId)
        .eq("status", "active")
        .single();

      if (fetchError) throw fetchError;
      
      if (!data) {
        setError("This deal is no longer available");
        return;
      }

      setDeal(data as Deal);
      
      // Track modal open
      trackEvent({
        eventType: "deal_modal_open",
        entityType: "deal",
        entityId: dealId,
        metadata: { business_id: (data as Deal).business.id, source: "card_tap" }
      });
    } catch (err) {
      console.error("Error fetching deal:", err);
      setError("Couldn't load deal details");
    } finally {
      setLoading(false);
    }
  };

  const checkFavourite = async () => {
    if (!dealId) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("favourite")
        .select("id")
        .eq("user_id", user.id)
        .eq("deal_id", dealId)
        .maybeSingle();

      setIsFavourite(!!data);
    } catch (err) {
      console.error("Error checking favourite:", err);
    }
  };

  const checkRedemptionStatus = async () => {
    if (!dealId) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("redemption")
        .select("redeemed_at")
        .eq("student_user_id", user.id)
        .eq("deal_id", dealId)
        .order("redeemed_at", { ascending: false });

      if (data && data.length > 0) {
        setRedemptionCount(data.length);
        setLastRedemptionDate(new Date(data[0].redeemed_at));
      } else {
        setRedemptionCount(0);
        setLastRedemptionDate(null);
      }
    } catch (err) {
      console.error("Error checking redemption:", err);
    }
  };

  const loadLoyaltyProgress = async () => {
    if (!deal?.business.id) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("stamp_wallet")
        .select("stamps_earned")
        .eq("business_id", deal.business.id)
        .eq("user_id", user.id)
        .maybeSingle();

      setLoyaltyProgress(data?.stamps_earned || 0);
    } catch (err) {
      console.error("Error loading loyalty:", err);
    }
  };

  const toggleFavourite = async () => {
    if (!deal) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (isFavourite) {
        await supabase
          .from("favourite")
          .delete()
          .eq("user_id", user.id)
          .eq("deal_id", deal.id);
        setIsFavourite(false);
      } else {
        await supabase
          .from("favourite")
          .insert({ user_id: user.id, deal_id: deal.id });
        setIsFavourite(true);
        
        trackEvent({
          eventType: "deal_favourite",
          entityType: "deal",
          entityId: deal.id,
          metadata: { business_id: deal.business.id }
        });
      }
    } catch (err) {
      console.error("Error toggling favourite:", err);
    }
  };

  const handleTabChange = (tab: "deal" | "menu") => {
    setActiveTab(tab);
    if (tab === "menu" && deal) {
      trackEvent({
        eventType: "menu_tab_view",
        entityType: "deal",
        entityId: deal.id,
        metadata: { business_id: deal.business.id }
      });
    }
  };

  const handleClose = () => {
    setDeal(null);
    setLoading(true);
    setError(null);
    setActiveTab("deal");
    onClose();
  };

  const showMenuTab = deal && isFoodMerchant(deal.business);

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DrawerContent className="h-[95vh] max-h-[95vh] flex flex-col">
        {loading ? (
          <ShopModalSkeleton />
        ) : error || !deal ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-4">{error || "Deal not found"}</p>
              <button 
                onClick={handleClose}
                className="text-primary underline"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            <ShopModalHero 
              deal={deal}
              isFavourite={isFavourite}
              onToggleFavourite={toggleFavourite}
              onClose={handleClose}
            />
            
            {showMenuTab && (
              <ShopModalTabs 
                activeTab={activeTab} 
                onTabChange={handleTabChange} 
              />
            )}
            
            <div className="flex-1 overflow-y-auto">
              {activeTab === "deal" && (
                <DealTabContent 
                  deal={deal}
                  redemptionCount={redemptionCount}
                  lastRedemptionDate={lastRedemptionDate}
                  loyaltyProgress={loyaltyProgress}
                  onRedemptionComplete={() => {
                    checkRedemptionStatus();
                    loadLoyaltyProgress();
                  }}
                />
              )}
              {activeTab === "menu" && showMenuTab && (
                <MenuTabContent businessId={deal.business.id} />
              )}
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
