import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export type RedemptionChannel = 'manual' | 'qr' | 'code' | 'nfc' | 'online' | 'modal';

interface CreateRedemptionParams {
  dealId: string;
  businessId: string;
  channel: RedemptionChannel;
  billAmount?: number | null;
  discountAmount?: number | null;
}

interface CreateRedemptionResult {
  success: boolean;
  error?: string;
  stampsEarned?: number;
  redemptionId?: string;
}

/**
 * Creates a redemption record in the database and updates stamp_wallet if loyalty is enabled.
 * Use this helper for all redemption flows to ensure consistency.
 */
export async function createRedemption({
  dealId,
  businessId,
  channel,
  billAmount = null,
  discountAmount = null,
}: CreateRedemptionParams): Promise<CreateRedemptionResult> {
  try {
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      toast({
        title: "Not signed in",
        description: "Please log in to redeem this offer.",
        variant: "destructive",
      });
      return { success: false, error: "Not authenticated" };
    }

    // Insert redemption with all fields
    const { data: redemptionData, error: redemptionError } = await supabase
      .from("redemption")
      .insert({
        deal_id: dealId,
        business_id: businessId,
        student_user_id: user.id,
        channel,
        bill_amount: billAmount,
        discount_amount: discountAmount,
      })
      .select("id")
      .single();

    if (redemptionError) {
      console.error("Redemption error:", redemptionError);
      toast({
        title: "Could not redeem this offer",
        description: redemptionError.message || "Please try again.",
        variant: "destructive",
      });
      return { success: false, error: redemptionError.message };
    }

    const redemptionId = redemptionData?.id;

    // Handle loyalty stamps if enabled for this business
    let stampsEarned = 0;
    try {
      // Get business loyalty settings
      const { data: business, error: businessError } = await supabase
        .from("business")
        .select("loyalty_enabled, loyalty_stamps_per_visit")
        .eq("id", businessId)
        .single();

      if (!businessError && business?.loyalty_enabled) {
        const stampsToAdd = business.loyalty_stamps_per_visit || 1;

        // Check if wallet exists
        const { data: existingWallet } = await supabase
          .from("stamp_wallet")
          .select("id, stamps_earned")
          .eq("business_id", businessId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (existingWallet) {
          // Update existing wallet
          const { error: updateError } = await supabase
            .from("stamp_wallet")
            .update({
              stamps_earned: existingWallet.stamps_earned + stampsToAdd,
              last_redeemed_at: new Date().toISOString(),
            })
            .eq("id", existingWallet.id);

          if (!updateError) {
            stampsEarned = stampsToAdd;
          }
        } else {
          // Create new wallet
          const { error: insertError } = await supabase
            .from("stamp_wallet")
            .insert({
              business_id: businessId,
              user_id: user.id,
              stamps_earned: stampsToAdd,
              last_redeemed_at: new Date().toISOString(),
            });

          if (!insertError) {
            stampsEarned = stampsToAdd;
          }
        }
      }
    } catch (loyaltyError) {
      // Don't fail the redemption if loyalty update fails
      console.error("Loyalty stamp error (non-blocking):", loyaltyError);
    }

    return { success: true, stampsEarned, redemptionId };
  } catch (error: any) {
    console.error("Unexpected error during redemption:", error);
    toast({
      title: "Error",
      description: "An unexpected error occurred.",
      variant: "destructive",
    });
    return { success: false, error: error.message };
  }
}

/**
 * Get stamp wallet for a user at a specific business
 */
export async function getStampWallet(businessId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("stamp_wallet")
    .select("*")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Error fetching stamp wallet:", error);
    return null;
  }

  return data;
}

/**
 * Claim a reward from the stamp wallet
 */
export async function claimReward(businessId: string, stampsRequired: number): Promise<{ success: boolean; error?: string }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  // Get current wallet
  const { data: wallet, error: walletError } = await supabase
    .from("stamp_wallet")
    .select("id, stamps_earned, rewards_claimed")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .single();

  if (walletError || !wallet) {
    return { success: false, error: "No stamp wallet found" };
  }

  if (wallet.stamps_earned < stampsRequired) {
    return { success: false, error: "Not enough stamps" };
  }

  // Update wallet: subtract stamps and increment rewards_claimed
  const { error: updateError } = await supabase
    .from("stamp_wallet")
    .update({
      stamps_earned: wallet.stamps_earned - stampsRequired,
      rewards_claimed: wallet.rewards_claimed + 1,
    })
    .eq("id", wallet.id);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  return { success: true };
}
