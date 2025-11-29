import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Ticket, MapPin, Award } from "lucide-react";

interface LoyaltyCard {
  business_id: string;
  business_name: string;
  business_area: string;
  stamps_count: number;
  stamps_required: number;
  reward_description: string | null;
  first_deal_id: string | null;
}

export default function CustomerHome() {
  const [loyaltyCards, setLoyaltyCards] = useState<LoyaltyCard[]>([]);
  const [availableBusinesses, setAvailableBusinesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      setUser(user);

      // Get loyalty progress with business details
      const { data: loyaltyData, error: loyaltyError } = await supabase
        .from("loyalty_progress")
        .select(`
          business_id,
          stamps_count,
          business:business_id (
            name,
            postcode_area,
            city,
            loyalty_stamps_required,
            loyalty_reward_description
          )
        `)
        .eq("student_user_id", user.id);

      if (loyaltyError) throw loyaltyError;

      // Get first deal for each business (for test stamp functionality)
      const businessIds = loyaltyData?.map((l: any) => l.business_id) || [];
      const { data: dealsData } = await supabase
        .from("deal")
        .select("id, business_id")
        .in("business_id", businessIds);

      const firstDealMap = new Map();
      dealsData?.forEach((deal: any) => {
        if (!firstDealMap.has(deal.business_id)) {
          firstDealMap.set(deal.business_id, deal.id);
        }
      });

      const cards: LoyaltyCard[] = loyaltyData?.map((item: any) => ({
        business_id: item.business_id,
        business_name: item.business?.name || "Unknown Business",
        business_area: `${item.business?.city || ""} ${item.business?.postcode_area || ""}`.trim() || "Unknown Area",
        stamps_count: item.stamps_count,
        stamps_required: item.business?.loyalty_stamps_required || 10,
        reward_description: item.business?.loyalty_reward_description,
        first_deal_id: firstDealMap.get(item.business_id) || null,
      })) || [];

      setLoyaltyCards(cards);

      // Get businesses with loyalty enabled that user hasn't started with yet
      const { data: businessesData } = await supabase
        .from("business")
        .select("id, name, postcode_area, city, loyalty_stamps_required, loyalty_reward_description")
        .eq("loyalty_enabled", true)
        .not("id", "in", `(${businessIds.join(",") || "''"})`)
        .limit(10);

      setAvailableBusinesses(businessesData || []);
    } catch (error: any) {
      console.error("Error loading data:", error);
      toast({
        variant: "destructive",
        title: "Error loading data",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTestStamp = async (businessId: string, dealId: string | null) => {
    if (!user) return;

    if (!dealId) {
      toast({
        variant: "destructive",
        title: "Cannot add stamp",
        description: "This business has no deals yet, so we can't record a stamp.",
      });
      return;
    }

    try {
      const { error } = await supabase.from("redemption").insert({
        business_id: businessId,
        deal_id: dealId,
        student_user_id: user.id,
      });

      if (error) throw error;

      toast({
        title: "Stamp added!",
        description: "Your loyalty card has been updated (testing).",
      });

      // Refresh data
      await loadData();
    } catch (error: any) {
      console.error("Error adding stamp:", error);
      toast({
        variant: "destructive",
        title: "Error adding stamp",
        description: error.message,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center py-6">
          <h1 className="text-3xl font-bold text-primary mb-2">My Loyalty Cards</h1>
          <p className="text-muted-foreground">Collect stamps and earn rewards</p>
        </div>

        {/* Active Loyalty Cards */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Ticket className="h-5 w-5" />
            Active Cards
          </h2>
          
          {loyaltyCards.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Award className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">
                  No loyalty cards yet. Start collecting stamps by visiting participating businesses!
                </p>
              </CardContent>
            </Card>
          ) : (
            loyaltyCards.map((card) => (
              <Card key={card.business_id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{card.business_name}</span>
                    <span className="text-sm font-normal text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {card.business_area}
                    </span>
                  </CardTitle>
                  {card.reward_description && (
                    <CardDescription className="flex items-center gap-2">
                      <Award className="h-4 w-4" />
                      Reward: {card.reward_description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">
                        Stamps: {card.stamps_count} / {card.stamps_required}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {Math.round((card.stamps_count / card.stamps_required) * 100)}%
                      </span>
                    </div>
                    <Progress 
                      value={(card.stamps_count / card.stamps_required) * 100} 
                      className="h-2"
                    />
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTestStamp(card.business_id, card.first_deal_id)}
                    disabled={!card.first_deal_id}
                  >
                    Add test stamp (testing only)
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Available Businesses */}
        {availableBusinesses.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Businesses with Loyalty</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {availableBusinesses.map((business) => (
                <Card key={business.id}>
                  <CardHeader>
                    <CardTitle className="text-lg">{business.name}</CardTitle>
                    <CardDescription className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {business.city || ""} {business.postcode_area || ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      0 / {business.loyalty_stamps_required} stamps
                    </p>
                    {business.loyalty_reward_description && (
                      <p className="text-sm mt-2 flex items-center gap-2">
                        <Award className="h-4 w-4" />
                        {business.loyalty_reward_description}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
