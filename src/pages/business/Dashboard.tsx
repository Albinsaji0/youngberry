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
import { Target, TrendingUp, Zap, Edit, Pause, Play, Trash2 } from "lucide-react";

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
}

interface DealWithRedemptions extends Deal {}

export default function BusinessDashboard() {
  const { business } = useOutletContext<{ business: Business }>();
  const [deals, setDeals] = useState<DealWithRedemptions[]>([]);
  const [filteredDeals, setFilteredDeals] = useState<DealWithRedemptions[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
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
        .eq("business_id", business.id);

      if (dealsError) throw dealsError;

      if (dealsData) {
        const dealsWithCounts = dealsData.map((deal: any) => ({
          ...deal,
          redemption_count: deal.redemption?.[0]?.count || 0,
        }));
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
    try {
      const newStatus = currentStatus === "active" ? "paused" : "active";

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

  const handleDeleteDeal = async (dealId: string) => {
    if (!confirm("Are you sure you want to delete this deal?")) return;

    try {
      const { error } = await supabase.from("deal").delete().eq("id", dealId);

      if (error) throw error;

      toast({
        title: "Deal deleted",
      });

      await loadDeals();
    } catch (error: any) {
      console.error("Error deleting deal:", error);
      toast({
        variant: "destructive",
        title: "Error deleting deal",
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
        toast({
          title: "Already boosted",
          description: `This deal is already boosted until ${expiresAt.toLocaleString()}.`,
        });
        return;
      }

      // Check credits
      if (business.boost_credits <= 0) {
        toast({
          variant: "destructive",
          title: "No Boost credits",
          description: "You have no Boost credits. Buy more in the Boosts tab.",
        });
        return;
      }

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
          amount_paid: 0,
          currency: "GBP",
          related_deal_id: dealId,
        });

      if (insertTxError) throw insertTxError;

      toast({
        title: "Boost activated for 24 hours",
      });

      await loadDeals();
    } catch (error: any) {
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
      return { text: "Boost expired", variant: "outline" as const };
    }

    const diffMs = expiresAt.getTime() - now.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    return {
      text: `Boosted • ends in ${hours}h ${minutes}m`,
      variant: "secondary" as const,
    };
  };

  // Calculate active boosts count
  const activeBoostsCount = deals.filter(
    (d) =>
      d.is_boosted &&
      d.boost_expires_at &&
      new Date(d.boost_expires_at) > new Date()
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Manage your student deals</p>
      </div>

      {/* Profile Completeness */}
      <ProfileCompleteness business={business} />

      {/* Tips */}
      <DashboardTips business={business} deals={deals} />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Deals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {deals.filter((d) => d.status === "active").length}
            </div>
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

      {/* Filters & Deals Table */}
      <Card>
        <CardHeader>
          <CardTitle>Your Deals</CardTitle>
          <CardDescription>Manage and monitor your deals</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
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
                <SelectItem value="active">Active</SelectItem>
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
                {Array.from(new Set(deals.map((d) => d.category))).map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button onClick={() => navigate("/business/deals/new")}>
              Create Deal
            </Button>
          </div>

          {/* Deals Table */}
          <div className="border rounded-lg">
            {filteredDeals.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No deals match your filters.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Deal</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Views</TableHead>
                    <TableHead>Redemptions</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDeals.map((deal) => (
                    <TableRow key={deal.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{deal.title}</div>
                          {(() => {
                            const status = getBoostStatus(deal);
                            if (status) {
                              return (
                                <Badge variant={status.variant} className="mt-1">
                                  <Zap className="h-3 w-3 mr-1" />
                                  {status.text}
                                </Badge>
                              );
                            }
                            return null;
                          })()}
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
                      <TableCell>{deal.category}</TableCell>
                      <TableCell>{deal.view_count}</TableCell>
                      <TableCell>{deal.redemption_count}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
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
                            onClick={() => handleDeleteDeal(deal.id)}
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
        </CardContent>
      </Card>
    </div>
  );
}
