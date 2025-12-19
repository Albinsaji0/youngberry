import { useEffect, useState, useMemo } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Package, BarChart3, QrCode, Settings, Zap, Loader2, LogOut, Calculator, HelpCircle, Receipt, UtensilsCrossed, Ticket, Menu, User } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface Business {
  id: string;
  name: string;
  logo_url: string | null;
  boost_credits: number;
  category: string | null;
  supports_orders: boolean;
}

export function BusinessLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    loadBusiness();
  }, []);

  const loadBusiness = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate("/login");
        return;
      }

      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id, name, logo_url, boost_credits, category, supports_orders")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;

      if (!businessData) {
        // Auto-create business if it doesn't exist
        const { data: newBusiness, error: createError } = await supabase
          .from("business")
          .insert({
            owner_user_id: user.id,
            name: "My Business",
            address: "",
            city: "",
            postcode: "",
            postcode_prefix: "",
          })
          .select("id, name, logo_url, boost_credits, category, supports_orders")
          .single();

        if (createError) throw createError;
        setBusiness(newBusiness);
      } else {
        setBusiness(businessData);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading business",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({ title: "Logged out successfully" });
    navigate("/login");
  };

  // Food-only categories that show Menu tab
  const isFoodMerchant = business?.supports_orders === true || 
    ['food', 'drink', 'coffee', 'restaurant', 'cafe', 'bar'].includes(business?.category?.toLowerCase() || '');

  // Bottom tab items (main 4 sections) - Menu only for food merchants
  const bottomTabItems = useMemo(() => {
    const items = [
      { label: "Deals", path: "/business/dashboard", icon: Package },
    ];
    
    if (isFoodMerchant) {
      items.push({ label: "Menu", path: "/business/menu", icon: UtensilsCrossed });
    }
    
    items.push(
      { label: "Redemptions", path: "/business/redemptions", icon: Receipt },
      { label: "QR & Codes", path: "/business/qr", icon: QrCode },
    );
    
    return items;
  }, [isFoodMerchant]);

  // All navigation items (for hamburger menu - excluding bottom tab items)
  const navItems = useMemo(() => {
    return [
      { label: "Loyalty", path: "/business/loyalty", icon: Ticket },
      { label: "Boosts", path: "/business/boosts", icon: Zap },
      { label: "Insights", path: "/business/insights", icon: BarChart3 },
      { label: "Tools", path: "/business/tools", icon: Calculator },
      { label: "Support", path: "/business/support", icon: HelpCircle },
      { label: "Settings", path: "/business/settings", icon: Settings }
    ];
  }, []);

  // Desktop navigation items (all sections combined)
  const desktopNavItems = useMemo(() => {
    return [
      ...bottomTabItems,
      ...navItems
    ];
  }, [bottomTabItems, navItems]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">No business profile found.</p>
          <Button onClick={() => navigate("/login")}>Back to Login</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Header - Hidden on mobile */}
      <header className="hidden md:block border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-10 w-10">
                <AvatarImage src={business.logo_url || ""} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {business.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-xl font-bold">{business.name}</h1>
                <p className="text-sm text-muted-foreground">Business Dashboard</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Header - Visible only on mobile */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 border-b bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMobileMenuOpen(true)}
            className="h-10 w-10 p-0"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold">Youngberry</h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/business/settings")}
            className="h-10 w-10 p-0"
          >
            <User className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-[80%] max-w-sm">
          <SheetHeader className="border-b pb-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarImage src={business.logo_url || ""} />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {business.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <SheetTitle>{business.name}</SheetTitle>
                <p className="text-sm text-muted-foreground">Business Dashboard</p>
              </div>
            </div>
          </SheetHeader>
          
          <div className="flex flex-col py-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <SheetClose key={item.path} asChild>
                  <Link
                    to={item.path}
                    className={cn(
                      "flex items-center gap-3 px-6 py-4 text-base font-medium transition-colors",
                      isActive
                        ? "bg-primary/10 text-primary border-r-4 border-primary"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                </SheetClose>
              );
            })}
            
            <SheetClose asChild>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-6 py-4 text-base font-medium text-foreground hover:bg-muted transition-colors mt-4 border-t pt-8"
              >
                <LogOut className="h-5 w-5" />
                Logout
              </button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>

      {/* Desktop Navigation Tabs - Hidden on mobile */}
      <nav className="hidden md:block border-b bg-card">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto">
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                    isActive
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Content Area */}
      <main className="w-full px-3 sm:px-4 py-6 md:py-6 pt-20 md:pt-0 pb-24 md:pb-6 mx-auto max-w-7xl">
        <Outlet context={{ business }} />
      </main>

      {/* Mobile Bottom Navigation - Instagram style */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t z-40">
        <div className="flex items-center justify-around px-2 py-3">
          {bottomTabItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center gap-1 px-3 py-1 rounded-lg transition-colors min-w-[70px]",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className={cn("h-6 w-6", isActive && "fill-primary")} />
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
