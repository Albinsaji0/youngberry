import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface UseBusinessFollowerCountResult {
  count: number;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook to fetch and cache business follower count
 * Refetches on window focus for light caching
 */
export function useBusinessFollowerCount(businessId: string | null): UseBusinessFollowerCountResult {
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchCount = useCallback(async () => {
    if (!businessId) {
      setLoading(false);
      return;
    }

    try {
      const { count: followerCount, error: queryError } = await supabase
        .from("business_follow")
        .select("id", { count: "exact", head: true })
        .eq("business_id", businessId);

      if (queryError) throw queryError;
      setCount(followerCount ?? 0);
      setError(null);
    } catch (err) {
      console.error("Error fetching follower count:", err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  // Initial fetch
  useEffect(() => {
    setLoading(true);
    fetchCount();
  }, [fetchCount]);

  // Refetch on window focus (light caching)
  useEffect(() => {
    const handleFocus = () => {
      fetchCount();
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [fetchCount]);

  return { count, loading, error, refetch: fetchCount };
}
