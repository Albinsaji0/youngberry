import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Clock, X, Eye, Sparkles, UtensilsCrossed, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import { MenuSectionChips } from "@/components/student/ShopModal/MenuSectionChips";
import { MenuItemCard } from "@/components/student/ShopModal/MenuItemCard";

interface Business {
  id: string;
  name: string;
  logo_url: string | null;
  banner_url: string | null;
  category: string | null;
  address: string | null;
  city: string | null;
  supports_orders: boolean;
}

interface Deal {
  id: string;
  title: string;
  description: string | null;
  discount_type: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  original_price: number | null;
  discount_price: number | null;
  deal_image_url: string | null;
  start_date: string | null;
  end_date: string | null;
  days_of_week: number[] | null;
  start_time: string | null;
  end_time: string | null;
  fulfilment_type: string | null;
  delivery_url: string | null;
  exclusions_text: string | null;
  status: string;
  state: string | null;
}

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  section_name: string;
  tags: string[] | null;
  is_available: boolean;
  position: number | null;
}

interface StudentPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  business: Business;
  dealId?: string;
}

export function StudentPreviewModal({ open, onOpenChange, business, dealId }: StudentPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<"deal" | "menu">("deal");
  const [deal, setDeal] = useState<Deal | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loadingDeal, setLoadingDeal] = useState(false);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  // Food-only gating
  const isFoodMerchant = business.supports_orders || 
    ['food', 'drink', 'coffee', 'restaurant', 'cafe', 'bar'].includes(business.category?.toLowerCase() || '');

  useEffect(() => {
    if (open && dealId) {
      loadDeal();
    }
    if (open && isFoodMerchant) {
      loadMenu();
    }
  }, [open, dealId, business.id]);

  const loadDeal = async () => {
    if (!dealId) return;
    setLoadingDeal(true);
    try {
      const { data, error } = await supabase
        .from("deal")
        .select("*")
        .eq("id", dealId)
        .single();

      if (error) throw error;
      setDeal(data);
    } catch (err) {
      console.error("Error loading deal:", err);
    } finally {
      setLoadingDeal(false);
    }
  };

  const loadMenu = async () => {
    setLoadingMenu(true);
    try {
      const { data, error } = await supabase
        .from("menu_item")
        .select("id, name, description, price, section_name, tags, is_available, position")
        .eq("business_id", business.id)
        .order("section_name", { ascending: true })
        .order("position", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });

      if (error) throw error;
      setMenuItems(data || []);
      
      if (data && data.length > 0) {
        setActiveSection(data[0].section_name);
      }
    } catch (err) {
      console.error("Error loading menu:", err);
    } finally {
      setLoadingMenu(false);
    }
  };

  // Group menu items by section
  const sections = menuItems.reduce((acc, item) => {
    const existing = acc.find(s => s.title === item.section_name);
    if (existing) {
      existing.items.push(item);
    } else {
      acc.push({ title: item.section_name, items: [item] });
    }
    return acc;
  }, [] as { title: string; items: MenuItem[] }[]);

  const formatDiscount = () => {
    if (!deal) return null;
    if (deal.discount_type === "percent" && deal.discount_percent) {
      return `${deal.discount_percent}% OFF`;
    }
    if (deal.discount_type === "amount" && deal.discount_amount) {
      return `£${deal.discount_amount.toFixed(2)} OFF`;
    }
    if (deal.discount_type === "fixed" && deal.discount_price && deal.original_price) {
      return `£${deal.discount_price.toFixed(2)}`;
    }
    return null;
  };

  const formatDays = (days: number[] | null) => {
    if (!days || days.length === 0) return "Every day";
    if (days.length === 7) return "Every day";
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return days.map(d => dayNames[d]).join(", ");
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90vh]">
        {/* Preview Banner */}
        <div className="bg-amber-100 dark:bg-amber-900/30 px-4 py-2 flex items-center justify-center gap-2 text-amber-800 dark:text-amber-200 text-sm">
          <Eye className="h-4 w-4" />
          <span className="font-medium">Preview Mode</span>
          <span className="text-amber-600 dark:text-amber-400">— This is what students see</span>
        </div>

        {/* Hero Section */}
        <div className="relative">
          {/* Background */}
          <div className="h-32 bg-gradient-to-b from-muted to-background">
            {business.banner_url && (
              <img 
                src={business.banner_url} 
                alt="" 
                className="w-full h-full object-cover opacity-60"
              />
            )}
          </div>
          
          {/* Business Info Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background to-transparent">
            <div className="flex items-end gap-3">
              <Avatar className="h-16 w-16 border-2 border-background shadow-lg">
                <AvatarImage src={business.logo_url || ""} />
                <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                  {business.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="text-xl font-bold">{business.name}</h2>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {business.category && (
                    <Badge variant="secondary" className="text-xs">
                      {business.category}
                    </Badge>
                  )}
                  {business.city && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {business.city}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "deal" | "menu")} className="flex-1 flex flex-col">
          <TabsList className="w-full justify-start px-4 h-12 bg-transparent border-b rounded-none">
            <TabsTrigger 
              value="deal" 
              className="flex-1 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none"
            >
              <Tag className="h-4 w-4 mr-2" />
              Deal
            </TabsTrigger>
            {isFoodMerchant && (
              <TabsTrigger 
                value="menu" 
                className="flex-1 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none"
              >
                <UtensilsCrossed className="h-4 w-4 mr-2" />
                Menu
              </TabsTrigger>
            )}
          </TabsList>

          {/* Deal Tab Content */}
          <TabsContent value="deal" className="flex-1 overflow-y-auto mt-0 p-4">
            {loadingDeal ? (
              <div className="space-y-4">
                <Skeleton className="h-48 w-full rounded-lg" />
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : deal ? (
              <div className="space-y-4">
                {/* Deal Image */}
                {deal.deal_image_url && (
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                    <img 
                      src={deal.deal_image_url} 
                      alt={deal.title}
                      className="w-full h-full object-cover"
                    />
                    {formatDiscount() && (
                      <Badge className="absolute top-2 left-2 bg-primary text-primary-foreground">
                        {formatDiscount()}
                      </Badge>
                    )}
                  </div>
                )}

                {/* Deal Title & Description */}
                <div>
                  <h3 className="text-xl font-bold">{deal.title}</h3>
                  {deal.description && (
                    <p className="text-muted-foreground mt-2">{deal.description}</p>
                  )}
                </div>

                {/* Validity */}
                <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{formatDays(deal.days_of_week)}</span>
                    {deal.start_time && deal.end_time && (
                      <span className="text-muted-foreground">
                        • {deal.start_time} - {deal.end_time}
                      </span>
                    )}
                  </div>
                  {deal.exclusions_text && (
                    <p className="text-xs text-muted-foreground">
                      {deal.exclusions_text}
                    </p>
                  )}
                </div>

                {/* Fulfilment Type */}
                {deal.fulfilment_type && (
                  <Badge variant="outline" className="capitalize">
                    {deal.fulfilment_type === "pickup" ? "Collect in store" : deal.fulfilment_type}
                  </Badge>
                )}

                {/* CTA - Disabled in preview */}
                <Button className="w-full" size="lg" disabled>
                  <Sparkles className="h-4 w-4 mr-2" />
                  REDEEM (Preview Only)
                </Button>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Tag className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No active deal selected</p>
                <p className="text-sm mt-1">Select a deal to preview</p>
              </div>
            )}
          </TabsContent>

          {/* Menu Tab Content */}
          {isFoodMerchant && (
            <TabsContent value="menu" className="flex-1 flex flex-col mt-0 overflow-hidden">
              {loadingMenu ? (
                <div className="p-4 space-y-4">
                  <div className="flex gap-2">
                    {[1, 2, 3].map(i => (
                      <Skeleton key={i} className="h-8 w-20 rounded-full" />
                    ))}
                  </div>
                  {[1, 2, 3].map(i => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  ))}
                </div>
              ) : sections.length > 0 ? (
                <>
                  <MenuSectionChips
                    sections={sections.map(s => s.title)}
                    activeSection={activeSection}
                    onSectionTap={(section) => setActiveSection(section)}
                  />
                  <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    {sections.map((section) => (
                      <div key={section.title} id={`section-${section.title}`}>
                        <h3 className="font-semibold text-lg mb-3 pb-2 border-b">
                          {section.title}
                        </h3>
                        <div className="space-y-3">
                          {section.items.map((item) => (
                            <MenuItemCard key={item.id} item={item} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-6">
                  <div className="text-center text-muted-foreground">
                    <UtensilsCrossed className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="font-medium">No menu items yet</p>
                    <p className="text-sm mt-1">Add items to your menu</p>
                  </div>
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </DrawerContent>
    </Drawer>
  );
}
