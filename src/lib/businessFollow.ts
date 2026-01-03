import { supabase } from "@/integrations/supabase/client";

/**
 * Follow a business - handles already-followed gracefully
 */
export async function followBusiness(
  userId: string,
  businessId: string
): Promise<void> {
  const { error } = await supabase.from("business_follow").upsert(
    {
      student_user_id: userId,
      business_id: businessId,
    },
    {
      onConflict: "student_user_id,business_id",
      ignoreDuplicates: true,
    }
  );

  if (error) {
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
