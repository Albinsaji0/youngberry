import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Package, BarChart3, QrCode, Settings, Zap, ImageIcon } from "lucide-react";
import Boosts from "./Boosts";

interface Business {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  postcode: string | null;
  postcode_prefix: string | null;
  boost_credits: number;
}

interface Deal {
  id: string;
  title: string;
  category: string;
  is_boosted: boolean;
  boost_expires_at: string | null;
  image_url: string | null;
  image_alt: string | null;
}

interface DealWithRedemptions extends Deal {
  redemption_count: number;
}

export default function BusinessDashboard() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [deals, setDeals] = useState<DealWithRedemptions[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    ensureBusinessAndLoadData();
  }, []);

  const ensureBusinessAndLoadData = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("Failed to load authenticated user for business dashboard:", userError);
        toast({
          variant: "destructive",
          title: "Authentication error",
          description: userError.message || "Please log in again to manage your business.",
        });
        return;
      }

      if (!user) {
        toast({
          variant: "destructive",
          title: "Not signed in",
          description: "Please log in again to access the business dashboard.",
        });
        navigate("/login");
        return;
      }

      // Check if business exists
      let { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("*")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      if (businessError) {
        console.error("Failed to load business profile:", businessError);
        toast({
          variant: "destructive",
          title: "Failed to load business profile",
          description: businessError.message || "Please try again.",
        });
        return;
      }

      // Auto-create business if it doesn't exist
      if (!businessData) {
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
          .select()
          .single();

        if (createError) {
          console.error("Failed to auto-create business profile:", createError);
          toast({
            variant: "destructive",
            title: "Failed to create business profile",
            description: createError.message || "Please try again.",
          });
          return;
        }
        businessData = newBusiness;
      }

      setBusiness(businessData);

      // Load deals with redemption counts
      const { data: dealsData, error: dealsError } = await supabase
        .from("deal")
        .select(`
        *,
        redemption(count)
      `)
        .eq("business_id", businessData.id);

      if (dealsError) {
        console.error("Failed to load deals for business dashboard:", dealsError);
        toast({
          variant: "destructive",
          title: "Failed to load deals",
          description: dealsError.message || "Please try again.",
        });
        setDeals([]);
        return;
      }

      if (dealsData) {
        const dealsWithCounts = dealsData.map((deal: any) => ({
          ...deal,
          redemption_count: deal.redemption?.[0]?.count || 0,
        }));
        setDeals(dealsWithCounts);
      }
    } catch (err: any) {
      console.error("Unexpected error loading business dashboard:", err);
      toast({
        variant: "destructive",
        title: "Unexpected error",
        description: "Something went wrong while loading your business dashboard. Please try again.",
      });
    }
  };

  const handleBoostDeal = async (dealId: string) => {
    if (!business) return;

    try {
      if (business.boost_credits <= 0) {
        toast({
          variant: "destructive",
          title: "No Boost credits",
          description: "You have no Boost credits. Go to the Boosts tab to buy more.",
        });
        return;
      }

      // Decrement credits
      const { error: updateBusinessError } = await supabase
        .from("business")
        .update({ boost_credits: business.boost_credits - 1 })
        .eq("id", business.id);

      if (updateBusinessError) throw updateBusinessError;

      // Update deal
      const boostExpiresAt = new Date();
      boostExpiresAt.setHours(boostExpiresAt.getHours() + 24);

      const { error: updateDealError } = await supabase
        .from("deal")
        .update({
          is_boosted: true,
          boost_expires_at: boostExpiresAt.toISOString(),
        })
        .eq("id", dealId);

      if (updateDealError) throw updateDealError;

      // Insert transaction
      const { error: insertTxError } = await supabase
        .from("boost_transaction")
        .insert({
          business_id: business.id,
          type: "spend",
          credits: -1,
          amount_paid: 0,
          currency: "GBP",
          related_deal_id: dealId,
        });

      if (insertTxError) throw insertTxError;

      toast({
        title: "Deal boosted",
        description: "Your deal has been boosted for 24 hours.",
      });

      await ensureBusinessAndLoadData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error boosting deal",
        description: error.message,
      });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({ title: "Logged out successfully" });
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Business Dashboard</h1>
            {business && <p className="text-muted-foreground">{business.name}</p>}
          </div>
          <Button onClick={handleLogout} variant="outline">
            Logout
          </Button>
        </div>

        <Tabs defaultValue="deals" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="deals" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Deals
            </TabsTrigger>
            <TabsTrigger value="boosts" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Boosts
            </TabsTrigger>
            <TabsTrigger value="insights" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Insights
            </TabsTrigger>
            <TabsTrigger value="qr" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              QR & Codes
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="deals" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Active Deals</CardTitle>
                <Button asChild>
                  <Link to="/business/deals/new">Create New Deal</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {deals.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No deals yet</p>
                ) : (
                  <div className="space-y-3">
                    {deals.map((deal) => {
                      const isBoosted = deal.is_boosted && deal.boost_expires_at && new Date(deal.boost_expires_at) > new Date();
                      return (
                        <Card key={deal.id}>
                          <CardContent className="p-4">
                            <div className="flex gap-3">
                              {deal.image_url ? (
                                <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                                  <img
                                    src={deal.image_url}
                                    alt={deal.image_alt || deal.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="w-16 h-16 rounded-lg flex-shrink-0 bg-muted flex items-center justify-center">
                                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold truncate">{deal.title}</h3>
                                    <p className="text-sm text-muted-foreground">{deal.category}</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {deal.redemption_count} redemption{deal.redemption_count !== 1 ? 's' : ''}
                                    </p>
                                  </div>
                                  {isBoosted && <Badge variant="secondary">Boosted</Badge>}
                                </div>
                                <Button
                                  size="sm"
                                  onClick={() => handleBoostDeal(deal.id)}
                                  disabled={isBoosted}
                                >
                                  <Zap className="h-4 w-4 mr-1" />
                                  {isBoosted ? "Already Boosted" : "Boost for 24h"}
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Past Deals</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8">
                  No past deals
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="boosts">
            <Boosts />
          </TabsContent>

          <TabsContent value="insights" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Total Deals</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{deals.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Total Redemptions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {deals.reduce((sum, deal) => sum + deal.redemption_count, 0)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">Last 30 Days</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-muted-foreground">-</div>
                  <p className="text-xs text-muted-foreground">Coming soon</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="qr" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>QR Codes & In-Store Redemption</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  This is where you'll manage QR codes and in-store redemption tools.
                </p>
                <div className="bg-muted p-8 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <QrCode className="h-24 w-24 mx-auto text-muted-foreground mb-4" />
                    <p className="text-sm text-muted-foreground">QR Code Placeholder</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Web Discount Codes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Generate codes that students can use on your website. Coming soon.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            {business && (
              <Card>
                <CardHeader>
                  <CardTitle>Business Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Business Name</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border rounded-md"
                      defaultValue={business.name}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Address</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border rounded-md"
                      defaultValue={business.address || ""}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">City</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border rounded-md"
                        defaultValue={business.city || ""}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Postcode</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border rounded-md"
                        defaultValue={business.postcode || ""}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Area Code (e.g. CB1, LU1)</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border rounded-md"
                      defaultValue={business.postcode_prefix || ""}
                      placeholder="CB1"
                    />
                  </div>
                  <Button>Save Changes</Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
