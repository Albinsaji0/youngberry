import { useState, useCallback, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const PAGE_SIZE = 24;

export interface MerchantMediaPost {
  id: string;
  media_url: string;
  media_type: string;
  created_at: string;
  deal_id: string | null;
}

interface UseMerchantMediaPostsResult {
  items: MerchantMediaPost[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  hasMore: boolean;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
}

/**
 * Generate preview URL for post thumbnail
 * - Image: returns media_url directly
 * - Video: returns placeholder (video thumbnail extraction happens in component)
 */
export function getPostPreviewUrl(
  mediaUrl: string,
  mediaType: string
): { url: string; isVideo: boolean; needsVideoThumbnail: boolean } {
  const isVideo = mediaType === "video";
  
  if (isVideo) {
    // For videos, we return the video URL and flag that it needs thumbnail extraction
    // The component will handle showing a placeholder or extracting first frame
    return {
      url: mediaUrl,
      isVideo: true,
      needsVideoThumbnail: true,
    };
  }

  return {
    url: mediaUrl,
    isVideo: false,
    needsVideoThumbnail: false,
  };
}

/**
 * Paginated media posts for merchant profile grid
 * Page size: 24, ordered newest first
 * Includes inFlight guard to prevent duplicate loads
 */
export function useMerchantMediaPosts(businessId: string | undefined): UseMerchantMediaPostsResult {
  const [items, setItems] = useState<MerchantMediaPost[]>([]);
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
          .select("id, media_url, media_type, created_at, deal_id")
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

  // Initial fetch when businessId changes
  useEffect(() => {
    if (businessId) {
      // Reset state for new business
      setItems([]);
      seenIdsRef.current = new Set();
      setHasMore(true);
      setError(null);
      fetchPosts(true);
    }
  }, [businessId]);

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
