import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ProfileCompleteness } from "@/components/business/ProfileCompleteness";
import { DashboardTips } from "@/components/business/DashboardTips";
import { MonthlySummaryCard } from "@/components/business/MonthlySummaryCard";
import { Target, TrendingUp, Zap, Edit, Pause, Play, Trash2, Eye, Percent } from "lucide-react";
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

interface Business {
  id: string;
  name: string;
  boost_credits: number;
  logo_url: string | null;
  banner_url: string | null;
  address: string | null;
  city: string | null;
  postcode: string | null;
  postcode_area: string | null;
  category: string | null;
  tags: string[] | null;
  opening_hours: any;
  phone_number: string | null;
  latitude: number | null;
  longitude: number | null;
  is_verified: boolean;
}

interface Deal {
  id: string;
  title: string;
  category: string;
  is_boosted: boolean;
  boost_expires_at: string | null;
  status: string;
  view_count: number;
  redemption_count: number;
  boost_redemptions?: number;
}

interface DealWithRedemptions extends Deal {}

// Helper to calculate conversion rate
const getConversionRate = (views: number, redemptions: number): string | null => {
  if (views === 0) return null;
  const rate = (redemptions / views) * 100;
  return rate.toFixed(1);
};

export default function BusinessDashboard() {
  const { business } = useOutletContext<{ business: Business }>();
  const [deals, setDeals] = useState<DealWithRedemptions[]>([]);
  const [filteredDeals, setFilteredDeals] = useState<DealWithRedemptions[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dealToDelete, setDealToDelete] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (business) {
      loadDeals();
    }
  }, [business]);

  useEffect(() => {
    let filtered = deals;

    if (statusFilter !== "all") {
      filtered = filtered.filter((d) => d.status === statusFilter);
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((d) => d.category === categoryFilter);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((d) => d.title.toLowerCase().includes(query));
    }

    setFilteredDeals(filtered);
  }, [deals, statusFilter, categoryFilter, searchQuery]);

  const loadDeals = async () => {
    try {
      const { data: dealsData, error: dealsError } = await supabase
        .from("deal")
        .select(`
        *,
        redemption(count)
      `)
        .eq("business_id", business.id)
        .order("created_at", { ascending: false });

      if (dealsError) throw dealsError;

      if (dealsData) {
        const dealsWithCounts = dealsData.map((deal: any) => ({
          ...deal,
          redemption_count: deal.redemption?.[0]?.count || 0,
        }));

        // Auto-expire boosts that have passed their expiry time
        const now = new Date();
        const expiredBoosts = dealsWithCounts.filter(
          deal => deal.is_boosted && deal.boost_expires_at && new Date(deal.boost_expires_at) <= now
        );

        if (expiredBoosts.length > 0) {
          // Update expired boosts in batch
          for (const deal of expiredBoosts) {
            await supabase
              .from("deal")
              .update({ is_boosted: false })
              .eq("id", deal.id);
          }
        }

        // Fetch boost period redemptions for deals that have been boosted
        const boostedDeals = dealsWithCounts.filter(d => d.boost_expires_at);
        if (boostedDeals.length > 0) {
          for (const deal of boostedDeals) {
            if (deal.boost_expires_at) {
              const boostEnd = new Date(deal.boost_expires_at);
              const boostStart = new Date(boostEnd.getTime() - 24 * 60 * 60 * 1000); // 24 hours before
              
              const { count } = await supabase
                .from("redemption")
                .select("*", { count: "exact", head: true })
                .eq("deal_id", deal.id)
                .gte("redeemed_at", boostStart.toISOString())
                .lte("redeemed_at", boostEnd.toISOString());
              
              deal.boost_redemptions = count || 0;
            }
          }
        }

        setDeals(dealsWithCounts);
        setFilteredDeals(dealsWithCounts);
      }
    } catch (error: any) {
      console.error("Error loading deals:", error);
      toast({
        variant: "destructive",
        title: "Error loading deals",
        description: error.message || "Please try again"
      });
    }
  };

  const handleTogglePause = async (dealId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "paused" : "active";
    
    // ONE ACTIVE DEAL RULE: If trying to activate a paused/expired deal, check for existing active deals
    if (newStatus === "active") {
      const { data: existingActiveDeals, error: checkError } = await supabase
        .from("deal")
        .select("id, title")
        .eq("business_id", business.id)
        .eq("status", "active")
        .neq("id", dealId) // Exclude the current deal
        .limit(1);

      if (checkError) {
        toast({
          variant: "destructive",
          title: "Error checking deals",
          description: checkError.message,
        });
        return;
      }

      if (existingActiveDeals && existingActiveDeals.length > 0) {
        toast({
          variant: "destructive",
          title: "Cannot activate deal",
          description: "You already have a live deal. Please pause your current deal first.",
        });
        return;
      }
    }

    try {
      const { error } = await supabase
        .from("deal")
        .update({ status: newStatus })
        .eq("id", dealId);

      if (error) throw error;

      toast({
        title: newStatus === "active" ? "Deal resumed" : "Deal paused",
      });

      await loadDeals();
    } catch (error: any) {
      console.error("Error updating deal:", error);
      toast({
        variant: "destructive",
        title: "Error updating deal",
        description: error.message || "Please try again"
      });
    }
  };

  const handleDeleteDeal = async () => {
    if (!dealToDelete) return;

    try {
      // Hard delete: permanently remove the deal from the database
      const { error } = await supabase
        .from("deal")
        .delete()
        .eq("id", dealToDelete)
        .eq("business_id", business.id);

      if (error) throw error;

      toast({
        title: "Deal deleted successfully",
      });

      setDealToDelete(null);
      await loadDeals();
    } catch (error: any) {
      console.error("Error deleting deal:", error);
      toast({
        variant: "destructive",
        title: "Failed to delete deal",
        description: error.message || "Please try again"
      });
    }
  };

  const handleBoostDeal = async (dealId: string) => {
    if (!business) return;

    try {
      // Find the deal
      const deal = deals.find((d) => d.id === dealId);
      if (!deal) return;

      // Check if already boosted and not expired
      if (
        deal.is_boosted &&
        deal.boost_expires_at &&
        new Date(deal.boost_expires_at) > new Date()
      ) {
        const expiresAt = new Date(deal.boost_expires_at);
        const diffMs = expiresAt.getTime() - Date.now();
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        toast({
          title: "Deal is already boosted",
          description: `This deal is already boosted until ${hours}h ${minutes}m from now.`,
          variant: "default"
        });
        return;
      }

      // Check credits
      if (business.boost_credits <= 0) {
        toast({
          variant: "destructive",
          title: "No Boost credits available",
          description: "Buy Boost credits in the Boosts tab first.",
        });
        return;
      }

      // Un-boost any other deals from this business first
      await supabase
        .from("deal")
        .update({ is_boosted: false, boost_expires_at: null })
        .eq("business_id", business.id)
        .eq("is_boosted", true)
        .neq("id", dealId);

      // Activate boost: set expires_at to 24 hours from now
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

      // Decrement credits
      const { error: updateBusinessError } = await supabase
        .from("business")
        .update({ boost_credits: business.boost_credits - 1 })
        .eq("id", business.id);

      if (updateBusinessError) throw updateBusinessError;

      // Insert transaction
      const { error: insertTxError } = await supabase
        .from("boost_transaction")
        .insert({
          business_id: business.id,
          type: "spend",
          credits: -1,
          related_deal_id: dealId,
        });

      if (insertTxError) throw insertTxError;

      toast({
        title: "Boost activated for 24 hours",
        description: "Your deal is now featured to students.",
      });

      await loadDeals();
    } catch (error: any) {
      console.error("Error boosting deal:", error);
      toast({
        variant: "destructive",
        title: "Error boosting deal",
        description: error.message,
      });
    }
  };

  // Helper to get boost status display
  const getBoostStatus = (deal: Deal) => {
    if (!deal.boost_expires_at) return null;

    const now = new Date();
    const expiresAt = new Date(deal.boost_expires_at);

    if (expiresAt <= now) {
      return { text: "Boost expired", variant: "secondary" as const };
    }

    const diffMs = expiresAt.getTime() - now.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    // Format expiry date for testing
    const expiryDateStr = expiresAt.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    return {
      text: `Boosted • ${hours}h ${minutes}m left`,
      fullText: `Boost ends at ${expiryDateStr} (in ${hours}h ${minutes}m)`,
      variant: "default" as const,
    };
  };

  // Calculate active boosts count
  const activeBoostsCount = deals.filter(
    (d) =>
      d.is_boosted &&
      d.boost_expires_at &&
      new Date(d.boost_expires_at) > new Date()
  ).length;

  // Separate active and past deals
  const activeDeal = deals.find(deal => deal.status === "active");
  const pastDeals = deals.filter(deal => deal.status !== "active");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Manage your student deals</p>
      </div>

      {/* This Month with Youngberry - ROI Summary */}
      <MonthlySummaryCard businessId={business.id} />

      {/* Profile Completeness */}
      <ProfileCompleteness business={business} />

      {/* Tips */}
      <DashboardTips business={business} deals={deals} />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Deals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{deals.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {activeDeal ? "1 live" : "0 live"} • {pastDeals.length} past
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Redemptions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {deals.reduce((sum, d) => sum + d.redemption_count, 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Boost Credits</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{business?.boost_credits || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active boosts: {activeBoostsCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Live Boost Status Card */}
      {activeDeal && activeDeal.is_boosted && activeDeal.boost_expires_at && new Date(activeDeal.boost_expires_at) > new Date() && (
        <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-background">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Live Boost
            </CardTitle>
            <CardDescription>Your deal is currently featured to students</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="font-medium">{activeDeal.title}</p>
              <p className="text-sm text-muted-foreground">
                {getBoostStatus(activeDeal)?.fullText || getBoostStatus(activeDeal)?.text}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Live Deal Section */}
      <Card>
        <CardHeader>
          <CardTitle>Current Live Deal</CardTitle>
          <CardDescription>Your active deal visible to students</CardDescription>
        </CardHeader>
        <CardContent>
          {!activeDeal ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                You don't have a live deal yet. Create one to start attracting students.
              </p>
              <Button onClick={() => navigate("/business/deals/new")}>
                Create Deal
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div 
                className="cursor-pointer hover:bg-muted/50 rounded-lg p-3 -m-2 transition-colors"
                onClick={() => navigate(`/business/deals/${activeDeal.id}`)}
              >
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <h3 className="text-lg font-semibold">{activeDeal.title}</h3>
                  <Badge variant="default">Live</Badge>
                  {getBoostStatus(activeDeal) && (
                    <Badge variant={getBoostStatus(activeDeal)!.variant} className="flex items-center gap-1">
                      <Zap className="h-3 w-3" />
                      {getBoostStatus(activeDeal)!.text}
                    </Badge>
                  )}
                  {activeDeal.boost_redemptions !== undefined && activeDeal.boost_redemptions > 0 && (
                    <Badge variant="outline" className="bg-primary/10">
                      {activeDeal.boost_redemptions} during boost
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Category: {activeDeal.category}
                </p>
                
                {/* Metrics Strip */}
                <div className="grid grid-cols-3 gap-4 p-3 bg-muted/30 rounded-lg">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                      <Eye className="h-3.5 w-3.5" />
                      <span className="text-xs">Views</span>
                    </div>
                    <p className="text-xl font-bold">{activeDeal.view_count}</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span className="text-xs">Redemptions</span>
                    </div>
                    <p className="text-xl font-bold">{activeDeal.redemption_count}</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                      <Percent className="h-3.5 w-3.5" />
                      <span className="text-xs">Conversion</span>
                    </div>
                    <p className="text-xl font-bold">
                      {getConversionRate(activeDeal.view_count, activeDeal.redemption_count) 
                        ? `${getConversionRate(activeDeal.view_count, activeDeal.redemption_count)}%` 
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/business/deals/${activeDeal.id}`)}
                >
                  <TrendingUp className="h-4 w-4 mr-1" />
                  View History
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/business/deals/${activeDeal.id}/edit`)}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleTogglePause(activeDeal.id, activeDeal.status)}
                >
                  <Pause className="h-4 w-4 mr-1" />
                  Pause Deal
                </Button>
                {(!activeDeal.is_boosted || (activeDeal.boost_expires_at && new Date(activeDeal.boost_expires_at) <= new Date())) && (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleBoostDeal(activeDeal.id)}
                    disabled={!business || business.boost_credits <= 0}
                  >
                    <Zap className="h-4 w-4 mr-1" />
                    Boost for 24h
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Past Deals Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="space-y-1">
            <CardTitle>Past Deals</CardTitle>
            <CardDescription>Paused, expired, or ended deals</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {pastDeals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No past deals yet.
            </div>
          ) : (
            <>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Input
                    placeholder="Search deals..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-full md:w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {Array.from(new Set(pastDeals.map((d) => d.category))).map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Deals Table */}
              <div className="border rounded-lg">
                {filteredDeals.filter(d => d.status !== "active").length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    No past deals match your filters.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Deal</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-center">Views</TableHead>
                        <TableHead className="text-center">Redemptions</TableHead>
                        <TableHead className="text-center">Conversion</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredDeals.filter(d => d.status !== "active").map((deal) => (
                    <TableRow 
                      key={deal.id} 
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/business/deals/${deal.id}`)}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium">{deal.title}</div>
                          <div className="text-xs text-muted-foreground">{deal.category}</div>
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {(() => {
                              const status = getBoostStatus(deal);
                              if (status) {
                                return (
                                  <Badge variant={status.variant} className="text-xs">
                                    <Zap className="h-3 w-3 mr-1" />
                                    {status.text}
                                  </Badge>
                                );
                              }
                              return null;
                            })()}
                            {deal.boost_redemptions !== undefined && deal.boost_redemptions > 0 && (
                              <Badge variant="outline" className="text-xs bg-primary/10">
                                {deal.boost_redemptions} during boost
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            deal.status === "active"
                              ? "default"
                              : deal.status === "paused"
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {deal.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center font-medium">{deal.view_count}</TableCell>
                      <TableCell className="text-center font-medium">{deal.redemption_count}</TableCell>
                      <TableCell className="text-center font-medium">
                        {getConversionRate(deal.view_count, deal.redemption_count) 
                          ? `${getConversionRate(deal.view_count, deal.redemption_count)}%` 
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/business/deals/${deal.id}/edit`)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleTogglePause(deal.id, deal.status)}
                          >
                            {deal.status === "active" ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleBoostDeal(deal.id)}
                            disabled={
                              !business ||
                              business.boost_credits <= 0 ||
                              (deal.is_boosted &&
                                deal.boost_expires_at &&
                                new Date(deal.boost_expires_at) > new Date())
                            }
                            title="Boost for 24 hours"
                          >
                            <Zap className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDealToDelete(deal.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!dealToDelete} onOpenChange={(open) => !open && setDealToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this deal permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the deal from Youngberry completely. Students and you will no longer see it. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteDeal}>Delete permanently</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
