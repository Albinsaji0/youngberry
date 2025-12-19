import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Ticket, 
  Package, 
  Truck, 
  ExternalLink, 
  AlertCircle, 
  QrCode,
  Gift,
  Check
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { createRedemption } from "@/lib/redemption";
import { supabase } from "@/integrations/supabase/client";

interface Deal {
  id: string;
  title: string;
  description: string | null;
  category: string;
  deal_image_url: string | null;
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
    loyalty_enabled: boolean;
    loyalty_stamps_required: number;
    loyalty_reward_description: string | null;
  };
}

interface DealTabContentProps {
  deal: Deal;
  redemptionCount: number;
  lastRedemptionDate: Date | null;
  loyaltyProgress: number;
  onRedemptionComplete: () => void;
}

export function DealTabContent({ 
  deal, 
  redemptionCount, 
  lastRedemptionDate,
  loyaltyProgress,
  onRedemptionComplete 
}: DealTabContentProps) {
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [savingsDialogOpen, setSavingsDialogOpen] = useState(false);
  const [savingsBillAmount, setSavingsBillAmount] = useState("");
  const [lastRedemptionId, setLastRedemptionId] = useState<string | null>(null);
  const [isSavingSavings, setIsSavingSavings] = useState(false);

  const canRedeem = () => {
    if (deal.max_redemptions_per_student && redemptionCount >= deal.max_redemptions_per_student) {
      return false;
    }
    if (deal.cooldown_days && lastRedemptionDate) {
      const daysSince = Math.floor((Date.now() - lastRedemptionDate.getTime()) / (1000 * 60 * 60 * 24));
      if (daysSince < deal.cooldown_days) return false;
    }
    return true;
  };

  const getRedemptionMessage = () => {
    if (deal.max_redemptions_per_student && redemptionCount >= deal.max_redemptions_per_student) {
      return `You've reached the maximum of ${deal.max_redemptions_per_student} redemption${deal.max_redemptions_per_student > 1 ? 's' : ''} for this deal.`;
    }
    if (deal.cooldown_days && lastRedemptionDate) {
      const daysSince = Math.floor((Date.now() - lastRedemptionDate.getTime()) / (1000 * 60 * 60 * 24));
      const daysRemaining = deal.cooldown_days - daysSince;
      if (daysRemaining > 0) {
        return `You can redeem this deal again in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}.`;
      }
    }
    return "";
  };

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
        return <Badge variant="secondary" className="gap-1"><Package className="h-3 w-3" /><Truck className="h-3 w-3" /> Pickup & delivery</Badge>;
      default:
        return null;
    }
  };

  const calculatePrice = () => {
    if (!deal.average_order_value) return null;
    const original = deal.average_order_value;
    let discount = 0;
    if (deal.discount_amount) {
      discount = deal.discount_amount;
    } else if (deal.discount_percent) {
      discount = original * (deal.discount_percent / 100);
    }
    return { original, final: Math.max(0, original - discount), discount };
  };

  const handleRedeem = async () => {
    if (isRedeeming || !canRedeem()) return;
    
    setIsRedeeming(true);
    try {
      const result = await createRedemption({
        dealId: deal.id,
        businessId: deal.business.id,
        channel: 'modal',
        billAmount: null,
        discountAmount: null,
      });

      if (!result.success) return;

      if (result.redemptionId) {
        setLastRedemptionId(result.redemptionId);
      }

      setSavingsBillAmount("");
      setSavingsDialogOpen(true);
      onRedemptionComplete();
    } finally {
      setIsRedeeming(false);
    }
  };

  const calculateStudentDiscount = (billAmount: number): number => {
    if (deal.discount_type === "fixed" && deal.original_price && deal.discount_price) {
      return deal.original_price - deal.discount_price;
    } else if (deal.discount_percent) {
      const p = deal.discount_percent;
      if (p >= 100) return 0;
      return (billAmount * p) / (100 - p);
    }
    return 0;
  };

  const handleSaveSavings = async () => {
    if (!lastRedemptionId) return;
    
    const billAmount = parseFloat(savingsBillAmount);
    if (isNaN(billAmount) || billAmount < 0) {
      toast({ variant: "destructive", title: "Invalid amount" });
      return;
    }

    setIsSavingSavings(true);
    try {
      const discountAmount = calculateStudentDiscount(billAmount);
      await supabase
        .from("redemption")
        .update({ student_bill_amount: billAmount, student_discount_amount: discountAmount })
        .eq("id", lastRedemptionId);

      toast({ title: `Saved approx £${discountAmount.toFixed(2)} on this visit 🎉` });
      setSavingsDialogOpen(false);
    } catch {
      toast({ variant: "destructive", title: "Error saving" });
    } finally {
      setIsSavingSavings(false);
    }
  };

  const handleDeliveryClick = () => {
    if (deal.delivery_url) {
      window.open(deal.delivery_url, "_blank");
    }
  };

  const priceCalc = calculatePrice();

  return (
    <div className="p-4 pb-32 space-y-4">
      {/* Deal Image */}
      {deal.deal_image_url && (
        <div className="rounded-lg overflow-hidden">
          <img
            src={deal.deal_image_url}
            alt={deal.title}
            className="w-full aspect-video object-cover"
          />
        </div>
      )}

      {/* Deal Info Card */}
      <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2">
              {(deal.discount_percent || deal.discount_amount) && (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-lg px-3 py-1">
                  {deal.discount_amount ? `£${deal.discount_amount} OFF` : `${deal.discount_percent}% OFF`}
                </Badge>
              )}
              <CardTitle className="text-xl">{deal.title}</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {deal.description && (
            <p className="text-muted-foreground">{deal.description}</p>
          )}

          {priceCalc && (
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-sm text-muted-foreground mb-1">Typical spend:</p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-lg line-through text-muted-foreground">
                  £{priceCalc.original.toFixed(2)}
                </span>
                <span className="text-2xl font-bold text-primary">
                  £{priceCalc.final.toFixed(2)}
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
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{deal.category}</Badge>
              {getFulfilmentBadge()}
              {deal.tags?.map((tag) => (
                <Badge key={tag} variant="outline">{tag}</Badge>
              ))}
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
          <CardContent className="pt-6">
            <Button onClick={handleDeliveryClick} className="w-full" size="lg">
              <ExternalLink className="h-4 w-4 mr-2" />
              Order online
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Terms */}
      {deal.exclusions_text && (
        <Card>
          <CardHeader className="pb-2">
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

      {/* Loyalty Progress */}
      {deal.business.loyalty_enabled && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Ticket className="h-4 w-4" />
              Loyalty at {deal.business.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-2xl font-bold">
              {loyaltyProgress} / {deal.business.loyalty_stamps_required} stamps
            </p>
            {deal.business.loyalty_stamps_required <= 12 && (
              <div className="flex gap-1 flex-wrap">
                {Array.from({ length: deal.business.loyalty_stamps_required }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center ${
                      i < loyaltyProgress
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-muted-foreground/20'
                    }`}
                  >
                    {i < loyaltyProgress && <Check className="h-3 w-3" />}
                  </div>
                ))}
              </div>
            )}
            {deal.business.loyalty_reward_description && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium">Reward:</span> {deal.business.loyalty_reward_description}
              </p>
            )}
            {loyaltyProgress >= deal.business.loyalty_stamps_required && (
              <Button className="w-full">
                <Gift className="h-4 w-4 mr-2" />
                Collect your reward
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Redemption Warning */}
      {!canRedeem() && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="pt-4">
            <p className="text-sm text-orange-700 dark:text-orange-400">
              {getRedemptionMessage()}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Floating Redeem Button */}
      <div className="fixed bottom-4 left-4 right-4 z-20">
        <Button
          size="lg"
          onClick={handleRedeem}
          disabled={!canRedeem() || isRedeeming}
          className="w-full h-14 rounded-full shadow-2xl text-lg font-semibold"
        >
          <QrCode className="h-5 w-5 mr-2" />
          {isRedeeming ? "Redeeming..." : "Redeem this offer"}
        </Button>
      </div>

      {/* Savings Dialog */}
      <Dialog open={savingsDialogOpen} onOpenChange={setSavingsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Help track your savings</DialogTitle>
            <DialogDescription>
              Enter how much you paid to track your student savings.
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
                value={savingsBillAmount}
                onChange={(e) => setSavingsBillAmount(e.target.value)}
                placeholder="e.g. 12.50"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setSavingsDialogOpen(false)}
                className="flex-1"
              >
                Skip
              </Button>
              <Button
                onClick={handleSaveSavings}
                disabled={isSavingSavings}
                className="flex-1"
              >
                {isSavingSavings ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
