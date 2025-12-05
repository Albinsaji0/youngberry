import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Ticket, MapPin, Award, Gift } from "lucide-react";
import { createRedemption, claimReward } from "@/lib/redemption";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  const [rewardDialogOpen, setRewardDialogOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<LoyaltyCard | null>(null);
  const [redeeming, setRedeeming] = useState(false);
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

      // Get stamp wallets with business details
      const { data: walletData, error: walletError } = await supabase
        .from("stamp_wallet")
        .select(`
          business_id,
          stamps_earned,
          business:business_id (
            name,
            postcode_area,
            city,
            loyalty_stamps_required,
            loyalty_reward_description
          )
        `)
        .eq("user_id", user.id);

      if (walletError) throw walletError;

      // Get first deal for each business (for test stamp functionality)
      const businessIds = walletData?.map((l: any) => l.business_id) || [];
      const { data: dealsData } = await supabase
        .from("deal")
        .select("id, business_id")
        .in("business_id", businessIds.length > 0 ? businessIds : ['no-match']);

      const firstDealMap = new Map();
      dealsData?.forEach((deal: any) => {
        if (!firstDealMap.has(deal.business_id)) {
          firstDealMap.set(deal.business_id, deal.id);
        }
      });

      const cards: LoyaltyCard[] = walletData?.map((item: any) => ({
        business_id: item.business_id,
        business_name: item.business?.name || "Unknown Business",
        business_area: `${item.business?.city || ""} ${item.business?.postcode_area || ""}`.trim() || "Unknown Area",
        stamps_count: item.stamps_earned,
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
      const result = await createRedemption({
        dealId: dealId,
        businessId: businessId,
        channel: 'manual',
        billAmount: null,
        discountAmount: null,
      });

      if (!result.success) {
        return;
      }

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

  const handleCollectReward = (card: LoyaltyCard) => {
    setSelectedCard(card);
    setRewardDialogOpen(true);
  };

  const confirmCollectReward = async () => {
    if (!selectedCard || !user) return;

    setRedeeming(true);
    try {
      const result = await claimReward(selectedCard.business_id, selectedCard.stamps_required);

      if (!result.success) {
        throw new Error(result.error || "Failed to claim reward");
      }

      toast({
        title: "Reward collected!",
        description: "Show this screen to staff to claim your reward.",
      });

      // Refresh data to show updated stamps
      await loadData();
      setRewardDialogOpen(false);
      setSelectedCard(null);
    } catch (error: any) {
      console.error("Error collecting reward:", error);
      toast({
        variant: "destructive",
        title: "Error collecting reward",
        description: error.message || "Failed to collect reward. Please try again.",
      });
    } finally {
      setRedeeming(false);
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

                  {card.stamps_count < card.stamps_required && (
                    <p className="text-sm text-muted-foreground">
                      You need {card.stamps_required - card.stamps_count} more stamp{card.stamps_required - card.stamps_count !== 1 ? 's' : ''} to get your reward.
                    </p>
                  )}

                  {card.stamps_count >= card.stamps_required && (
                    <Button
                      className="w-full"
                      onClick={() => handleCollectReward(card)}
                    >
                      <Gift className="h-4 w-4 mr-2" />
                      Collect your reward
                    </Button>
                  )}
                  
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

      {/* Reward Collection Confirmation Dialog */}
      <AlertDialog open={rewardDialogOpen} onOpenChange={setRewardDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Collect your reward at {selectedCard?.business_name}?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                You have <strong>{selectedCard?.stamps_count} / {selectedCard?.stamps_required}</strong> stamps.
              </p>
              {selectedCard?.reward_description && (
                <p className="flex items-center gap-2">
                  <Award className="h-4 w-4" />
                  <strong>Reward:</strong> {selectedCard.reward_description}
                </p>
              )}
              <p className="text-sm">
                Once you collect this reward, your stamp count will be reduced by {selectedCard?.stamps_required}. 
                Show this screen to staff to claim it.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={redeeming}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmCollectReward} disabled={redeeming}>
              {redeeming ? "Collecting..." : "Confirm and collect"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
