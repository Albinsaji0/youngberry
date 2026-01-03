import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

const PAGE_SIZE = 20;

export interface BusinessDealCard {
  id: string;
  title: string;
  category: string;
  image_url: string | null;
  deal_image_url: string | null;
  image_alt: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  business: {
    id: string;
    name: string;
    postcode_area: string | null;
    main_image_url: string | null;
  };
}

interface UseBusinessDealsResult {
  items: BusinessDealCard[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  hasMore: boolean;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
}

/**
 * Paginated active deals for a business
 * Filters: status='active', within start/end date window
 * Page size: 20
 */
export function useBusinessDeals(businessId: string | undefined): UseBusinessDealsResult {
  const [items, setItems] = useState<BusinessDealCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const inFlightRef = useRef(false);
  const seenIdsRef = useRef(new Set<string>());

  const fetchDeals = useCallback(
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
        const now = new Date().toISOString();

        const { data, error: fetchError } = await supabase
          .from("deal")
          .select(`
            id,
            title,
            category,
            image_url,
            deal_image_url,
            image_alt,
            discount_percent,
            discount_amount,
            business:business_id (
              id,
              name,
              postcode_area,
              main_image_url
            )
          `)
          .eq("business_id", businessId)
          .eq("status", "active")
          .or(`start_date.is.null,start_date.lte.${now}`)
          .or(`end_date.is.null,end_date.gte.${now}`)
          .order("created_at", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);

        if (fetchError) {
          throw new Error(fetchError.message);
        }

        // Transform to flatten business object
        const newDeals: BusinessDealCard[] = (data ?? []).map((d) => ({
          ...d,
          business: Array.isArray(d.business) ? d.business[0] : d.business,
        }));

        if (isRefresh) {
          seenIdsRef.current = new Set(newDeals.map((d) => d.id));
          setItems(newDeals);
        } else {
          const uniqueNewDeals = newDeals.filter((d) => {
            if (seenIdsRef.current.has(d.id)) return false;
            seenIdsRef.current.add(d.id);
            return true;
          });
          setItems((prev) => [...prev, ...uniqueNewDeals]);
        }

        setHasMore((data ?? []).length === PAGE_SIZE);
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Failed to fetch deals"));
      } finally {
        setLoading(false);
        setRefreshing(false);
        inFlightRef.current = false;
      }
    },
    [businessId, items.length]
  );

  const refresh = useCallback(async () => {
    await fetchDeals(true);
  }, [fetchDeals]);

  const loadMore = useCallback(async () => {
    if (hasMore && !loading && !refreshing) {
      await fetchDeals(false);
    }
  }, [fetchDeals, hasMore, loading, refreshing]);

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
