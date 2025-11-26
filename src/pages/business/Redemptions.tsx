import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, QrCode, CheckCircle2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

interface Business {
  id: string;
  name: string;
}

interface Redemption {
  id: string;
  created_at: string;
  redeemed_at: string;
  deal: {
    title: string;
    category: string;
    discount_percent: number | null;
    discount_amount: number | null;
  };
  student_user_id: string;
}

export default function BusinessRedemptions() {
  const { business } = useOutletContext<{ business: Business }>();
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [filteredRedemptions, setFilteredRedemptions] = useState<Redemption[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    today: 0,
    thisWeek: 0,
    thisMonth: 0,
  });

  useEffect(() => {
    if (business) {
      loadRedemptions();
    }
  }, [business]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      setFilteredRedemptions(
        redemptions.filter(r => 
          r.deal.title.toLowerCase().includes(query) ||
          r.deal.category.toLowerCase().includes(query)
        )
      );
    } else {
      setFilteredRedemptions(redemptions);
    }
  }, [searchQuery, redemptions]);

  const loadRedemptions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("redemption")
        .select(`
          *,
          deal:deal_id (
            title,
            category,
            discount_percent,
            discount_amount
          )
        `)
        .eq("business_id", business.id)
        .order("redeemed_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      setRedemptions(data || []);
      setFilteredRedemptions(data || []);

      // Calculate stats
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const todayCount = (data || []).filter(r => new Date(r.redeemed_at) >= today).length;
      const weekCount = (data || []).filter(r => new Date(r.redeemed_at) >= weekAgo).length;
      const monthCount = (data || []).filter(r => new Date(r.redeemed_at) >= monthStart).length;

      setStats({
        today: todayCount,
        thisWeek: weekCount,
        thisMonth: monthCount,
      });
    } catch (error) {
      console.error("Error loading redemptions:", error);
    } finally {
      setLoading(false);
    }
  };

  const getDiscountText = (redemption: Redemption) => {
    const { deal } = redemption;
    if (deal.discount_amount) {
      return `£${deal.discount_amount} off`;
    } else if (deal.discount_percent) {
      return `${deal.discount_percent}% off`;
    }
    return "—";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Redemptions</h1>
        <p className="text-muted-foreground">Monitor student deal redemptions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.today}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last 7 Days</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.thisWeek}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.thisMonth}</div>
          </CardContent>
        </Card>
      </div>

      {/* Staff Mode Info */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            Staff Redemption Mode
          </CardTitle>
          <CardDescription>
            Use this page behind the counter to monitor recent redemptions
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <p>
            Students will show you their Youngberry app when redeeming. You can verify the redemption
            happened by checking this list for recent entries.
          </p>
        </CardContent>
      </Card>

      {/* Redemptions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Redemptions</CardTitle>
          <CardDescription>Last 100 redemptions for {business.name}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by deal or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredRedemptions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No redemptions yet</p>
              <p className="text-sm mt-1">
                {searchQuery ? "Try a different search" : "Redemptions will appear here once students start using your deals"}
              </p>
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Deal</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Redeemed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRedemptions.map((redemption) => (
                    <TableRow key={redemption.id}>
                      <TableCell className="font-medium">
                        {redemption.deal.title}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{redemption.deal.category}</Badge>
                      </TableCell>
                      <TableCell>{getDiscountText(redemption)}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDistanceToNow(new Date(redemption.redeemed_at), { addSuffix: true })}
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