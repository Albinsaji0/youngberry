import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { MerchantLead, LeadStage, LeadsFilter } from '@/types/crm';

const PAGE_SIZE = 20;

interface UseMerchantLeadsResult {
  leads: MerchantLead[];
  loading: boolean;
  error: Error | null;
  hasMore: boolean;
  loadMore: () => void;
  refetch: () => Promise<void>;
  totalCount: number;
}

interface UseMerchantLeadsParams extends LeadsFilter {
  pageSize?: number;
}

export function useMerchantLeads(params: UseMerchantLeadsParams = {}): UseMerchantLeadsResult {
  const {
    stage,
    search,
    postcode_area,
    category,
    assigned_admin_id,
    overdueOnly,
    pageSize = PAGE_SIZE,
  } = params;

  const [leads, setLeads] = useState<MerchantLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const offsetRef = useRef(0);
  const isLoadingMoreRef = useRef(false);

  const fetchLeads = useCallback(async (offset: number, append: boolean = false) => {
    if (isLoadingMoreRef.current && append) return;
    
    if (append) {
      isLoadingMoreRef.current = true;
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      let query = supabase
        .from('merchant_lead')
        .select('*', { count: 'exact' });

      // Apply filters
      if (stage) {
        query = query.eq('stage', stage);
      }

      if (search && search.trim()) {
        const searchTerm = `%${search.trim().toLowerCase()}%`;
        query = query.or(`name.ilike.${searchTerm},phone.ilike.${searchTerm},email.ilike.${searchTerm},contact_name.ilike.${searchTerm}`);
      }

      if (postcode_area) {
        query = query.eq('postcode_area', postcode_area);
      }

      if (category) {
        query = query.eq('category', category);
      }

      if (assigned_admin_id) {
        query = query.eq('assigned_admin_id', assigned_admin_id);
      }

      if (overdueOnly) {
        query = query
          .lt('next_follow_up_at', new Date().toISOString())
          .in('stage', ['approached', 'accepted']);
      }

      // Ordering based on stage
      if (stage === 'to_contact') {
        query = query.order('lead_score', { ascending: false });
      } else if (stage === 'approached') {
        query = query.order('next_follow_up_at', { ascending: true, nullsFirst: false });
      } else {
        query = query.order('updated_at', { ascending: false });
      }

      // Pagination
      query = query.range(offset, offset + pageSize - 1);

      const { data, error: queryError, count } = await query;

      if (queryError) {
        throw new Error(queryError.message);
      }

      const newLeads = (data as MerchantLead[]) ?? [];
      
      if (append) {
        setLeads(prev => [...prev, ...newLeads]);
      } else {
        setLeads(newLeads);
      }

      setTotalCount(count ?? 0);
      setHasMore(newLeads.length === pageSize);
      offsetRef.current = offset + newLeads.length;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch leads'));
    } finally {
      setLoading(false);
      isLoadingMoreRef.current = false;
    }
  }, [stage, search, postcode_area, category, assigned_admin_id, overdueOnly, pageSize]);

  // Initial fetch and refetch on filter changes
  useEffect(() => {
    offsetRef.current = 0;
    fetchLeads(0, false);
  }, [fetchLeads]);

  const loadMore = useCallback(() => {
    if (hasMore && !loading && !isLoadingMoreRef.current) {
      fetchLeads(offsetRef.current, true);
    }
  }, [hasMore, loading, fetchLeads]);

  const refetch = useCallback(async () => {
    offsetRef.current = 0;
    await fetchLeads(0, false);
  }, [fetchLeads]);

  return {
    leads,
    loading,
    error,
    hasMore,
    loadMore,
    refetch,
    totalCount,
  };
}
