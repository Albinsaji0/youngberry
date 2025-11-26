import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Pause, Play, Star, StarOff, Eye, ShoppingCart, ChevronLeft, ChevronRight } from "lucide-react";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type DealWithBusiness = {
  id: string;
  title: string;
  category: string;
  state: string;
  is_boosted: boolean;
  is_featured: boolean;
  view_count: number;
  redemption_count: number;
  business: {
    name: string;
    postcode_area: string;
  };
};

export default function AdminAllDeals() {
  const [deals, setDeals] = useState<DealWithBusiness[]>([]);
  const [filteredDeals, setFilteredDeals] = useState<DealWithBusiness[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [boostedFilter, setBoostedFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDeal, setSelectedDeal] = useState<DealWithBusiness | null>(null);
  const [showPauseDialog, setShowPauseDialog] = useState(false);
  const [showFeatureDialog, setShowFeatureDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [perPage] = useState(25);
  const { toast } = useToast();

  useEffect(() => {
    loadDeals();
  }, []);

  useEffect(() => {
    filterDeals();
  }, [deals, categoryFilter, stateFilter, boostedFilter, searchQuery]);

  const loadDeals = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("deal")
        .select(`
          id,
          title,
          category,
          state,
          is_boosted,
          is_featured,
          view_count,
          redemption_count,
          business:business_id (
            name,
            postcode_area
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setDeals(data as any);
    } catch (error) {
      console.error("Error loading deals:", error);
      toast({ 
        title: "Error loading deals",
        description: "Please try again",
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const filterDeals = () => {
    let filtered = [...deals];

    if (categoryFilter !== "all") {
      filtered = filtered.filter(d => d.category === categoryFilter);
    }

    if (stateFilter !== "all") {
      filtered = filtered.filter(d => d.state === stateFilter);
    }

    if (boostedFilter === "boosted") {
      filtered = filtered.filter(d => d.is_boosted);
    } else if (boostedFilter === "not_boosted") {
      filtered = filtered.filter(d => !d.is_boosted);
    }

    if (searchQuery) {
      filtered = filtered.filter(d =>
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.business.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredDeals(filtered);
  };

  const handlePauseToggle = async () => {
    if (!selectedDeal) return;

    const newState = selectedDeal.state === "paused" ? "active" : "paused";

    const { error } = await supabase
      .from("deal")
      .update({ state: newState })
      .eq("id", selectedDeal.id);

    if (error) {
      toast({ title: "Error updating deal", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: newState === "paused" ? "pause_deal" : "resume_deal",
      entity_type: "deal",
      entity_id: selectedDeal.id,
      metadata: { deal_title: selectedDeal.title }
    });

    toast({ 
      title: newState === "paused" ? "Deal paused" : "Deal resumed",
      description: `${selectedDeal.title} is now ${newState}`
    });

    setShowPauseDialog(false);
    setSelectedDeal(null);
    loadDeals();
  };

  const handleFeatureToggle = async () => {
    if (!selectedDeal) return;

    const newFeaturedState = !selectedDeal.is_featured;

    const { error } = await supabase
      .from("deal")
      .update({ is_featured: newFeaturedState })
      .eq("id", selectedDeal.id);

    if (error) {
      toast({ title: "Error updating deal", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: newFeaturedState ? "feature_deal" : "unfeature_deal",
      entity_type: "deal",
      entity_id: selectedDeal.id,
      metadata: { deal_title: selectedDeal.title }
    });

    toast({ 
      title: newFeaturedState ? "Deal featured" : "Deal unfeatured",
      description: `${selectedDeal.title} is now ${newFeaturedState ? 'featured' : 'not featured'}`
    });

    setShowFeatureDialog(false);
    setSelectedDeal(null);
    loadDeals();
  };

  const getStateBadgeVariant = (state: string) => {
    switch (state) {
      case "active": return "default";
      case "paused": return "secondary";
      case "expired": return "destructive";
      case "scheduled": return "outline";
      default: return "secondary";
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      <div className="max-w-7xl mx-auto">
        <AdminPageHeader title="All Deals" subtitle="View and manage all platform deals" />

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search deals..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Food">Food</SelectItem>
                  <SelectItem value="Hair & Beauty">Hair & Beauty</SelectItem>
                  <SelectItem value="Fitness">Fitness</SelectItem>
                  <SelectItem value="Entertainment">Entertainment</SelectItem>
                </SelectContent>
              </Select>
              <Select value={stateFilter} onValueChange={setStateFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="State" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All States</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
              <Select value={boostedFilter} onValueChange={setBoostedFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Boost status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="boosted">Boosted</SelectItem>
                  <SelectItem value="not_boosted">Not Boosted</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deals ({filteredDeals.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ListSkeleton count={5} showHeader={false} />
            ) : filteredDeals.length === 0 ? (
              <EmptyState
                icon={<Eye className="h-16 w-16" />}
                title="No deals found"
                description="Try adjusting your filters or search query"
              />
            ) : (
              <>
                <div className="space-y-4">
                  {filteredDeals
                    .slice((page - 1) * perPage, page * perPage)
                    .map((deal) => (
                      <div key={deal.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{deal.title}</span>
                            <Badge variant={getStateBadgeVariant(deal.state)}>
                              {deal.state}
                            </Badge>
                            {deal.is_boosted && (
                              <Badge variant="default">Boosted</Badge>
                            )}
                            {deal.is_featured && (
                              <Badge variant="default" className="bg-yellow-500">
                                <Star className="h-3 w-3 mr-1" />
                                Featured
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            <span>{deal.business.name}</span>
                            <span className="mx-2">•</span>
                            <span>{deal.category}</span>
                            <span className="mx-2">•</span>
                            <span>{deal.business.postcode_area}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1">
                              <Eye className="h-4 w-4" />
                              {deal.view_count} views
                            </span>
                            <span className="flex items-center gap-1">
                              <ShoppingCart className="h-4 w-4" />
                              {deal.redemption_count} redemptions
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant={deal.state === "paused" ? "default" : "secondary"}
                            size="sm"
                            onClick={() => {
                              setSelectedDeal(deal);
                              setShowPauseDialog(true);
                            }}
                          >
                            {deal.state === "paused" ? (
                              <><Play className="h-4 w-4 mr-2" />Resume</>
                            ) : (
                              <><Pause className="h-4 w-4 mr-2" />Pause</>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedDeal(deal);
                              setShowFeatureDialog(true);
                            }}
                          >
                            {deal.is_featured ? (
                              <><StarOff className="h-4 w-4 mr-2" />Unfeature</>
                            ) : (
                              <><Star className="h-4 w-4 mr-2" />Feature</>
                            )}
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
                
                {filteredDeals.length > perPage && (
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      Showing {((page - 1) * perPage) + 1} to {Math.min(page * perPage, filteredDeals.length)} of {filteredDeals.length} deals
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(Math.ceil(filteredDeals.length / perPage), p + 1))}
                        disabled={page >= Math.ceil(filteredDeals.length / perPage)}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={showPauseDialog} onOpenChange={setShowPauseDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedDeal?.state === "paused" ? "Resume Deal" : "Pause Deal"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {selectedDeal?.state === "paused" ? "resume" : "pause"} "{selectedDeal?.title}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePauseToggle}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showFeatureDialog} onOpenChange={setShowFeatureDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedDeal?.is_featured ? "Unfeature Deal" : "Feature Deal"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedDeal?.is_featured 
                ? `Remove "${selectedDeal?.title}" from featured deals?`
                : `Feature "${selectedDeal?.title}" on the student home page?`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleFeatureToggle}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
