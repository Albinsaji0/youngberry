import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BusinessProfileSummary {
  id: string;
  name: string;
  city: string | null;
  postcode_area: string | null;
  main_image_url: string | null;
  logo_url: string | null;
  is_verified: boolean | null;
  followersCount: number;
  isFollowedByMe: boolean;
}

interface UseBusinessProfileSummaryResult {
  data: BusinessProfileSummary | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Fetches business profile summary with follower count and follow status
 * Uses parallel queries for efficiency
 */
export function useBusinessProfileSummary(
  businessId: string | undefined,
  userId: string | undefined
): UseBusinessProfileSummaryResult {
  const { data, isLoading, error } = useQuery({
    queryKey: ["business-profile-summary", businessId, userId],
    queryFn: async (): Promise<BusinessProfileSummary | null> => {
      if (!businessId) return null;

      // Run all queries in parallel
      const [businessResult, countResult, followResult] = await Promise.all([
        // 1. Fetch business details
        supabase
          .from("business")
          .select("id, name, city, postcode_area, main_image_url, logo_url, is_verified")
          .eq("id", businessId)
          .maybeSingle(),

        // 2. Fetch follower count
        supabase
          .from("business_follow")
          .select("id", { count: "exact", head: true })
          .eq("business_id", businessId),

        // 3. Check if current user follows (only if userId provided)
        userId
          ? supabase
              .from("business_follow")
              .select("id")
              .eq("business_id", businessId)
              .eq("student_user_id", userId)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      // Handle errors
      if (businessResult.error) throw new Error(businessResult.error.message);
      if (countResult.error) throw new Error(countResult.error.message);
      if (followResult.error) throw new Error(followResult.error.message);

      // Business not found
      if (!businessResult.data) return null;

      return {
        ...businessResult.data,
        followersCount: countResult.count ?? 0,
        isFollowedByMe: !!followResult.data,
      };
    },
    enabled: !!businessId,
    staleTime: 1000 * 30, // 30 second cache
  });

  return {
    data: data ?? null,
    loading: isLoading,
    error: error as Error | null,
  };
}
