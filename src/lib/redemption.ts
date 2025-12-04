import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

export type RedemptionChannel = 'manual' | 'qr' | 'code' | 'nfc' | 'online';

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
}

/**
 * Creates a redemption record in the database.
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
    const { error: redemptionError } = await supabase
      .from("redemption")
      .insert({
        deal_id: dealId,
        business_id: businessId,
        student_user_id: user.id,
        channel,
        bill_amount: billAmount,
        discount_amount: discountAmount,
      });

    if (redemptionError) {
      console.error("Redemption error:", redemptionError);
      toast({
        title: "Could not redeem this offer",
        description: redemptionError.message || "Please try again.",
        variant: "destructive",
      });
      return { success: false, error: redemptionError.message };
    }

    return { success: true };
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
