import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useCallback, useEffect } from "react";
import { toggleFollowBusiness } from "@/lib/businessFollow";
import { useBusinessProfileSummary, BusinessProfileSummary } from "./useBusinessProfileSummary";

interface UseFollowBusinessResult {
  isFollowing: boolean;
  followersCount: number;
  toggle: () => void;
  loading: boolean;
  error: Error | null;
}

/**
 * Hook for following/unfollowing a business with optimistic updates
 */
export function useFollowBusiness(
  userId: string | undefined,
  businessId: string | undefined
): UseFollowBusinessResult {
  const queryClient = useQueryClient();
  const queryKey = ["business-profile-summary", businessId, userId];

  // Get current state from profile summary
  const { data, loading: dataLoading } = useBusinessProfileSummary(businessId, userId);

  // Optimistic state
  const [optimisticFollowing, setOptimisticFollowing] = useState<boolean | null>(null);
  const [optimisticCount, setOptimisticCount] = useState<number | null>(null);

  // Reset optimistic state when data changes
  useEffect(() => {
    setOptimisticFollowing(null);
    setOptimisticCount(null);
  }, [data?.isFollowedByMe, data?.followersCount]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!userId || !businessId) {
        throw new Error("User or business ID missing");
      }
      const currentlyFollowing = optimisticFollowing ?? data?.isFollowedByMe ?? false;
      await toggleFollowBusiness(userId, businessId, currentlyFollowing);
    },
    onMutate: async () => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey });

      // Snapshot previous value
      const previousData = queryClient.getQueryData<BusinessProfileSummary>(queryKey);

      // Optimistic update
      const currentlyFollowing = optimisticFollowing ?? data?.isFollowedByMe ?? false;
      const currentCount = optimisticCount ?? data?.followersCount ?? 0;

      setOptimisticFollowing(!currentlyFollowing);
      setOptimisticCount(currentlyFollowing ? currentCount - 1 : currentCount + 1);

      return { previousData };
    },
    onError: (_error, _variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        setOptimisticFollowing(context.previousData.isFollowedByMe);
        setOptimisticCount(context.previousData.followersCount);
      } else {
        setOptimisticFollowing(null);
        setOptimisticCount(null);
      }
    },
    onSettled: () => {
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const toggle = useCallback(() => {
    if (!userId || !businessId || mutation.isPending) return;
    mutation.mutate();
  }, [userId, businessId, mutation]);

  // Compute displayed values (optimistic takes precedence)
  const isFollowing = optimisticFollowing ?? data?.isFollowedByMe ?? false;
  const followersCount = optimisticCount ?? data?.followersCount ?? 0;

  return {
    isFollowing,
    followersCount,
    toggle,
    loading: mutation.isPending || dataLoading,
    error: mutation.error as Error | null,
  };
}
