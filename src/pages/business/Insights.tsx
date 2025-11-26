import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Eye, ShoppingCart, PoundSterling, Percent, Lightbulb, Calendar, AlertCircle, TrendingDown, Trophy, Clock } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Business {
  id: string;
  name: string;
  avg_ticket_value: number | null;
  avg_discount_percent: number | null;
}

interface DealPerformance {
  id: string;
  title: string;
  status: string;
  category: string;
  view_count: number;
  redemption_count: number;
  conversion_rate: number;
  estimated_revenue: number;
  estimated_discount: number;
  discount_percent: number | null;
  discount_amount: number | null;
}

interface SmartTip {
  type: "quiet_time" | "top_deal" | "underperforming" | "info";
  icon: React.ComponentType<any>;
  title: string;
  description: string;
}

type TimePeriod = "week" | "month" | "last_month";

export default function BusinessInsights() {
  const { business } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();
  
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("month");
  const [loading, setLoading] = useState(true);
  
  // KPIs
  const [totalViews, setTotalViews] = useState(0);
  const [totalRedemptions, setTotalRedemptions] = useState(0);
  const [estimatedRevenue, setEstimatedRevenue] = useState(0);
  const [estimatedDiscount, setEstimatedDiscount] = useState(0);
  const [netBenefit, setNetBenefit] = useState(0);
  
  // Deal performance
  const [dealPerformance, setDealPerformance] = useState<DealPerformance[]>([]);
  
  // Smart tips
  const [smartTips, setSmartTips] = useState<SmartTip[]>([]);

  useEffect(() => {
    if (business) {
      loadInsights();
    }
  }, [business, timePeriod]);

  const getDateRange = () => {
    const now = new Date();
    const start = new Date();
    
    switch (timePeriod) {
      case "week":
        start.setDate(now.getDate() - 7);
        break;
      case "month":
        start.setMonth(now.getMonth(), 1); // Start of current month
        break;
      case "last_month":
        start.setMonth(now.getMonth() - 1, 1); // Start of last month
        const end = new Date(now.getFullYear(), now.getMonth(), 0); // End of last month
        return { start: start.toISOString(), end: end.toISOString() };
    }
    
    return { start: start.toISOString(), end: now.toISOString() };
  };

  const loadInsights = async () => {
    setLoading(true);
    try {
      const { start, end } = getDateRange();

      // Get all deals for this business
      const { data: deals, error: dealsError } = await supabase
        .from("deal")
        .select("*")
        .eq("business_id", business.id);

      if (dealsError) throw dealsError;

      // Get redemptions in the time range
      const { data: redemptions, error: redemptionsError } = await supabase
        .from("redemption")
        .select("id, redeemed_at, deal_id, student_user_id")
        .eq("business_id", business.id)
        .gte("redeemed_at", start)
        .lte("redeemed_at", end);

      if (redemptionsError) throw redemptionsError;

      // Calculate total views (sum of all deal view_counts)
      const views = deals?.reduce((sum, deal) => sum + (deal.view_count || 0), 0) || 0;
      setTotalViews(views);

      // Total redemptions
      setTotalRedemptions(redemptions?.length || 0);

      // Calculate estimated revenue and discount
      let revenue = 0;
      let discount = 0;
      
      if (redemptions && business.avg_ticket_value) {
        redemptions.forEach((redemption) => {
          const deal = deals?.find(d => d.id === redemption.deal_id);
          
          // Revenue calculation
          revenue += business.avg_ticket_value || 0;
          
          // Discount calculation (prefer deal-specific, fallback to business average)
          if (deal?.discount_amount) {
            discount += deal.discount_amount;
          } else if (deal?.discount_percent && business.avg_ticket_value) {
            discount += business.avg_ticket_value * (deal.discount_percent / 100);
          } else if (business.avg_discount_percent && business.avg_ticket_value) {
            discount += business.avg_ticket_value * (business.avg_discount_percent / 100);
          }
        });
      }
      
      setEstimatedRevenue(revenue);
      setEstimatedDiscount(discount);

      // Net benefit (assume £15/month subscription for now)
      const subscriptionCost = 15;
      const benefit = revenue - discount - subscriptionCost;
      setNetBenefit(benefit);

      // Per-deal performance
      const dealPerf: DealPerformance[] = deals?.map((deal) => {
        const dealRedemptions = redemptions?.filter((r) => r.deal_id === deal.id) || [];
        const conversionRate = deal.view_count > 0 ? (dealRedemptions.length / deal.view_count) * 100 : 0;
        
        let estRevenue = 0;
        let estDiscount = 0;
        
        if (business.avg_ticket_value) {
          estRevenue = dealRedemptions.length * business.avg_ticket_value;
          
          if (deal.discount_amount) {
            estDiscount = dealRedemptions.length * deal.discount_amount;
          } else if (deal.discount_percent && business.avg_ticket_value) {
            estDiscount = dealRedemptions.length * business.avg_ticket_value * (deal.discount_percent / 100);
          } else if (business.avg_discount_percent && business.avg_ticket_value) {
            estDiscount = dealRedemptions.length * business.avg_ticket_value * (business.avg_discount_percent / 100);
          }
        }

        return {
          id: deal.id,
          title: deal.title,
          status: deal.status,
          category: deal.category,
          view_count: deal.view_count || 0,
          redemption_count: dealRedemptions.length,
          conversion_rate: conversionRate,
          estimated_revenue: estRevenue,
          estimated_discount: estDiscount,
          discount_percent: deal.discount_percent,
          discount_amount: deal.discount_amount,
        };
      }) || [];

      // Sort by redemption count descending
      dealPerf.sort((a, b) => b.redemption_count - a.redemption_count);
      setDealPerformance(dealPerf);

      // Generate smart tips
      generateSmartTips(redemptions || [], dealPerf);

    } catch (error: any) {
      console.error("Error loading insights:", error);
      toast({
        variant: "destructive",
        title: "Error loading insights",
        description: "Couldn't load analytics. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateSmartTips = (redemptions: any[], dealPerf: DealPerformance[]) => {
    const tips: SmartTip[] = [];

    // Need at least 10 redemptions for meaningful tips
    if (redemptions.length < 10) {
      tips.push({
        type: "info",
        icon: Lightbulb,
        title: "Building insights",
        description: "Not enough data yet. Check back after more students have used your deals to see smart tips about quiet times and best performers.",
      });
      setSmartTips(tips);
      return;
    }

    // Tip 1: Quiet times (based on day of week + hour)
    const dayHourCounts: { [key: string]: number } = {};
    redemptions.forEach((r) => {
      const date = new Date(r.redeemed_at);
      const dayOfWeek = date.getDay(); // 0=Sun, 1=Mon, etc
      const hour = date.getHours();
      const key = `${dayOfWeek}-${hour}`;
      dayHourCounts[key] = (dayHourCounts[key] || 0) + 1;
    });

    // Find the quietest time period with at least some activity
    let quietestKey = "";
    let quietestCount = Infinity;
    Object.entries(dayHourCounts).forEach(([key, count]) => {
      if (count > 0 && count < quietestCount) {
        quietestCount = count;
        quietestKey = key;
      }
    });

    if (quietestKey) {
      const [dayStr, hourStr] = quietestKey.split("-");
      const dayIndex = parseInt(dayStr);
      const hour = parseInt(hourStr);
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const dayName = dayNames[dayIndex];
      const timeRange = `${hour}:00–${hour + 3}:00`;

      tips.push({
        type: "quiet_time",
        icon: Clock,
        title: "Quiet period identified",
        description: `Your quietest period is ${dayName} ${timeRange} based on recent redemptions. Consider running a stronger deal during this window to drive traffic.`,
      });
    }

    // Tip 2: Top performing deal
    const topDeal = dealPerf.find(d => d.redemption_count > 0);
    if (topDeal) {
      tips.push({
        type: "top_deal",
        icon: Trophy,
        title: "Best performing deal",
        description: `"${topDeal.title}" is your top performer with ${topDeal.redemption_count} redemptions. Consider keeping it running or creating similar offers.`,
      });
    }

    // Tip 3: Underperforming deal (has views but zero redemptions)
    const underperformer = dealPerf.find(d => d.status === "active" && d.view_count > 5 && d.redemption_count === 0);
    if (underperformer) {
      tips.push({
        type: "underperforming",
        icon: TrendingDown,
        title: "Low engagement detected",
        description: `"${underperformer.title}" has ${underperformer.view_count} views but no redemptions. Try improving the headline, image, or discount level.`,
      });
    } else {
      // Alternative: deal with low conversion
      const lowConversion = dealPerf.find(d => d.status === "active" && d.view_count > 10 && d.conversion_rate < 5);
      if (lowConversion) {
        tips.push({
          type: "underperforming",
          icon: AlertCircle,
          title: "Low conversion rate",
          description: `"${lowConversion.title}" has a ${lowConversion.conversion_rate.toFixed(1)}% conversion rate. Consider adjusting your offer to make it more compelling.`,
        });
      }
    }

    setSmartTips(tips);
  };

  const getTimePeriodLabel = () => {
    switch (timePeriod) {
      case "week": return "Last 7 days";
      case "month": return "This month";
      case "last_month": return "Last month";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Insights & ROI</h1>
          <p className="text-muted-foreground">Track your Youngberry performance</p>
        </div>
        <Select value={timePeriod} onValueChange={(v) => setTimePeriod(v as TimePeriod)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">Last 7 days</SelectItem>
            <SelectItem value="month">This month</SelectItem>
            <SelectItem value="last_month">Last month</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                  <div className="h-8 bg-muted rounded w-3/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Deal Views</CardTitle>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalViews.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">{getTimePeriodLabel()}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Redemptions</CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalRedemptions}</div>
                <p className="text-xs text-muted-foreground">
                  {totalViews > 0 ? `${((totalRedemptions / totalViews) * 100).toFixed(1)}% conversion` : ""}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Estimated Revenue</CardTitle>
                <PoundSterling className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {business.avg_ticket_value ? `£${estimatedRevenue.toFixed(2)}` : "—"}
                </div>
                <p className="text-xs text-muted-foreground">From Youngberry customers</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Estimated Discount Given</CardTitle>
                <Percent className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {business.avg_ticket_value ? `£${estimatedDiscount.toFixed(2)}` : "—"}
                </div>
                <p className="text-xs text-muted-foreground">Total savings to students</p>
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Net Benefit vs £15 Subscription</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${netBenefit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {business.avg_ticket_value ? `${netBenefit >= 0 ? '+' : ''}£${netBenefit.toFixed(2)}` : "—"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Revenue (£{estimatedRevenue.toFixed(2)}) - Discount (£{estimatedDiscount.toFixed(2)}) - Subscription (£15)
                </p>
              </CardContent>
            </Card>
          </div>

          {!business.avg_ticket_value && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Set your average ticket value and discount percentage in <strong>Settings</strong> to see estimated revenue and ROI calculations.
              </AlertDescription>
            </Alert>
          )}

          {/* Smart Tips */}
          {smartTips.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-primary" />
                  <CardTitle>Smart Tips (Beta)</CardTitle>
                </div>
                <CardDescription>Data-driven insights to improve your deals</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {smartTips.map((tip, index) => {
                  const Icon = tip.icon;
                  return (
                    <div key={index} className="flex gap-3 p-3 rounded-lg bg-muted/50">
                      <div className="mt-1">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium mb-1">{tip.title}</p>
                        <p className="text-sm text-muted-foreground">{tip.description}</p>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Student Savings Info */}
          <Alert>
            <Calendar className="h-4 w-4" />
            <AlertDescription>
              <strong>Good to know:</strong> Students see how much they've "Saved with Youngberry" based on your deals. This encourages them to use your offers again and builds loyalty.
            </AlertDescription>
          </Alert>

          {/* Deal Performance Table */}
          <Card>
            <CardHeader>
              <CardTitle>Deal Performance</CardTitle>
              <CardDescription>Performance breakdown for {getTimePeriodLabel().toLowerCase()}</CardDescription>
            </CardHeader>
            <CardContent>
              {dealPerformance.length === 0 ? (
                <p className="text-sm text-muted-foreground">No deals yet. Create your first deal to start tracking performance.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Deal</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Views</TableHead>
                        <TableHead className="text-right">Redemptions</TableHead>
                        <TableHead className="text-right">Conversion</TableHead>
                        <TableHead className="text-right">Est. Revenue</TableHead>
                        <TableHead className="text-right">Est. Discount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dealPerformance.map((deal) => (
                        <TableRow key={deal.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{deal.title}</div>
                              <div className="text-xs text-muted-foreground">{deal.category}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={deal.status === "active" ? "default" : "secondary"}>
                              {deal.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">{deal.view_count}</TableCell>
                          <TableCell className="text-right">{deal.redemption_count}</TableCell>
                          <TableCell className="text-right">
                            {deal.view_count > 0 ? `${deal.conversion_rate.toFixed(1)}%` : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {business.avg_ticket_value ? `£${deal.estimated_revenue.toFixed(2)}` : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {business.avg_ticket_value ? `£${deal.estimated_discount.toFixed(2)}` : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
