import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { ArrowLeft, MapPin, Sparkles, QrCode, Ticket, Copy, Check, Heart, Clock, ChevronLeft, ChevronRight, AlertCircle, CheckCircle, Flag, UtensilsCrossed, ChevronDown, ExternalLink, Truck, Package, Gift } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { createRedemption, claimReward } from "@/lib/redemption";

interface Deal {
  id: string;
  title: string;
  description: string;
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
    address: string | null;
    city: string | null;
    postcode: string | null;
    postcode_area: string | null;
    opening_hours: any;
    latitude: number | null;
    longitude: number | null;
    is_verified: boolean;
    main_image_url: string | null;
    gallery_image_urls: string[] | null;
    loyalty_enabled: boolean;
    loyalty_stamps_required: number;
    loyalty_reward_description: string | null;
  };
}

interface MenuItem {
  id: string;
  business_id: string;
  section_name: string;
  name: string;
  description: string | null;
  price: number;
  tags: string[] | null;
  position: number | null;
  is_available: boolean;
}

export default function DealDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanDialogOpen, setScanDialogOpen] = useState(false);
  const [codeDialogOpen, setCodeDialogOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const [hasRedeemed, setHasRedeemed] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isFavourite, setIsFavourite] = useState(false);
  const [redemptionCount, setRedemptionCount] = useState(0);
  const [lastRedemptionDate, setLastRedemptionDate] = useState<Date | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [loyaltyEnabled, setLoyaltyEnabled] = useState(false);
  const [loyaltyStampsRequired, setLoyaltyStampsRequired] = useState(10);
  const [loyaltyRewardDescription, setLoyaltyRewardDescription] = useState<string | null>(null);
  const [loyaltyProgress, setLoyaltyProgress] = useState(0);
  const [loadingLoyalty, setLoadingLoyalty] = useState(false);
  const [rewardDialogOpen, setRewardDialogOpen] = useState(false);
  const [collectingReward, setCollectingReward] = useState(false);
  const [savingsDialogOpen, setSavingsDialogOpen] = useState(false);
  const [savingsBillAmount, setSavingsBillAmount] = useState("");
  const [isSavingSavings, setIsSavingSavings] = useState(false);
  const [lastRedemptionId, setLastRedemptionId] = useState<string | null>(null);

  useEffect(() => {
    fetchDeal();
    checkFavourite();
    checkRedemptionStatus();
    
    // Track deal view event
    if (id) {
      import("@/lib/eventTracking").then(({ trackEvent }) => {
        trackEvent({
          eventType: "deal_view",
          entityType: "deal",
          entityId: id,
          metadata: { source: "detail_page" }
        });
      });
    }
  }, [id]);

  useEffect(() => {
    if (deal?.business.id) {
      loadLoyalty();
    }
  }, [deal?.business.id]);

  const fetchDeal = async () => {
    try {
      const { data, error } = await supabase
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
            opening_hours,
            latitude,
            longitude,
            is_verified,
            main_image_url,
            gallery_image_urls,
            loyalty_enabled,
            loyalty_stamps_required,
            loyalty_reward_description
          )
        `)
        .eq("id", id)
        .eq("status", "active")
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        setDeal(null);
        toast({
          title: "Deal not available",
          description: "This deal is no longer active or has been removed.",
          variant: "destructive",
        });
      } else {
        setDeal(data as Deal);
        
        // Track view (increment view_count)
        await supabase
          .from("deal")
          .update({ view_count: (data.view_count || 0) + 1 })
          .eq("id", id);
      }
    } catch (error) {
      console.error("Error fetching deal:", error);
      toast({
        title: "Error",
        description: "Couldn't load deal details. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMenu = async () => {
    if (!deal?.business.id || menuItems.length > 0) return;
    
    setLoadingMenu(true);
    try {
      const { data, error } = await supabase
        .from("menu_item")
        .select("*")
        .eq("business_id", deal.business.id)
        .eq("is_available", true)
        .order("section_name", { ascending: true })
        .order("position", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });

      if (error) throw error;
      setMenuItems(data || []);
    } catch (error) {
      console.error("Error loading menu:", error);
    } finally {
      setLoadingMenu(false);
    }
  };

  const loadLoyalty = async () => {
    if (!deal?.business.id) return;
    
    setLoadingLoyalty(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Use data from the already-loaded business
      setLoyaltyEnabled(deal.business.loyalty_enabled);
      setLoyaltyStampsRequired(deal.business.loyalty_stamps_required);
      setLoyaltyRewardDescription(deal.business.loyalty_reward_description);

      if (deal.business.loyalty_enabled) {
        // Get user's stamp wallet
        const { data: walletData, error: walletError } = await supabase
          .from("stamp_wallet")
          .select("stamps_earned")
          .eq("business_id", deal.business.id)
          .eq("user_id", user.id)
          .maybeSingle();

        if (walletError && walletError.code !== 'PGRST116') throw walletError;
        setLoyaltyProgress(walletData?.stamps_earned || 0);
      }
    } catch (error) {
      console.error("Error loading loyalty:", error);
    } finally {
      setLoadingLoyalty(false);
    }
  };

  const checkFavourite = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("favourite")
        .select("id")
        .eq("user_id", user.id)
        .eq("deal_id", id)
        .maybeSingle();

      setIsFavourite(!!data);
    } catch (error) {
      console.error("Error checking favourite:", error);
    }
  };

  const toggleFavourite = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (isFavourite) {
        const { error } = await supabase
          .from("favourite")
          .delete()
          .eq("user_id", user.id)
          .eq("deal_id", id);

        if (error) throw error;

        setIsFavourite(false);
        toast({ title: "Removed from favourites" });
      } else {
        const { error } = await supabase
          .from("favourite")
          .insert({ user_id: user.id, deal_id: id });

        if (error) throw error;

        setIsFavourite(true);
        toast({ title: "Added to favourites" });
        
        // Track favourite event
        import("@/lib/eventTracking").then(({ trackEvent }) => {
          trackEvent({
            eventType: "deal_favourite",
            entityType: "deal",
            entityId: id,
            metadata: { business_id: deal?.business.id }
          });
        });
      }
    } catch (error: any) {
      console.error("Error toggling favourite:", error);
      toast({
        title: "Error updating favourites",
        description: "Please try again",
        variant: "destructive"
      });
    }
  };

  const checkRedemptionStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("redemption")
        .select("redeemed_at")
        .eq("student_user_id", user.id)
        .eq("deal_id", id)
        .order("redeemed_at", { ascending: false });

      if (data && data.length > 0) {
        setRedemptionCount(data.length);
        setLastRedemptionDate(new Date(data[0].redeemed_at));
      }
    } catch (error) {
      console.error("Error checking redemption status:", error);
    }
  };

  const canRedeem = () => {
    if (!deal) return false;

    // Check max redemptions per student
    if (deal.max_redemptions_per_student && redemptionCount >= deal.max_redemptions_per_student) {
      return false;
    }

    // Check cooldown period
    if (deal.cooldown_days && lastRedemptionDate) {
      const daysSinceLastRedemption = Math.floor(
        (Date.now() - lastRedemptionDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceLastRedemption < deal.cooldown_days) {
        return false;
      }
    }

    return true;
  };

  const getRedemptionMessage = () => {
    if (!deal) return "";

    if (!canRedeem()) {
      if (deal.max_redemptions_per_student && redemptionCount >= deal.max_redemptions_per_student) {
        return `You've reached the maximum of ${deal.max_redemptions_per_student} redemption${deal.max_redemptions_per_student > 1 ? 's' : ''} for this deal.`;
      }
      
      if (deal.cooldown_days && lastRedemptionDate) {
        const daysSinceLastRedemption = Math.floor(
          (Date.now() - lastRedemptionDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        const daysRemaining = deal.cooldown_days - daysSinceLastRedemption;
        return `You can redeem this deal again in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}.`;
      }
    }

    return "";
  };

  const handleSubmitReport = async () => {
    if (!reportReason || !deal) return;

    setIsSubmittingReport(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Please log in",
          description: "You must be logged in to report a deal",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase.from("deal_report").insert({
        deal_id: deal.id,
        business_id: deal.business.id,
        student_user_id: user.id,
        reason: reportReason,
        details: reportDetails || null,
        status: "open"
      });

      if (error) throw error;

      toast({
        title: "Report submitted",
        description: "Thank you for helping us maintain quality. We'll review this report."
      });

      setReportDialogOpen(false);
      setReportReason("");
      setReportDetails("");
    } catch (error) {
      console.error("Error submitting report:", error);
      toast({
        title: "Error submitting report",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleCollectReward = () => {
    setRewardDialogOpen(true);
  };

  const confirmCollectReward = async () => {
    if (!deal?.business.id) return;

    setCollectingReward(true);
    try {
      const result = await claimReward(deal.business.id, loyaltyStampsRequired);

      if (!result.success) {
        throw new Error(result.error || "Failed to claim reward");
      }

      toast({
        title: "Reward collected!",
        description: "Show this screen to staff to claim your reward.",
      });

      // Refresh loyalty data
      await loadLoyalty();
      setRewardDialogOpen(false);
    } catch (error: any) {
      console.error("Error collecting reward:", error);
      toast({
        variant: "destructive",
        title: "Error collecting reward",
        description: error.message || "Failed to collect reward. Please try again.",
      });
    } finally {
      setCollectingReward(false);
    }
  };

  const calculateStudentDiscount = (billAmount: number): number => {
    if (!deal) return 0;

    if (deal.discount_type === "price" && deal.original_price && deal.discount_price) {
      // For price deals, savings = original - discount price (per item)
      return deal.original_price - deal.discount_price;
    } else if (deal.discount_percent) {
      // For percent deals: discount = bill * P / (100 - P)
      const p = deal.discount_percent;
      if (p >= 100) return 0;
      return (billAmount * p) / (100 - p);
    }

    return 0;
  };

  const handleSaveSavings = async () => {
    if (!lastRedemptionId || !deal) return;

    const billAmount = parseFloat(savingsBillAmount);
    if (isNaN(billAmount) || billAmount < 0) {
      toast({
        variant: "destructive",
        title: "Invalid amount",
        description: "Please enter a valid positive number",
      });
      return;
    }

    setIsSavingSavings(true);
    try {
      const discountAmount = calculateStudentDiscount(billAmount);

      const { error } = await supabase
        .from("redemption")
        .update({
          student_bill_amount: billAmount,
          student_discount_amount: discountAmount,
        })
        .eq("id", lastRedemptionId);

      if (error) throw error;

      toast({
        title: `Saved approx £${discountAmount.toFixed(2)} on this visit 🎉`,
        description: "Your savings have been recorded",
      });

      setSavingsDialogOpen(false);
    } catch (error) {
      console.error("Error saving savings:", error);
      toast({
        variant: "destructive",
        title: "Error saving",
        description: "Please try again",
      });
    } finally {
      setIsSavingSavings(false);
    }
  };

  const handleSkipSavings = () => {
    setSavingsDialogOpen(false);
    toast({
      title: "Offer redeemed",
      description: "You can add your savings later from the Savings tab",
    });
  };

  const calculateDiscountedPrice = () => {
    if (!deal || !deal.average_order_value) return null;

    const originalPrice = deal.average_order_value;
    let discount = 0;

    if (deal.discount_amount) {
      discount = deal.discount_amount;
    } else if (deal.discount_percent) {
      discount = originalPrice * (deal.discount_percent / 100);
    }

    const finalPrice = Math.max(0, originalPrice - discount);
    return { originalPrice, finalPrice, discount };
  };

  const isBusinessOpen = () => {
    if (!deal?.business?.opening_hours) return null;

    const now = new Date();
    const dayOfWeek = now.getDay();
    const currentTime = now.toTimeString().slice(0, 5);

    const hours = deal.business.opening_hours as any;
    const dayKey = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][dayOfWeek];
    const todayHours = hours[dayKey];

    if (!todayHours || todayHours.closed) return false;

    return currentTime >= todayHours.open && currentTime <= todayHours.close;
  };

  const getTodayHours = () => {
    if (!deal?.business?.opening_hours) return null;

    const now = new Date();
    const dayOfWeek = now.getDay();
    const hours = deal.business.opening_hours as any;
    const dayKey = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][dayOfWeek];
    const todayHours = hours[dayKey];

    if (!todayHours || todayHours.closed) return "Closed today";

    return `${todayHours.open} - ${todayHours.close}`;
  };

  const handleGenerateCode = () => {
    // Generate a random test code
    const code = `YB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    setGeneratedCode(code);
    setCodeDialogOpen(true);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode);
    setCodeCopied(true);
    toast({
      title: "Code copied",
      description: "Code has been copied to clipboard",
    });
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleTestRedemption = async () => {
    if (isRedeeming || hasRedeemed || !canRedeem()) return;

    setIsRedeeming(true);
    try {
      // Get business_id from deal
      const businessId = deal?.business?.id;
      if (!businessId || !deal) {
        toast({
          title: "Error",
          description: "Business information not available.",
          variant: "destructive",
        });
        return;
      }

      // Use unified redemption helper with 'manual' channel
      const result = await createRedemption({
        dealId: deal.id,
        businessId,
        channel: 'manual',
        billAmount: null,
        discountAmount: null,
      });

      if (!result.success) {
        return;
      }

      // Store the redemption ID for savings tracking
      if (result.redemptionId) {
        setLastRedemptionId(result.redemptionId);
      }

      // Success
      setHasRedeemed(true);
      setRedemptionCount(redemptionCount + 1);
      setLastRedemptionDate(new Date());
      
      // Show savings tracking dialog
      setSavingsBillAmount("");
      setSavingsDialogOpen(true);
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/student/home");
    }
  };

  const handleDeliveryClick = () => {
    if (deal?.delivery_url) {
      window.open(deal.delivery_url, "_blank");
      // Track event
      import("@/lib/eventTracking").then(({ trackEvent }) => {
        trackEvent({
          eventType: "deal_delivery_click",
          entityType: "deal",
          entityId: deal.id,
          metadata: { business_id: deal.business.id }
        });
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="animate-pulse">
          <div className="h-64 bg-muted"></div>
          <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
            <div className="h-8 bg-muted rounded w-3/4"></div>
            <div className="h-32 bg-muted rounded"></div>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <Button variant="ghost" onClick={handleBack} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Deal No Longer Available</h2>
            <p className="text-muted-foreground">This deal has been paused or removed by the business.</p>
            <Button onClick={handleBack} className="mt-4">
              Browse Other Deals
            </Button>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  const isBoosted = deal.is_boosted && (!deal.boost_expires_at || new Date(deal.boost_expires_at) > new Date());
  
  // Business main image as hero, or deal image as fallback
  const heroImage = deal.business.main_image_url || deal.deal_image_url;
  
  const priceCalc = calculateDiscountedPrice();
  const businessOpen = isBusinessOpen();
  const todayHours = getTodayHours();

  const formatValidityPeriod = () => {
    const parts: string[] = [];
    
    if (deal.days_of_week && deal.days_of_week.length > 0) {
      const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      const days = deal.days_of_week.map(d => dayNames[d]).join(", ");
      parts.push(days);
    } else {
      parts.push("Every day");
    }

    if (deal.start_time && deal.end_time) {
      parts.push(`${deal.start_time.slice(0, 5)}–${deal.end_time.slice(0, 5)}`);
    } else {
      parts.push("All day");
    }

    if (deal.end_date) {
      parts.push(`until ${new Date(deal.end_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`);
    }

    return parts.join(" • ");
  };

  const getFulfilmentBadge = () => {
    const type = deal.fulfilment_type || 'pickup';
    switch (type) {
      case 'pickup':
        return <Badge variant="secondary" className="gap-1"><Package className="h-3 w-3" /> Pickup only</Badge>;
      case 'delivery':
        return <Badge variant="secondary" className="gap-1"><Truck className="h-3 w-3" /> Delivery available</Badge>;
      case 'both':
        return <Badge variant="secondary" className="gap-1"><Package className="h-3 w-3 mr-0.5" /><Truck className="h-3 w-3" /> Pickup & delivery</Badge>;
      default:
        return null;
    }
  };

  const groupedMenuItems = menuItems.reduce((acc, item) => {
    if (!acc[item.section_name]) {
      acc[item.section_name] = [];
    }
    acc[item.section_name].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Hero Image */}
      <div className="relative h-80 overflow-hidden bg-muted">
        {heroImage ? (
          <img
            src={heroImage}
            alt={deal.business.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5" />
        )}
        
        {/* Overlay Buttons */}
        <Button
          variant="secondary"
          size="sm"
          onClick={handleBack}
          className="absolute top-4 left-4 rounded-full shadow-lg"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="absolute top-4 right-4 flex gap-2">
          <Button
            variant="secondary"
            size="icon"
            onClick={toggleFavourite}
            className="rounded-full shadow-lg"
          >
            <Heart className={`h-4 w-4 ${isFavourite ? 'fill-red-500 text-red-500' : ''}`} />
          </Button>
          {isBoosted && (
            <Badge className="bg-primary shadow-lg">
              <Sparkles className="h-3 w-3 mr-1" />
              Boosted
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Business Info */}
        <div>
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-3xl font-bold">{deal.business.name}</h1>
              {deal.business.is_verified && (
                <Badge variant="secondary" className="gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Verified
                </Badge>
              )}
            </div>
            {businessOpen !== null && (
              <Badge variant={businessOpen ? "default" : "secondary"} className="mt-1">
                <Clock className="h-3 w-3 mr-1" />
                {businessOpen ? "Open" : "Closed"}
              </Badge>
            )}
          </div>
          <div className="flex items-start gap-2 text-muted-foreground mb-3">
            <MapPin className="h-4 w-4 mt-1 flex-shrink-0" />
            <div className="text-sm">
              {deal.business.address && <div>{deal.business.address}</div>}
              {deal.business.city && deal.business.postcode && (
                <div>{deal.business.city}, {deal.business.postcode}</div>
              )}
              {todayHours && (
                <div className="text-xs mt-1">Today: {todayHours}</div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{deal.category}</Badge>
            {getFulfilmentBadge()}
            {deal.tags && deal.tags.map((tag) => (
              <Badge key={tag} variant="outline">{tag}</Badge>
            ))}
          </div>
        </div>

        {/* Best Offer Card */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-primary" />
              Best offer for you
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Select this offer and then scan to redeem
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Deal Image Inside Card */}
            {deal.deal_image_url && (
              <div className="mb-4 -mx-6 -mt-2">
                <img
                  src={deal.deal_image_url}
                  alt={deal.title}
                  className="w-full aspect-video object-cover rounded-t-lg"
                />
              </div>
            )}
            
            <div>
              {(deal.discount_percent || deal.discount_amount) && (
                <Badge variant="secondary" className="mb-3 bg-primary/10 text-primary border-primary/20 text-lg px-3 py-1">
                  {deal.discount_amount 
                    ? `£${deal.discount_amount} OFF` 
                    : `${deal.discount_percent}% OFF`}
                </Badge>
              )}
              <h2 className="text-2xl font-bold mb-2">{deal.title}</h2>
              <p className="text-muted-foreground">{deal.description}</p>
            </div>

            {priceCalc && (
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-sm text-muted-foreground mb-1">Typical spend:</p>
                <div className="flex items-center gap-2">
                  <span className="text-lg line-through text-muted-foreground">
                    £{priceCalc.originalPrice.toFixed(2)}
                  </span>
                  <span className="text-2xl font-bold text-primary">
                    £{priceCalc.finalPrice.toFixed(2)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    (save £{priceCalc.discount.toFixed(2)})
                  </span>
                </div>
              </div>
            )}

            <div className="pt-2 border-t space-y-2">
              <div>
                <p className="text-sm font-medium mb-1">Valid:</p>
                <p className="text-sm text-muted-foreground">{formatValidityPeriod()}</p>
              </div>
              {deal.max_redemptions_per_student && (
                <div>
                  <p className="text-sm font-medium mb-1">Limit:</p>
                  <p className="text-sm text-muted-foreground">
                    {redemptionCount} / {deal.max_redemptions_per_student} uses
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Delivery Button */}
        {(deal.fulfilment_type === 'delivery' || deal.fulfilment_type === 'both') && deal.delivery_url && (
          <Card>
            <CardContent className="pt-6 space-y-3">
              <Button onClick={handleDeliveryClick} className="w-full" size="lg">
                <ExternalLink className="h-4 w-4 mr-2" />
                Order online on restaurant website
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                You'll be redirected to the restaurant's website to complete your order
              </p>
            </CardContent>
          </Card>
        )}

        {/* Menu Section */}
        {menuItems.length > 0 || !loadingMenu ? (
          <Card>
            <Collapsible open={menuOpen} onOpenChange={(open) => {
              setMenuOpen(open);
              if (open) loadMenu();
            }}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <UtensilsCrossed className="h-5 w-5" />
                      View Menu
                    </CardTitle>
                    <ChevronDown className={`h-5 w-5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  {loadingMenu ? (
                    <div className="text-center py-4 text-muted-foreground">Loading menu...</div>
                  ) : menuItems.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">Menu not available</div>
                  ) : (
                    <div className="space-y-6">
                      {Object.entries(groupedMenuItems).map(([section, items]) => (
                        <div key={section}>
                          <h3 className="font-semibold text-lg mb-3 border-b pb-2">{section}</h3>
                          <div className="space-y-4">
                            {items.map((item) => (
                              <div key={item.id} className="flex justify-between items-start gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start gap-2 flex-wrap">
                                    <p className="font-medium">{item.name}</p>
                                    {item.tags && item.tags.length > 0 && (
                                      <div className="flex flex-wrap gap-1">
                                        {item.tags.map((tag, i) => (
                                          <Badge key={i} variant="secondary" className="text-xs uppercase">
                                            {tag}
                                          </Badge>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  {item.description && (
                                    <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                                  )}
                                </div>
                                <p className="font-semibold whitespace-nowrap">£{item.price.toFixed(2)}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        ) : null}

        {/* Loyalty Progress Card */}
        {loyaltyEnabled && !loadingLoyalty && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="h-5 w-5" />
                Loyalty with {deal.business.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Stamps collected</p>
                  <p className="text-3xl font-bold">
                    {loyaltyProgress} / {loyaltyStampsRequired}
                  </p>
                </div>
                {loyaltyStampsRequired <= 12 && (
                  <div className="flex gap-1 flex-wrap">
                    {Array.from({ length: loyaltyStampsRequired }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                          i < loyaltyProgress
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'border-muted-foreground/20'
                        }`}
                      >
                        {i < loyaltyProgress && (
                          <Check className="h-4 w-4" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {loyaltyStampsRequired > 12 && (
                  <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                    <div 
                      className="bg-primary h-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (loyaltyProgress / loyaltyStampsRequired) * 100)}%` }}
                    />
                  </div>
                )}
              </div>
              {loyaltyRewardDescription && (
                <div className="pt-3 border-t">
                  <p className="text-sm font-medium mb-1">Reward:</p>
                  <p className="text-sm text-muted-foreground">{loyaltyRewardDescription}</p>
                </div>
              )}

              {loyaltyProgress < loyaltyStampsRequired && (
                <p className="text-sm text-muted-foreground pt-3 border-t">
                  You need {loyaltyStampsRequired - loyaltyProgress} more stamp{loyaltyStampsRequired - loyaltyProgress !== 1 ? 's' : ''} to get your reward.
                </p>
              )}

              {loyaltyProgress >= loyaltyStampsRequired && (
                <div className="pt-3 border-t">
                  <Button
                    className="w-full"
                    onClick={handleCollectReward}
                  >
                    <Gift className="h-4 w-4 mr-2" />
                    Collect your reward
                  </Button>
                </div>
              )}

              <div className="pt-3 border-t">
                <p className="text-xs text-muted-foreground">
                  Collect stamps by redeeming offers at this business
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Fine Print / Terms */}
        {deal.exclusions_text && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Terms & Conditions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {deal.exclusions_text}
              </p>
            </CardContent>
          </Card>
        )}

        {!canRedeem() && (
          <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
            <CardContent className="pt-4">
              <p className="text-sm text-orange-700 dark:text-orange-400">
                {getRedemptionMessage()}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            variant="outline"
            onClick={handleGenerateCode}
            className="w-full"
          >
            Generate code instead
          </Button>
          
          {/* Test Redemption Button */}
          <Button
            variant="secondary"
            onClick={handleTestRedemption}
            disabled={hasRedeemed || isRedeeming || !canRedeem()}
            className="w-full"
          >
            {hasRedeemed ? "Redeemed (testing)" : "Redeem this offer (testing)"}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            For testing only – logs a redemption without scanning
          </p>
        </div>

        {/* Location Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm">
              <p className="font-semibold mb-1">{deal.business.name}</p>
              {deal.business.address && <p className="text-muted-foreground">{deal.business.address}</p>}
              {deal.business.city && deal.business.postcode && (
                <p className="text-muted-foreground">{deal.business.city}, {deal.business.postcode}</p>
              )}
            </div>

            {/* Map Placeholder */}
            <div className="h-48 bg-muted rounded-lg flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <MapPin className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Map preview coming soon</p>
              </div>
            </div>

            {/* Report Problem Link */}
            <div className="pt-2 border-t">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setReportDialogOpen(true)}
                className="w-full text-muted-foreground hover:text-destructive"
              >
                <Flag className="h-4 w-4 mr-2" />
                Report a problem with this deal
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Floating SCAN Button */}
      <div className="fixed bottom-20 left-0 right-0 px-4 pb-4">
        <div className="max-w-2xl mx-auto">
          <Button
            size="lg"
            onClick={() => setScanDialogOpen(true)}
            className="w-full h-14 rounded-full shadow-2xl text-lg font-semibold"
          >
            <QrCode className="h-5 w-5 mr-2" />
            SCAN
          </Button>
        </div>
      </div>

      {/* Scan Dialog */}
      <Dialog open={scanDialogOpen} onOpenChange={setScanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Scan QR Code</DialogTitle>
            <DialogDescription>
              QR code scanning coming soon. For now, show your student ID to redeem this deal.
            </DialogDescription>
          </DialogHeader>
          <div className="py-8 text-center">
            <QrCode className="h-24 w-24 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              This feature is being developed and will be available soon.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Generate Code Dialog */}
      <Dialog open={codeDialogOpen} onOpenChange={setCodeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your Code</DialogTitle>
            <DialogDescription>
              Show this code to staff or enter it on the merchant's website
            </DialogDescription>
          </DialogHeader>
          <div className="py-6 space-y-4">
            <div className="bg-muted rounded-lg p-6 text-center">
              <p className="text-3xl font-mono font-bold tracking-wider">{generatedCode}</p>
            </div>
            <Button
              variant="outline"
              onClick={handleCopyCode}
              className="w-full"
            >
              {codeCopied ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Code
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Note: This is a test code for development. Real codes will be implemented soon.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Dialog */}
      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report a Problem</DialogTitle>
            <DialogDescription>
              Help us maintain quality. Tell us what's wrong with this deal.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason</Label>
              <Select value={reportReason} onValueChange={setReportReason}>
                <SelectTrigger id="reason">
                  <SelectValue placeholder="Select a reason..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="merchant_refused">Merchant refused discount</SelectItem>
                  <SelectItem value="misleading_offer">Misleading offer</SelectItem>
                  <SelectItem value="rude_staff">Rude or unprofessional staff</SelectItem>
                  <SelectItem value="deal_unavailable">Deal not available</SelectItem>
                  <SelectItem value="expired">Deal is expired</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="details">Details (optional)</Label>
              <Textarea
                id="details"
                placeholder="Tell us more about the issue..."
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                rows={4}
              />
            </div>
            <Button
              onClick={handleSubmitReport}
              disabled={!reportReason || isSubmittingReport}
              className="w-full"
            >
              {isSubmittingReport ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reward Collection Confirmation Dialog */}
      <AlertDialog open={rewardDialogOpen} onOpenChange={setRewardDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Collect your reward at {deal?.business.name}?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                You have <strong>{loyaltyProgress} / {loyaltyStampsRequired}</strong> stamps.
              </p>
              {loyaltyRewardDescription && (
                <p className="flex items-center gap-2">
                  <Ticket className="h-4 w-4" />
                  <strong>Reward:</strong> {loyaltyRewardDescription}
                </p>
              )}
              <p className="text-sm">
                Once you collect this reward, your stamp count will be reduced by {loyaltyStampsRequired}. 
                Show this screen to staff to claim it.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={collectingReward}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCollectReward} disabled={collectingReward}>
              {collectingReward ? "Collecting..." : "Confirm and collect"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Savings Tracking Dialog */}
      <Dialog open={savingsDialogOpen} onOpenChange={setSavingsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Help track your savings</DialogTitle>
            <DialogDescription>
              Enter how much you paid to track your student savings with Youngberry.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="billAmount">How much did you pay in total? (£)</Label>
              <Input
                id="billAmount"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g., 12.50"
                value={savingsBillAmount}
                onChange={(e) => setSavingsBillAmount(e.target.value)}
              />
            </div>
            {deal && (
              <p className="text-sm text-muted-foreground">
                Deal: {deal.title}
                {deal.discount_percent && ` (${deal.discount_percent}% off)`}
                {deal.discount_type === "price" && deal.original_price && deal.discount_price && 
                  ` (£${deal.original_price} → £${deal.discount_price})`}
              </p>
            )}
          </div>
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button variant="outline" onClick={handleSkipSavings}>
              Skip for now
            </Button>
            <Button onClick={handleSaveSavings} disabled={isSavingSavings || !savingsBillAmount}>
              {isSavingSavings ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
}
