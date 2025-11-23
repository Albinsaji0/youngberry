import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Zap } from "lucide-react";

interface Business {
  id: string;
  boost_credits: number;
}

interface BoostTransaction {
  id: string;
  type: string;
  credits: number;
  amount_paid: number | null;
  currency: string;
  created_at: string;
  related_deal_id: string | null;
  deal?: {
    title: string;
  } | null;
}

export default function Boosts() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [transactions, setTransactions] = useState<BoostTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadBusinessAndTransactions();
  }, []);

  const loadBusinessAndTransactions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load business
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id, boost_credits")
        .eq("owner_user_id", user.id)
        .single();

      if (businessError) throw businessError;
      setBusiness(businessData);

      // Load transactions
      const { data: transactionsData, error: transactionsError } = await supabase
        .from("boost_transaction")
        .select(`
          *,
          deal:related_deal_id(title)
        `)
        .eq("business_id", businessData.id)
        .order("created_at", { ascending: false });

      if (transactionsError) throw transactionsError;
      setTransactions(transactionsData || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading data",
        description: error.message,
      });
    }
  };

  const handleAddTestCredits = async (amount: number) => {
    if (!business) return;
    setLoading(true);

    try {
      // Update business credits
      const { error: updateError } = await supabase
        .from("business")
        .update({ boost_credits: business.boost_credits + amount })
        .eq("id", business.id);

      if (updateError) throw updateError;

      // Insert transaction
      const { error: insertError } = await supabase
        .from("boost_transaction")
        .insert({
          business_id: business.id,
          type: "purchase",
          credits: amount,
          amount_paid: 0,
          currency: "GBP",
        });

      if (insertError) throw insertError;

      toast({
        title: "Credits added",
        description: `${amount} Boost credits added to your account.`,
      });

      await loadBusinessAndTransactions();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error adding credits",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Boost Credits: {business?.boost_credits || 0}
          </CardTitle>
          <CardDescription>
            Each Boost promotes one deal to the top of student feeds for 24 hours.
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Buy Boost Credits (DEV only for now)</CardTitle>
          <CardDescription>
            Test buttons to add credits. Real payment integration coming soon.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button
            onClick={() => handleAddTestCredits(5)}
            disabled={loading}
            variant="outline"
          >
            Add 5 test Boosts (dev only)
          </Button>
          <Button
            onClick={() => handleAddTestCredits(10)}
            disabled={loading}
            variant="outline"
          >
            Add 10 test Boosts (dev only)
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Boost History</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No transactions yet</p>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-5 gap-4 pb-2 border-b font-medium text-sm">
                <div>Date</div>
                <div>Type</div>
                <div>Credits</div>
                <div>Amount Paid</div>
                <div>Deal</div>
              </div>
              {transactions.map((tx) => (
                <div key={tx.id} className="grid grid-cols-5 gap-4 py-2 border-b text-sm">
                  <div>{new Date(tx.created_at).toLocaleDateString()}</div>
                  <div className="capitalize">{tx.type}</div>
                  <div className={tx.credits > 0 ? "text-green-600" : "text-red-600"}>
                    {tx.credits > 0 ? "+" : ""}{tx.credits}
                  </div>
                  <div>
                    {tx.amount_paid !== null ? `£${tx.amount_paid.toFixed(2)}` : "-"}
                  </div>
                  <div className="truncate">
                    {tx.deal?.title || "-"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
