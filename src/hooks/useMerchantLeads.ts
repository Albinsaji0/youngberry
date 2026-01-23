import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MerchantLead, LeadStage } from "@/types/crm";

interface UseMerchantLeadsFilters {
  stage?: LeadStage;
  search?: string;
  postcode_area?: string;
  category?: string;
  assigned_admin_id?: string;
  overdueOnly?: boolean;
}

interface UseMerchantLeadsResult {
  leads: MerchantLead[];
  loading: boolean;
  loadingMore: boolean;
  error: Error | null;
  hasMore: boolean;
  totalCount: number;
  refetch: () => Promise<void>;
  loadMore: () => Promise<void>;
}

const PAGE_SIZE = 20;

/**
 * Hook for fetching merchant leads with filtering and pagination
 * 
 * @param filters - Optional filters for stage, search, postcode, category, assigned admin, overdue
 * @returns { leads, loading, loadingMore, error, hasMore, totalCount, refetch, loadMore }
 */
export function useMerchantLeads(filters: UseMerchantLeadsFilters = {}): UseMerchantLeadsResult {
  const [leads, setLeads] = useState<MerchantLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const offsetRef = useRef(0);

  // Build query with filters (shared logic)
  const buildQuery = useCallback(() => {
    let query = supabase
      .from("merchant_lead")
      .select("*", { count: "exact" })
      .order("lead_score", { ascending: false })
      .order("created_at", { ascending: false });

    // Apply filters
    if (filters.stage) {
      query = query.eq("stage", filters.stage);
    }

    if (filters.postcode_area) {
      query = query.eq("postcode_area", filters.postcode_area);
    }

    if (filters.category) {
      query = query.eq("category", filters.category);
    }

    if (filters.assigned_admin_id) {
      query = query.eq("assigned_admin_id", filters.assigned_admin_id);
    }

    if (filters.overdueOnly) {
      const now = new Date().toISOString();
      query = query.lt("next_follow_up_at", now).not("next_follow_up_at", "is", null);
    }

    if (filters.search && filters.search.trim().length > 0) {
      const searchTerm = `%${filters.search.trim()}%`;
      query = query.or(
        `name.ilike.${searchTerm},contact_name.ilike.${searchTerm},email.ilike.${searchTerm},phone.ilike.${searchTerm}`
      );
    }

    return query;
  }, [
    filters.stage,
    filters.search,
    filters.postcode_area,
    filters.category,
    filters.assigned_admin_id,
    filters.overdueOnly,
  ]);

  // Initial fetch
  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    offsetRef.current = 0;

    try {
      const query = buildQuery().range(0, PAGE_SIZE - 1);
      const { data, error: fetchError, count } = await query;

      if (fetchError) {
        throw new Error(fetchError.message);
      }

      const fetchedLeads = (data as MerchantLead[]) ?? [];
      setLeads(fetchedLeads);
      setTotalCount(count ?? 0);
      setHasMore(fetchedLeads.length >= PAGE_SIZE);
      offsetRef.current = fetchedLeads.length;
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch leads"));
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  // Load more (infinite scroll)
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);

    try {
      const query = buildQuery().range(offsetRef.current, offsetRef.current + PAGE_SIZE - 1);
      const { data, error: fetchError } = await query;

      if (fetchError) {
        throw new Error(fetchError.message);
      }

      const newLeads = (data as MerchantLead[]) ?? [];
      setLeads((prev) => [...prev, ...newLeads]);
      setHasMore(newLeads.length >= PAGE_SIZE);
      offsetRef.current += newLeads.length;
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to load more leads"));
    } finally {
      setLoadingMore(false);
    }
  }, [buildQuery, loadingMore, hasMore]);

  // Refetch on filter changes
  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  return {
    leads,
    loading,
    loadingMore,
    error,
    hasMore,
    totalCount,
    refetch: fetchLeads,
    loadMore,
  };
}
