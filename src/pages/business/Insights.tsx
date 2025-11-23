import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Users, Zap, Target } from "lucide-react";

interface Business {
  id: string;
  name: string;
}

interface DealPerformance {
  id: string;
  title: string;
  redemption_count: number;
  view_count: number;
}

interface RedemptionByDay {
  date: string;
  count: number;
}

export default function BusinessInsights() {
  const { business } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();
  
  // KPIs
  const [totalRedemptions, setTotalRedemptions] = useState(0);
  const [redemptionsLast30Days, setRedemptionsLast30Days] = useState(0);
  const [uniqueStudents, setUniqueStudents] = useState(0);
  const [activeDeals, setActiveDeals] = useState(0);
  
  // Charts
  const [redemptionsByDay, setRedemptionsByDay] = useState<RedemptionByDay[]>([]);
  const [topDeals, setTopDeals] = useState<DealPerformance[]>([]);

  useEffect(() => {
    if (business) {
      loadInsights();
    }
  }, [business]);

  const loadInsights = async () => {
    try {
      // Get all redemptions for this business
      const { data: allRedemptions, error: redemptionsError } = await supabase
        .from("redemption")
        .select("id, redeemed_at, student_user_id")
        .eq("business_id", business.id);

      if (redemptionsError) throw redemptionsError;

      // Total redemptions
      setTotalRedemptions(allRedemptions?.length || 0);

      // Redemptions last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentRedemptions = allRedemptions?.filter(
        (r) => new Date(r.redeemed_at) >= thirtyDaysAgo
      ) || [];
      setRedemptionsLast30Days(recentRedemptions.length);

      // Unique students
      const uniqueStudentIds = new Set(allRedemptions?.map((r) => r.student_user_id));
      setUniqueStudents(uniqueStudentIds.size);

      // Active deals
      const { count: activeCount, error: activeError } = await supabase
        .from("deal")
        .select("*", { count: "exact", head: true })
        .eq("business_id", business.id)
        .eq("status", "active");

      if (activeError) throw activeError;
      setActiveDeals(activeCount || 0);

      // Redemptions by day (last 30 days)
      const dailyCounts: { [key: string]: number } = {};
      recentRedemptions.forEach((r) => {
        const date = new Date(r.redeemed_at).toISOString().split("T")[0];
        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
      });
      
      const chartData = Object.entries(dailyCounts)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));
      setRedemptionsByDay(chartData);

      // Top performing deals
      const { data: dealsData, error: dealsError } = await supabase
        .from("deal")
        .select("id, title, redemption_count, view_count")
        .eq("business_id", business.id)
        .order("redemption_count", { ascending: false })
        .limit(5);

      if (dealsError) throw dealsError;
      setTopDeals(dealsData || []);

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading insights",
        description: error.message,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Insights</h1>
        <p className="text-muted-foreground">Analytics for your business</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Redemptions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRedemptions}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last 30 Days</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{redemptionsLast30Days}</div>
            <p className="text-xs text-muted-foreground">Recent redemptions</p>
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
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Redemptions Over Time */}
        <Card>
          <CardHeader>
            <CardTitle>Redemptions Over Time</CardTitle>
            <CardDescription>Last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            {redemptionsByDay.length === 0 ? (
              <p className="text-sm text-muted-foreground">No redemptions in the last 30 days</p>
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

        {/* Top Performing Deals */}
        <Card>
          <CardHeader>
            <CardTitle>Top Performing Deals</CardTitle>
            <CardDescription>By redemptions</CardDescription>
          </CardHeader>
          <CardContent>
            {topDeals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No deals yet</p>
            ) : (
              <div className="space-y-4">
                {topDeals.map((deal) => {
                  const conversionRate =
                    deal.view_count > 0
                      ? ((deal.redemption_count / deal.view_count) * 100).toFixed(1)
                      : "0.0";
                  
                  return (
                    <div key={deal.id} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{deal.title}</span>
                        <span className="text-sm text-muted-foreground">
                          {deal.redemption_count} redemptions
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{deal.view_count} views</span>
                        <span>•</span>
                        <span>{conversionRate}% conversion</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
