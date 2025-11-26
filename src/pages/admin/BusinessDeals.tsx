import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";

interface Deal {
  id: string;
  title: string;
  category: string;
  status: string;
  view_count: number;
  redemption_count: number;
  discount_percent: number | null;
  discount_amount: number | null;
  created_at: string;
}

interface Business {
  id: string;
  name: string;
}

export default function AdminBusinessDeals() {
  const { id } = useParams<{ id: string }>();
  const [business, setBusiness] = useState<Business | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  const loadData = async () => {
    try {
      // Fetch business details
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id, name")
        .eq("id", id)
        .single();

      if (businessError) throw businessError;
      setBusiness(businessData);

      // Fetch deals for this business
      const { data: dealsData, error: dealsError } = await supabase
        .from("deal")
        .select("*")
        .eq("business_id", id)
        .order("created_at", { ascending: false });

      if (dealsError) throw dealsError;
      setDeals(dealsData || []);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default">Active</Badge>;
      case "paused":
        return <Badge variant="secondary">Paused</Badge>;
      case "expired":
        return <Badge variant="outline">Expired</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getDiscountDisplay = (deal: Deal) => {
    if (deal.discount_amount) {
      return `£${deal.discount_amount.toFixed(2)} off`;
    } else if (deal.discount_percent) {
      return `${deal.discount_percent}% off`;
    }
    return "—";
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/businesses">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Businesses
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">
              {business?.name || "Business"} - Deals
            </h1>
            <p className="text-muted-foreground">
              View and manage all deals for this business
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Deals ({deals.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-center py-8">Loading deals...</p>
            ) : deals.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No deals created yet for this business
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Views</TableHead>
                    <TableHead>Redemptions</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deals.map((deal) => (
                    <TableRow key={deal.id}>
                      <TableCell className="font-medium">{deal.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{deal.category}</Badge>
                      </TableCell>
                      <TableCell>{getDiscountDisplay(deal)}</TableCell>
                      <TableCell>{deal.view_count}</TableCell>
                      <TableCell>{deal.redemption_count}</TableCell>
                      <TableCell>{getStatusBadge(deal.status)}</TableCell>
                      <TableCell>
                        {new Date(deal.created_at).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
