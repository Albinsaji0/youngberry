import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface Business {
  id: string;
  name: string;
}

interface Deal {
  id: string;
  title: string;
  category: string;
  is_boosted: boolean;
}

export default function BusinessDashboard() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadBusinessData();
  }, []);

  const loadBusinessData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: businessData } = await supabase
      .from("business")
      .select("*")
      .eq("owner_user_id", user.id)
      .single();

    if (businessData) {
      setBusiness(businessData);

      const { data: dealsData } = await supabase
        .from("deal")
        .select("*")
        .eq("business_id", businessData.id);

      if (dealsData) setDeals(dealsData);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({ title: "Logged out successfully" });
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Business Dashboard</h1>
            {business && <p className="text-muted-foreground">{business.name}</p>}
          </div>
          <Button onClick={handleLogout} variant="outline">
            Logout
          </Button>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Your Deals</CardTitle>
            <Button asChild>
              <Link to="/business/deals/new">Create New Deal</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {deals.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No deals yet</p>
            ) : (
              <div className="space-y-3">
                {deals.map((deal) => (
                  <Card key={deal.id}>
                    <CardContent className="p-4 flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold">{deal.title}</h3>
                        <p className="text-sm text-muted-foreground">{deal.category}</p>
                      </div>
                      {deal.is_boosted && <Badge>Boosted</Badge>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
