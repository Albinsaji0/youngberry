import { BottomNav } from "@/components/student/BottomNav";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Receipt, TrendingUp, User, Mail, GraduationCap } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Redemption {
  id: string;
  redeemed_at: string;
  deal: {
    title: string;
    category: string;
  };
  business: {
    name: string;
    city: string | null;
  };
}

interface UserProfile {
  email: string;
}

export default function StudentIDPage() {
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

      // Fetch redemptions
      const { data, error } = await supabase
        .from("redemption")
        .select(`
          id,
          redeemed_at,
          deal:deal_id (
            title,
            category
          ),
          business:business_id (
            name,
            city
          )
        `)
        .eq("student_user_id", user.id)
        .order("redeemed_at", { ascending: false });

      if (error) throw error;
      setRedemptions(data || []);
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

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">Your ID & History</h1>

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
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Your Savings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground mb-1">This Month</p>
                <p className="text-2xl font-bold">{thisMonthCount}</p>
                <p className="text-xs text-muted-foreground">deals redeemed</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground mb-1">All Time</p>
                <p className="text-2xl font-bold">{totalRedemptions}</p>
                <p className="text-xs text-muted-foreground">deals redeemed</p>
              </div>
            </div>
          </CardContent>
        </Card>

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
              <div className="text-center py-8 text-muted-foreground">
                <p>You haven't redeemed any deals yet.</p>
                <p className="text-sm mt-2">Explore the home tab to find your first deal.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {redemptions.map((redemption, index) => (
                  <div key={redemption.id}>
                    {index > 0 && <Separator className="my-3" />}
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold mb-1">{redemption.deal.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          {redemption.business.name}
                          {redemption.business.city && ` • ${redemption.business.city}`}
                        </p>
                        <Badge variant="secondary" className="text-xs">
                          {redemption.deal.category}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          {new Date(redemption.redeemed_at).toLocaleDateString()}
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
            )}
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
}
