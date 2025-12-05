import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Users, Award } from "lucide-react";

interface Business {
  id: string;
  name: string;
  loyalty_enabled: boolean;
  loyalty_stamps_required: number;
  loyalty_reward_description: string | null;
  loyalty_max_stamps_per_day: number | null;
}

interface LoyaltyStats {
  active_participants: number;
  total_stamps: number;
}

const Loyalty = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [business, setBusiness] = useState<Business | null>(null);
  const [stats, setStats] = useState<LoyaltyStats>({ active_participants: 0, total_stamps: 0 });
  
  const [enabled, setEnabled] = useState(false);
  const [stampsRequired, setStampsRequired] = useState(10);
  const [rewardDescription, setRewardDescription] = useState("");
  const [maxStampsPerDay, setMaxStampsPerDay] = useState<number | null>(1);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      // Get business
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id, name, loyalty_enabled, loyalty_stamps_required, loyalty_reward_description, loyalty_max_stamps_per_day")
        .eq("owner_user_id", user.id)
        .single();

      if (businessError) throw businessError;
      
      setBusiness(businessData);
      setEnabled(businessData.loyalty_enabled);
      setStampsRequired(businessData.loyalty_stamps_required);
      setRewardDescription(businessData.loyalty_reward_description || "");
      setMaxStampsPerDay(businessData.loyalty_max_stamps_per_day);

      // Get stats from stamp_wallet
      const { data: walletData, error: walletError } = await supabase
        .from("stamp_wallet")
        .select("stamps_earned")
        .eq("business_id", businessData.id);

      if (walletError) throw walletError;

      const activeParticipants = walletData?.filter(w => w.stamps_earned > 0).length || 0;
      const totalStamps = walletData?.reduce((sum, w) => sum + w.stamps_earned, 0) || 0;

      setStats({ active_participants: activeParticipants, total_stamps: totalStamps });
    } catch (error: any) {
      console.error("Error loading loyalty data:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to load loyalty data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!business) return;

    if (stampsRequired < 1) {
      toast({
        title: "Invalid input",
        description: "Stamps required must be at least 1",
        variant: "destructive",
      });
      return;
    }

    if (maxStampsPerDay !== null && maxStampsPerDay < 1) {
      toast({
        title: "Invalid input",
        description: "Max stamps per day must be at least 1",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("business")
        .update({
          loyalty_enabled: enabled,
          loyalty_stamps_required: stampsRequired,
          loyalty_reward_description: rewardDescription || null,
          loyalty_max_stamps_per_day: maxStampsPerDay,
        })
        .eq("id", business.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Loyalty settings saved",
      });

      loadData();
    } catch (error: any) {
      console.error("Error saving loyalty settings:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save loyalty settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">No business found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Loyalty & Stamps</h1>
        <p className="text-muted-foreground mt-1">
          Reward your regular customers with a stamp card system
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Active Participants
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-bold">{stats.active_participants}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Students with at least 1 stamp
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Total Stamps Given
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-bold">{stats.total_stamps}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Across all customers
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Loyalty Program Settings</CardTitle>
          <CardDescription>
            Configure how your stamp card system works
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enable Loyalty Program</Label>
              <p className="text-sm text-muted-foreground">
                Students will earn stamps when they redeem offers
              </p>
            </div>
            <Switch
              checked={enabled}
              onCheckedChange={setEnabled}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stamps-required">Stamps Required for Reward</Label>
            <Input
              id="stamps-required"
              type="number"
              min="1"
              value={stampsRequired}
              onChange={(e) => setStampsRequired(parseInt(e.target.value) || 1)}
              disabled={!enabled}
            />
            <p className="text-sm text-muted-foreground">
              How many stamps are needed to earn a reward
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reward-description">Reward Description</Label>
            <Textarea
              id="reward-description"
              placeholder="e.g. Free burger up to £10"
              value={rewardDescription}
              onChange={(e) => setRewardDescription(e.target.value)}
              disabled={!enabled}
              rows={3}
            />
            <p className="text-sm text-muted-foreground">
              Describe what customers get when they collect enough stamps
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="max-stamps">Max Stamps Per Day</Label>
            <Input
              id="max-stamps"
              type="number"
              min="1"
              value={maxStampsPerDay || ""}
              onChange={(e) => setMaxStampsPerDay(e.target.value ? parseInt(e.target.value) : null)}
              placeholder="No limit"
              disabled={!enabled}
            />
            <p className="text-sm text-muted-foreground">
              Limit how many stamps a customer can earn per day (leave empty for no limit)
            </p>
          </div>

          <Button 
            onClick={handleSave} 
            disabled={saving}
            className="w-full"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default Loyalty;
