import { useEffect, useState, useMemo } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Package, BarChart3, QrCode, Settings, Zap, Loader2, LogOut, UtensilsCrossed, ShoppingBag, Scissors, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

interface Business {
  id: string;
  name: string;
  logo_url: string | null;
  boost_credits: number;
  category?: string | null;
  supports_orders: boolean;
  supports_bookings: boolean;
}

export function BusinessLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);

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
        .select("id, name, logo_url, boost_credits, category, supports_orders, supports_bookings")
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
            supports_orders: false,
            supports_bookings: false,
          })
          .select("id, name, logo_url, boost_credits, category, supports_orders, supports_bookings")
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

  // Dynamically build navigation items based on business features
  const navItems = useMemo(() => {
    const items = [
      { label: "Deals", path: "/business/dashboard", icon: Package },
    ];

    if (business?.supports_orders) {
      items.push(
        { label: "Menu", path: "/business/menu", icon: UtensilsCrossed },
        { label: "Orders", path: "/business/orders", icon: ShoppingBag }
      );
    }

    if (business?.supports_bookings) {
      items.push(
        { label: "Services", path: "/business/services", icon: Scissors },
        { label: "Bookings", path: "/business/bookings", icon: Calendar }
      );
    }

    items.push(
      { label: "Boosts", path: "/business/boosts", icon: Zap },
      { label: "Insights", path: "/business/insights", icon: BarChart3 },
      { label: "QR & Codes", path: "/business/qr", icon: QrCode },
      { label: "Settings", path: "/business/settings", icon: Settings }
    );

    return items;
  }, [business?.supports_orders, business?.supports_bookings]);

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
      {/* Header */}
      <header className="border-b bg-card">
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

      {/* Navigation Tabs */}
      <nav className="border-b bg-card">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto">
            {navItems.map((item) => {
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
      <main className="container mx-auto px-4 py-6">
        <Outlet context={{ business }} />
      </main>
    </div>
  );
}
