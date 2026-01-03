import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

const PAGE_SIZE = 24;

export interface BusinessPostTile {
  id: string;
  media_url: string;
  media_type: string;
  created_at: string;
  caption: string | null;
}

interface UseBusinessPostsResult {
  items: BusinessPostTile[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  hasMore: boolean;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
}

/**
 * Paginated posts for business profile grid
 * Page size: 24, ordered newest first
 */
export function useBusinessPosts(businessId: string | undefined): UseBusinessPostsResult {
  const [items, setItems] = useState<BusinessPostTile[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);

  // Prevent duplicate loads
  const inFlightRef = useRef(false);
  const seenIdsRef = useRef(new Set<string>());

  const fetchPosts = useCallback(
    async (isRefresh: boolean) => {
      if (!businessId || inFlightRef.current) return;

      inFlightRef.current = true;
      
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const offset = isRefresh ? 0 : items.length;

        const { data, error: fetchError } = await supabase
          .from("merchant_post")
          .select("id, media_url, media_type, created_at, caption")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);

        if (fetchError) {
          throw new Error(fetchError.message);
        }

        const newPosts = data ?? [];

        if (isRefresh) {
          // Reset seen IDs on refresh
          seenIdsRef.current = new Set(newPosts.map((p) => p.id));
          setItems(newPosts);
        } else {
          // Filter out duplicates when loading more
          const uniqueNewPosts = newPosts.filter((p) => {
            if (seenIdsRef.current.has(p.id)) return false;
            seenIdsRef.current.add(p.id);
            return true;
          });
          setItems((prev) => [...prev, ...uniqueNewPosts]);
        }

        setHasMore(newPosts.length === PAGE_SIZE);
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Failed to fetch posts"));
      } finally {
        setLoading(false);
        setRefreshing(false);
        inFlightRef.current = false;
      }
    },
    [businessId, items.length]
  );

  const refresh = useCallback(async () => {
    await fetchPosts(true);
  }, [fetchPosts]);

  const loadMore = useCallback(async () => {
    if (hasMore && !loading && !refreshing) {
      await fetchPosts(false);
    }
  }, [fetchPosts, hasMore, loading, refreshing]);

  return {
    items,
    loading,
    refreshing,
    error,
    hasMore,
    refresh,
    loadMore,
  };
}
