import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Users, Zap, Target, DollarSign, PoundSterling, PercentIcon, UserCheck, Calendar } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DealCalculator } from "@/components/business/DealCalculator";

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
  redemption_count: number;
  unique_students: number;
  estimated_revenue: number;
  estimated_discount: number;
  is_boosted: boolean;
}

interface RedemptionByDay {
  date: string;
  count: number;
}

type TimeRange = "7d" | "30d" | "90d" | "all";

export default function BusinessInsights() {
  const { business } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();
  
  const [timeRange, setTimeRange] = useState<TimeRange>("30d");
  
  // KPIs
  const [totalRedemptions, setTotalRedemptions] = useState(0);
  const [uniqueStudents, setUniqueStudents] = useState(0);
  const [estimatedRevenue, setEstimatedRevenue] = useState(0);
  const [estimatedDiscount, setEstimatedDiscount] = useState(0);
  const [spendOnYoungberry, setSpendOnYoungberry] = useState(0);
  const [roi, setRoi] = useState<number | null>(null);
  const [activeDeals, setActiveDeals] = useState(0);
  
  // Retention metrics
  const [repeatStudents, setRepeatStudents] = useState(0);
  const [repeatPercentage, setRepeatPercentage] = useState(0);
  
  // Charts
  const [redemptionsByDay, setRedemptionsByDay] = useState<RedemptionByDay[]>([]);
  const [redemptionsByDayOfWeek, setRedemptionsByDayOfWeek] = useState<{ day: string; count: number }[]>([]);
  const [dealPerformance, setDealPerformance] = useState<DealPerformance[]>([]);

  useEffect(() => {
    if (business) {
      loadInsights();
    }
  }, [business, timeRange]);

  const getDateRangeStart = () => {
    const now = new Date();
    switch (timeRange) {
      case "7d":
        now.setDate(now.getDate() - 7);
        return now;
      case "30d":
        now.setDate(now.getDate() - 30);
        return now;
      case "90d":
        now.setDate(now.getDate() - 90);
        return now;
      case "all":
        return new Date(0);
    }
  };

  const loadInsights = async () => {
    try {
      const rangeStart = getDateRangeStart();

      // Get all redemptions for this business in the time range
      const { data: redemptions, error: redemptionsError } = await supabase
        .from("redemption")
        .select("id, redeemed_at, student_user_id, deal_id")
        .eq("business_id", business.id)
        .gte("redeemed_at", rangeStart.toISOString());

      if (redemptionsError) throw redemptionsError;

      // Total redemptions
      setTotalRedemptions(redemptions?.length || 0);

      // Unique students
      const uniqueStudentIds = new Set(redemptions?.map((r) => r.student_user_id));
      setUniqueStudents(uniqueStudentIds.size);

      // Estimated revenue and discount
      let revenue = 0;
      let discount = 0;
      if (business.avg_ticket_value && redemptions) {
        revenue = redemptions.length * business.avg_ticket_value;
        if (business.avg_discount_percent) {
          discount = redemptions.length * business.avg_ticket_value * (business.avg_discount_percent / 100);
        }
      }
      setEstimatedRevenue(revenue);
      setEstimatedDiscount(discount);

      // Spend on Youngberry (boost transactions)
      const { data: boostTransactions, error: boostError } = await supabase
        .from("boost_transaction")
        .select("amount_paid")
        .eq("business_id", business.id)
        .gte("created_at", rangeStart.toISOString());

      if (boostError) throw boostError;
      
      const totalSpend = boostTransactions?.reduce((sum, t) => sum + (parseFloat(t.amount_paid?.toString() || "0")), 0) || 0;
      setSpendOnYoungberry(totalSpend);

      // ROI calculation
      if (totalSpend > 0 && revenue > 0) {
        const roiValue = ((revenue - totalSpend) / totalSpend) * 100;
        setRoi(roiValue);
      } else {
        setRoi(null);
      }

      // Active deals
      const { count: activeCount, error: activeError } = await supabase
        .from("deal")
        .select("*", { count: "exact", head: true })
        .eq("business_id", business.id)
        .eq("status", "active");

      if (activeError) throw activeError;
      setActiveDeals(activeCount || 0);

      // Redemptions by day
      const dailyCounts: { [key: string]: number } = {};
      redemptions?.forEach((r) => {
        const date = new Date(r.redeemed_at).toISOString().split("T")[0];
        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
      });
      
      const chartData = Object.entries(dailyCounts)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));
      setRedemptionsByDay(chartData);

      // Redemptions by day of week
      const dayOfWeekCounts: { [key: string]: number } = {
        "Mon": 0, "Tue": 0, "Wed": 0, "Thu": 0, "Fri": 0, "Sat": 0, "Sun": 0
      };
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      
      redemptions?.forEach((r) => {
        const dayIndex = new Date(r.redeemed_at).getDay();
        const dayName = dayNames[dayIndex];
        dayOfWeekCounts[dayName]++;
      });
      
      setRedemptionsByDayOfWeek([
        { day: "Mon", count: dayOfWeekCounts["Mon"] },
        { day: "Tue", count: dayOfWeekCounts["Tue"] },
        { day: "Wed", count: dayOfWeekCounts["Wed"] },
        { day: "Thu", count: dayOfWeekCounts["Thu"] },
        { day: "Fri", count: dayOfWeekCounts["Fri"] },
        { day: "Sat", count: dayOfWeekCounts["Sat"] },
        { day: "Sun", count: dayOfWeekCounts["Sun"] },
      ]);

      // Returning vs new students
      const studentRedemptionCounts: { [key: string]: number } = {};
      redemptions?.forEach((r) => {
        studentRedemptionCounts[r.student_user_id] = (studentRedemptionCounts[r.student_user_id] || 0) + 1;
      });
      const repeatCount = Object.values(studentRedemptionCounts).filter(count => count >= 2).length;
      setRepeatStudents(repeatCount);
      setRepeatPercentage(uniqueStudentIds.size > 0 ? (repeatCount / uniqueStudentIds.size) * 100 : 0);

      // Deal performance
      const { data: deals, error: dealsError } = await supabase
        .from("deal")
        .select("id, title, status, category, is_boosted")
        .eq("business_id", business.id);

      if (dealsError) throw dealsError;

      const dealPerf: DealPerformance[] = deals?.map((deal) => {
        const dealRedemptions = redemptions?.filter((r) => r.deal_id === deal.id) || [];
        const uniqueStudentsForDeal = new Set(dealRedemptions.map((r) => r.student_user_id));
        
        let estRevenue = 0;
        let estDiscount = 0;
        if (business.avg_ticket_value) {
          estRevenue = dealRedemptions.length * business.avg_ticket_value;
          if (business.avg_discount_percent) {
            estDiscount = dealRedemptions.length * business.avg_ticket_value * (business.avg_discount_percent / 100);
          }
        }

        return {
          id: deal.id,
          title: deal.title,
          status: deal.status,
          category: deal.category,
          redemption_count: dealRedemptions.length,
          unique_students: uniqueStudentsForDeal.size,
          estimated_revenue: estRevenue,
          estimated_discount: estDiscount,
          is_boosted: deal.is_boosted,
        };
      }) || [];

      setDealPerformance(dealPerf.sort((a, b) => b.redemption_count - a.redemption_count));

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading insights",
        description: error.message,
      });
    }
  };

  const getTimeRangeLabel = () => {
    switch (timeRange) {
      case "7d": return "Last 7 days";
      case "30d": return "Last 30 days";
      case "90d": return "Last 90 days";
      case "all": return "All time";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">ROI & Insights</h1>
          <p className="text-muted-foreground">Track your Youngberry performance</p>
        </div>
        <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
          <TabsList>
            <TabsTrigger value="7d">7 days</TabsTrigger>
            <TabsTrigger value="30d">30 days</TabsTrigger>
            <TabsTrigger value="90d">90 days</TabsTrigger>
            <TabsTrigger value="all">All time</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Top row KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Redemptions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRedemptions}</div>
            <p className="text-xs text-muted-foreground">{getTimeRangeLabel()}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uniqueStudents}</div>
            <p className="text-xs text-muted-foreground">Students reached</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Deals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeDeals}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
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
            <p className="text-xs text-muted-foreground">From Youngberry</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estimated Discount Given</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {business.avg_ticket_value && business.avg_discount_percent ? `£${estimatedDiscount.toFixed(2)}` : "—"}
            </div>
            <p className="text-xs text-muted-foreground">Total savings to students</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROI</CardTitle>
            <PercentIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {roi !== null ? `${roi > 0 ? '+' : ''}${roi.toFixed(1)}%` : "—"}
            </div>
            <p className="text-xs text-muted-foreground">Return on investment</p>
          </CardContent>
        </Card>
      </div>

      {!business.avg_ticket_value && (
        <Card className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="pt-6">
            <p className="text-sm">
              💡 <strong>Set your average ticket value and discount percentage</strong> in Settings to see estimated revenue and ROI.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Returning students */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            <CardTitle>Customer Retention</CardTitle>
          </div>
          <CardDescription>Students who returned for more deals</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold">{repeatStudents} of {uniqueStudents}</div>
              <p className="text-sm text-muted-foreground mt-1">
                {repeatPercentage.toFixed(1)}% of students came back at least once
              </p>
            </div>
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-lg font-bold text-primary">{repeatPercentage.toFixed(0)}%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Redemptions Over Time */}
        <Card>
          <CardHeader>
            <CardTitle>Redemptions Over Time</CardTitle>
            <CardDescription>{getTimeRangeLabel()}</CardDescription>
          </CardHeader>
          <CardContent>
            {redemptionsByDay.length === 0 ? (
              <p className="text-sm text-muted-foreground">No redemptions in this period</p>
            ) : (
              <div className="space-y-2">
                {redemptionsByDay.map((day) => (
                  <div key={day.date} className="flex items-center justify-between">
                    <span className="text-sm">
                      {new Date(day.date).toLocaleDateString("en-GB", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-secondary h-4 rounded-full overflow-hidden">
                        <div
                          className="bg-primary h-full"
                          style={{
                            width: `${(day.count / Math.max(...redemptionsByDay.map((d) => d.count))) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm font-medium w-8 text-right">{day.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Day of week pattern */}
        <Card>
          <CardHeader>
            <CardTitle>Busiest Days</CardTitle>
            <CardDescription>Redemptions by day of week</CardDescription>
          </CardHeader>
          <CardContent>
            {redemptionsByDayOfWeek.every(d => d.count === 0) ? (
              <p className="text-sm text-muted-foreground">No redemptions in this period</p>
            ) : (
              <div className="space-y-2">
                {redemptionsByDayOfWeek.map((day) => {
                  const maxCount = Math.max(...redemptionsByDayOfWeek.map((d) => d.count));
                  return (
                    <div key={day.day} className="flex items-center justify-between">
                      <span className="text-sm font-medium w-12">{day.day}</span>
                      <div className="flex items-center gap-2 flex-1">
                        <div className="flex-1 bg-secondary h-4 rounded-full overflow-hidden">
                          <div
                            className="bg-primary h-full"
                            style={{
                              width: maxCount > 0 ? `${(day.count / maxCount) * 100}%` : '0%',
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium w-8 text-right">{day.count}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Deal performance table */}
      <Card>
        <CardHeader>
          <CardTitle>Deal Performance</CardTitle>
          <CardDescription>Performance metrics for all your deals</CardDescription>
        </CardHeader>
        <CardContent>
          {dealPerformance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No deals yet</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Deal</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Redemptions</TableHead>
                    <TableHead className="text-right">Students</TableHead>
                    {business.avg_ticket_value && (
                      <>
                        <TableHead className="text-right">Revenue</TableHead>
                        {business.avg_discount_percent && (
                          <TableHead className="text-right">Discount Given</TableHead>
                        )}
                      </>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dealPerformance.map((deal) => (
                    <TableRow key={deal.id}>
                      <TableCell className="font-medium max-w-[200px]">
                        <div className="flex items-center gap-2">
                          {deal.title}
                          {deal.is_boosted && (
                            <Badge variant="secondary" className="text-xs">Boosted</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={deal.status === "active" ? "default" : "secondary"}>
                          {deal.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{deal.category}</TableCell>
                      <TableCell className="text-right font-medium">{deal.redemption_count}</TableCell>
                      <TableCell className="text-right">{deal.unique_students}</TableCell>
                      {business.avg_ticket_value && (
                        <>
                          <TableCell className="text-right">£{deal.estimated_revenue.toFixed(2)}</TableCell>
                          {business.avg_discount_percent && (
                            <TableCell className="text-right text-muted-foreground">
                              £{deal.estimated_discount.toFixed(2)}
                            </TableCell>
                          )}
                        </>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deal Calculator */}
      <DealCalculator />
    </div>
  );
}
