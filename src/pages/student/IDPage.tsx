import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Receipt, TrendingUp, User, Mail, GraduationCap, PoundSterling, Sparkles } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/ui/empty-state";

interface Redemption {
  id: string;
  redeemed_at: string;
  deal: {
    title: string;
    category: string;
    discount_percent: number | null;
    discount_amount: number | null;
    average_order_value: number | null;
  };
  business: {
    name: string;
    city: string | null;
    avg_ticket_value: number | null;
    avg_discount_percent: number | null;
  };
  _estimatedSavings?: number;
}

interface UserProfile {
  email: string;
}

interface CategorySavings {
  category: string;
  savings: number;
}

export default function StudentIDPage() {
  const navigate = useNavigate();
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch user profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("email")
        .eq("user_id", user.id)
        .single();

      setProfile(profileData || { email: user.email || "" });

      // Fetch redemptions with deal and business data
      const { data, error } = await supabase
        .from("redemption")
        .select(`
          id,
          redeemed_at,
          deal:deal_id (
            title,
            category,
            discount_percent,
            discount_amount,
            average_order_value
          ),
          business:business_id (
            name,
            city,
            avg_ticket_value,
            avg_discount_percent
          )
        `)
        .eq("student_user_id", user.id)
        .order("redeemed_at", { ascending: false });

      if (error) throw error;

      // Calculate estimated savings for each redemption
      const redemptionsWithSavings = data?.map((r) => {
        let estimatedSavings = 0;
        
        // Use deal-specific values first, fallback to business averages
        const orderValue = r.deal?.average_order_value || r.business?.avg_ticket_value || 10;
        
        if (r.deal?.discount_amount) {
          // Fixed discount
          estimatedSavings = r.deal.discount_amount;
        } else if (r.deal?.discount_percent) {
          // Percentage discount
          estimatedSavings = orderValue * (r.deal.discount_percent / 100);
        } else if (r.business?.avg_discount_percent) {
          // Fallback to business average
          estimatedSavings = orderValue * (r.business.avg_discount_percent / 100);
        }
        
        return { ...r, _estimatedSavings: estimatedSavings };
      }) || [];

      setRedemptions(redemptionsWithSavings);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Couldn't load your history. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const thisMonthRedemptions = redemptions.filter((r) => {
    const date = new Date(r.redeemed_at);
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
  });

  const totalRedemptions = redemptions.length;
  const thisMonthCount = thisMonthRedemptions.length;

  // Calculate savings
  const thisMonthSavings = thisMonthRedemptions.reduce((sum, r) => sum + (r._estimatedSavings || 0), 0);
  const totalSavings = redemptions.reduce((sum, r) => sum + (r._estimatedSavings || 0), 0);

  // Active streak (months with at least one redemption)
  const monthsWithRedemptions = new Set(
    redemptions.map((r) => {
      const date = new Date(r.redeemed_at);
      return `${date.getFullYear()}-${date.getMonth()}`;
    })
  );
  const activeMonths = monthsWithRedemptions.size;

  // Category breakdown
  const categorySavingsMap: { [key: string]: number } = {};
  redemptions.forEach((r) => {
    const category = r.deal.category;
    categorySavingsMap[category] = (categorySavingsMap[category] || 0) + (r._estimatedSavings || 0);
  });
  const topCategories: CategorySavings[] = Object.entries(categorySavingsMap)
    .map(([category, savings]) => ({ category, savings }))
    .sort((a, b) => b.savings - a.savings)
    .slice(0, 3);

  // Group redemptions by month
  const redemptionsByMonth: { [key: string]: Redemption[] } = {};
  redemptions.forEach((r) => {
    const date = new Date(r.redeemed_at);
    const monthKey = date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    if (!redemptionsByMonth[monthKey]) {
      redemptionsByMonth[monthKey] = [];
    }
    redemptionsByMonth[monthKey].push(r);
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Your Youngberry Stats</h1>
          <p className="text-muted-foreground">See how much you've saved as a student</p>
        </div>

        {/* Student ID Card */}
        <Card className="mb-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Student ID
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span>{profile?.email || "Loading..."}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="gap-1">
                <GraduationCap className="h-3 w-3" />
                Verified Student
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Savings Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-5 w-5" />
                This Month
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <p className="text-3xl font-bold">{thisMonthCount}</p>
                <p className="text-xs text-muted-foreground">deals redeemed</p>
              </div>
              {thisMonthSavings > 0 && (
                <div className="pt-2 border-t">
                  <div className="flex items-center gap-1">
                    <PoundSterling className="h-4 w-4 text-primary" />
                    <span className="text-2xl font-bold text-primary">
                      {thisMonthSavings.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">estimated savings</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-5 w-5" />
                All Time
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <p className="text-3xl font-bold">{totalRedemptions}</p>
                <p className="text-xs text-muted-foreground">deals redeemed</p>
              </div>
              {totalSavings > 0 && (
                <div className="pt-2 border-t">
                  <div className="flex items-center gap-1">
                    <PoundSterling className="h-4 w-4 text-primary" />
                    <span className="text-2xl font-bold text-primary">
                      {totalSavings.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">total saved</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Active streak */}
        {activeMonths > 0 && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active for</p>
                  <p className="text-2xl font-bold">{activeMonths} {activeMonths === 1 ? 'month' : 'months'}</p>
                </div>
                <div className="text-4xl">🔥</div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Category breakdown */}
        {topCategories.length > 0 && topCategories.some(c => c.savings > 0) && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Where You Saved the Most</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topCategories.filter(c => c.savings > 0).map((cat, index) => (
                  <div key={cat.category} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}</span>
                      <span className="font-medium">{cat.category}</span>
                    </div>
                    <span className="text-primary font-semibold">£{cat.savings.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Redemption History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Redemption History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-20 bg-muted rounded"></div>
                  </div>
                ))}
              </div>
            ) : redemptions.length === 0 ? (
              <EmptyState
                icon={<Receipt className="h-12 w-12" />}
                title="You haven't redeemed any offers yet"
                description="Find a deal and redeem it to start saving and see your redemption history here."
                action={{
                  label: "Find Deals",
                  onClick: () => navigate("/student/home"),
                }}
              />
            ) : (
              <div className="space-y-6">
                {Object.entries(redemptionsByMonth).map(([monthKey, monthRedemptions]) => (
                  <div key={monthKey}>
                    <h3 className="text-sm font-semibold text-muted-foreground mb-3 sticky top-0 bg-background py-2">
                      {monthKey}
                    </h3>
                    <div className="space-y-3">
                      {monthRedemptions.map((redemption, index) => (
                        <div key={redemption.id}>
                          {index > 0 && <Separator className="my-3" />}
                          <div className="flex justify-between items-start gap-4">
                            <div className="flex-1">
                              <h3 className="font-semibold mb-1">{redemption.deal.title}</h3>
                              <p className="text-sm text-muted-foreground mb-2">
                                {redemption.business.name}
                                {redemption.business.city && ` • ${redemption.business.city}`}
                              </p>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="secondary" className="text-xs">
                                  {redemption.deal.category}
                                </Badge>
                                {redemption._estimatedSavings && redemption._estimatedSavings > 0 ? (
                                  <span className="text-xs text-primary font-semibold">
                                    You saved £{redemption._estimatedSavings.toFixed(2)}
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    —
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-muted-foreground">
                                {new Date(redemption.redeemed_at).toLocaleDateString("en-GB", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(redemption.redeemed_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
}
