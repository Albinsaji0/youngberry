import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { PiggyBank, TrendingUp, Edit2, Calendar } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface RedemptionWithDeal {
  id: string;
  redeemed_at: string;
  student_bill_amount: number | null;
  student_discount_amount: number | null;
  deal: {
    id: string;
    title: string;
    discount_type: string | null;
    discount_percent: number | null;
    original_price: number | null;
    discount_price: number | null;
    business: {
      name: string;
    };
  };
}

export default function StudentSavings() {
  const [redemptions, setRedemptions] = useState<RedemptionWithDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [allTimeTotal, setAllTimeTotal] = useState(0);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRedemption, setEditingRedemption] = useState<RedemptionWithDeal | null>(null);
  const [editBillAmount, setEditBillAmount] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadRedemptions();
  }, []);

  const loadRedemptions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("redemption")
        .select(`
          id,
          redeemed_at,
          student_bill_amount,
          student_discount_amount,
          deal:deal_id (
            id,
            title,
            discount_type,
            discount_percent,
            original_price,
            discount_price,
            business:business_id (
              name
            )
          )
        `)
        .eq("student_user_id", user.id)
        .order("redeemed_at", { ascending: false });

      if (error) throw error;

      // Type assertion for the nested structure
      const typedData = (data || []) as unknown as RedemptionWithDeal[];
      setRedemptions(typedData);

      // Calculate totals
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      let monthly = 0;
      let allTime = 0;

      typedData.forEach((r) => {
        const amount = r.student_discount_amount || 0;
        allTime += amount;
        if (new Date(r.redeemed_at) >= startOfMonth) {
          monthly += amount;
        }
      });

      setMonthlyTotal(monthly);
      setAllTimeTotal(allTime);
    } catch (error) {
      console.error("Error loading redemptions:", error);
      toast({
        variant: "destructive",
        title: "Error loading savings",
        description: "Please try again",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateDiscount = (billAmount: number, deal: RedemptionWithDeal["deal"]): number => {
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

  const handleEditClick = (redemption: RedemptionWithDeal) => {
    setEditingRedemption(redemption);
    setEditBillAmount(redemption.student_bill_amount?.toString() || "");
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingRedemption) return;

    const billAmount = parseFloat(editBillAmount);
    if (isNaN(billAmount) || billAmount < 0) {
      toast({
        variant: "destructive",
        title: "Invalid amount",
        description: "Please enter a valid positive number",
      });
      return;
    }

    setIsSaving(true);
    try {
      const discountAmount = calculateDiscount(billAmount, editingRedemption.deal);

      const { error } = await supabase
        .from("redemption")
        .update({
          student_bill_amount: billAmount,
          student_discount_amount: discountAmount,
        })
        .eq("id", editingRedemption.id);

      if (error) throw error;

      toast({
        title: "Savings updated",
        description: `Saved approx £${discountAmount.toFixed(2)} on this visit 🎉`,
      });

      setEditDialogOpen(false);
      loadRedemptions();
    } catch (error) {
      console.error("Error updating redemption:", error);
      toast({
        variant: "destructive",
        title: "Error saving",
        description: "Please try again",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Saved with Youngberry</h1>
          <p className="text-muted-foreground">Track your student savings</p>
        </div>

        {/* Summary Card */}
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  <span className="text-sm text-muted-foreground">This month</span>
                </div>
                <p className="text-3xl font-bold text-primary">
                  £{monthlyTotal.toFixed(2)}
                </p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  <span className="text-sm text-muted-foreground">All time</span>
                </div>
                <p className="text-3xl font-bold text-primary">
                  £{allTimeTotal.toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Redemption History */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Your redemptions</h2>
          {redemptions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <PiggyBank className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No redemptions yet</p>
                <p className="text-sm text-muted-foreground">
                  Redeem deals to start tracking your savings
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {redemptions.map((redemption) => (
                <Card key={redemption.id}>
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">
                          {redemption.deal?.business?.name || "Unknown business"}
                        </p>
                        <p className="text-sm text-muted-foreground truncate">
                          {redemption.deal?.title || "Unknown deal"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(redemption.redeemed_at), "d MMM yyyy, HH:mm")}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        {redemption.student_discount_amount !== null ? (
                          <p className="font-semibold text-primary">
                            Saved £{redemption.student_discount_amount.toFixed(2)}
                          </p>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            Savings not entered
                          </p>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditClick(redemption)}
                          className="mt-1"
                        >
                          <Edit2 className="h-3 w-3 mr-1" />
                          Edit amount
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit bill amount</DialogTitle>
            <DialogDescription>
              Enter how much you paid in total. We'll calculate your savings automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="billAmount">Total bill amount (£)</Label>
              <Input
                id="billAmount"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g., 12.50"
                value={editBillAmount}
                onChange={(e) => setEditBillAmount(e.target.value)}
              />
            </div>
            {editingRedemption?.deal && (
              <p className="text-sm text-muted-foreground">
                Deal: {editingRedemption.deal.title}
                {editingRedemption.deal.discount_percent && 
                  ` (${editingRedemption.deal.discount_percent}% off)`}
                {editingRedemption.deal.discount_type === "price" && 
                  editingRedemption.deal.original_price && 
                  editingRedemption.deal.discount_price && 
                  ` (£${editingRedemption.deal.original_price} → £${editingRedemption.deal.discount_price})`}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
}