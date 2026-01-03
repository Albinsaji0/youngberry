import { supabase } from "@/integrations/supabase/client";

/**
 * Follow a business - handles already-followed gracefully
 */
export async function followBusiness(
  userId: string,
  businessId: string
): Promise<void> {
  // First check if already following to avoid constraint errors
  const { data: existing } = await supabase
    .from("business_follow")
    .select("id")
    .eq("student_user_id", userId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (existing) {
    // Already following, no action needed
    return;
  }

  const { error } = await supabase.from("business_follow").insert({
    student_user_id: userId,
    business_id: businessId,
  });

  if (error) {
    // Ignore duplicate key errors (race condition)
    if (error.code === "23505") {
      return;
    }
    throw new Error(error.message);
  }
}

/**
 * Unfollow a business
 */
export async function unfollowBusiness(
  userId: string,
  businessId: string
): Promise<void> {
  const { error } = await supabase
    .from("business_follow")
    .delete()
    .eq("student_user_id", userId)
    .eq("business_id", businessId);

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * Toggle follow status
 */
export async function toggleFollowBusiness(
  userId: string,
  businessId: string,
  currentlyFollowing: boolean
): Promise<void> {
  if (currentlyFollowing) {
    await unfollowBusiness(userId, businessId);
  } else {
    await followBusiness(userId, businessId);
  }
}
