import { useEffect, useState } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Eye, Users, Percent, Calculator, TrendingUp, QrCode, Smartphone, Keyboard, Wifi } from "lucide-react";
import { format } from "date-fns";

interface Business {
  id: string;
  name: string;
}

interface Deal {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  discount_type: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  original_price: number | null;
  discount_price: number | null;
  view_count: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

interface Redemption {
  id: string;
  redeemed_at: string;
  channel: string | null;
}

interface MerchantROI {
  id?: string;
  bill_total: number | null;
  discount_total: number | null;
  original_total: number | null;
}

export default function DealHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { business } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();

  const [deal, setDeal] = useState<Deal | null>(null);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [roiData, setRoiData] = useState<MerchantROI | null>(null);
  const [merchantBillInput, setMerchantBillInput] = useState("");
  const [isSavingROI, setIsSavingROI] = useState(false);

  useEffect(() => {
    if (id && business) {
      loadDealData();
    }
  }, [id, business]);

  const loadDealData = async () => {
    try {
      // Load deal
      const { data: dealData, error: dealError } = await supabase
        .from("deal")
        .select("*")
        .eq("id", id)
        .eq("business_id", business.id)
        .single();

      if (dealError) throw dealError;
      setDeal(dealData);

      // Load redemptions
      const { data: redemptionsData, error: redemptionsError } = await supabase
        .from("redemption")
        .select("id, redeemed_at, channel")
        .eq("deal_id", id)
        .order("redeemed_at", { ascending: false });

      if (redemptionsError) throw redemptionsError;
      setRedemptions(redemptionsData || []);

      // Load existing ROI data
      const { data: roiDataResult, error: roiError } = await supabase
        .from("deal_merchant_roi")
        .select("*")
        .eq("deal_id", id)
        .eq("period", "all_time")
        .maybeSingle();

      if (roiError && roiError.code !== "PGRST116") throw roiError;
      if (roiDataResult) {
        setRoiData(roiDataResult);
        setMerchantBillInput(roiDataResult.bill_total?.toString() || "");
      }
    } catch (error) {
      console.error("Error loading deal data:", error);
      toast({
        variant: "destructive",
        title: "Error loading deal",
        description: "Please try again",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculatePercentROI = (billTotal: number, discountPercent: number) => {
    if (discountPercent >= 100) return { discount: 0, original: billTotal };
    const discount = (billTotal * discountPercent) / (100 - discountPercent);
    const original = billTotal + discount;
    return { discount, original };
  };

  const handleSaveROI = async () => {
    if (!deal || !id) return;

    const billTotal = parseFloat(merchantBillInput);
    if (isNaN(billTotal) || billTotal < 0) {
      toast({
        variant: "destructive",
        title: "Invalid amount",
        description: "Please enter a valid positive number",
      });
      return;
    }

    setIsSavingROI(true);
    try {
      const { discount, original } = calculatePercentROI(billTotal, deal.discount_percent || 0);

      const { error } = await supabase
        .from("deal_merchant_roi")
        .upsert({
          deal_id: id,
          business_id: business.id,
          period: "all_time",
          bill_total: billTotal,
          discount_total: discount,
          original_total: original,
        }, {
          onConflict: "deal_id,period",
        });

      if (error) throw error;

      setRoiData({
        bill_total: billTotal,
        discount_total: discount,
        original_total: original,
      });

      toast({
        title: "ROI data saved",
        description: "Your revenue figures have been updated",
      });
    } catch (error) {
      console.error("Error saving ROI:", error);
      toast({
        variant: "destructive",
        title: "Error saving",
        description: "Please try again",
      });
    } finally {
      setIsSavingROI(false);
    }
  };

  const getChannelIcon = (channel: string | null) => {
    switch (channel) {
      case "qr":
        return <QrCode className="h-4 w-4" />;
      case "nfc":
        return <Wifi className="h-4 w-4" />;
      case "code":
        return <Keyboard className="h-4 w-4" />;
      case "manual":
        return <Smartphone className="h-4 w-4" />;
      default:
        return <Smartphone className="h-4 w-4" />;
    }
  };

  const getChannelLabel = (channel: string | null) => {
    switch (channel) {
      case "qr":
        return "QR Scan";
      case "nfc":
        return "NFC Tap";
      case "code":
        return "Code Entry";
      case "manual":
        return "Manual";
      case "online":
        return "Online";
      default:
        return "Unknown";
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => navigate("/business/dashboard")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Deal not found</p>
        </div>
      </div>
    );
  }

  const conversionRate = deal.view_count > 0
    ? ((redemptions.length / deal.view_count) * 100).toFixed(1)
    : "0";

  // For price deals, calculate totals automatically
  const isPriceDeal = deal.discount_type === "price" && deal.original_price && deal.discount_price;
  const priceDealsROI = isPriceDeal ? {
    redemptionCount: redemptions.length,
    originalTotal: redemptions.length * (deal.original_price || 0),
    discountedTotal: redemptions.length * (deal.discount_price || 0),
    discountTotal: redemptions.length * ((deal.original_price || 0) - (deal.discount_price || 0)),
  } : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate("/business/dashboard")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{deal.title}</h1>
          <p className="text-muted-foreground">Deal History & ROI</p>
        </div>
      </div>

      {/* Deal Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Deal Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={deal.status === "active" ? "default" : "secondary"}>
              {deal.status}
            </Badge>
            <Badge variant="outline">{deal.category}</Badge>
            {deal.discount_type === "percent" && deal.discount_percent && (
              <Badge variant="secondary">{deal.discount_percent}% off</Badge>
            )}
            {isPriceDeal && (
              <Badge variant="secondary">
                £{deal.original_price} → £{deal.discount_price}
              </Badge>
            )}
          </div>
          {deal.description && (
            <p className="text-sm text-muted-foreground">{deal.description}</p>
          )}
          <div className="text-xs text-muted-foreground">
            Created: {format(new Date(deal.created_at), "d MMM yyyy")}
            {deal.start_date && ` • Starts: ${format(new Date(deal.start_date), "d MMM yyyy")}`}
            {deal.end_date && ` • Ends: ${format(new Date(deal.end_date), "d MMM yyyy")}`}
          </div>
        </CardContent>
      </Card>

      {/* Performance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{deal.view_count}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Redemptions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{redemptions.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversionRate}%</div>
          </CardContent>
        </Card>
      </div>

      {/* ROI Calculator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            ROI Calculator
          </CardTitle>
          <CardDescription>
            Track your revenue and discount costs for this deal
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isPriceDeal ? (
            // Price-based deal: Auto-calculated
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Number of redemptions:</span>
                  <span className="font-semibold">{priceDealsROI?.redemptionCount}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Original value (without discount):</span>
                  <span className="font-semibold">£{priceDealsROI?.originalTotal?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Revenue from discounted price:</span>
                  <span className="font-semibold text-primary">£{priceDealsROI?.discountedTotal?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="text-sm font-medium">Total discount you gave:</span>
                  <span className="font-bold text-orange-600">£{priceDealsROI?.discountTotal?.toFixed(2)}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                These figures are calculated automatically based on {redemptions.length} redemption(s) 
                at £{deal.discount_price} each (original price £{deal.original_price}).
              </p>
            </div>
          ) : (
            // Percent-based deal: Merchant enters total
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="billTotal">
                  Total amount students paid under this deal (discounted amount)
                </Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">£</span>
                    <Input
                      id="billTotal"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g., 1500.00"
                      value={merchantBillInput}
                      onChange={(e) => setMerchantBillInput(e.target.value)}
                      className="pl-7"
                    />
                  </div>
                  <Button onClick={handleSaveROI} disabled={isSavingROI || !merchantBillInput}>
                    {isSavingROI ? "Saving..." : "Calculate & Save"}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter the total revenue you received from students using this {deal.discount_percent}% discount deal.
                </p>
              </div>

              {roiData && roiData.bill_total !== null && (
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Students actually paid:</span>
                    <span className="font-semibold text-primary">£{roiData.bill_total?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Original value (without discount):</span>
                    <span className="font-semibold">~£{roiData.original_total?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-sm font-medium">Total discount you gave:</span>
                    <span className="font-bold text-orange-600">£{roiData.discount_total?.toFixed(2)}</span>
                  </div>
                </div>
              )}

              {!roiData && (
                <p className="text-sm text-muted-foreground">
                  Enter your total discounted revenue to see calculated figures.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Redemption History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Redemption History
          </CardTitle>
          <CardDescription>
            {redemptions.length} redemption{redemptions.length !== 1 ? "s" : ""} for this deal
          </CardDescription>
        </CardHeader>
        <CardContent>
          {redemptions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No redemptions yet for this deal.
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {redemptions.map((redemption) => (
                    <TableRow key={redemption.id}>
                      <TableCell>
                        {format(new Date(redemption.redeemed_at), "d MMM yyyy, HH:mm")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getChannelIcon(redemption.channel)}
                          {getChannelLabel(redemption.channel)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="default">Redeemed</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}