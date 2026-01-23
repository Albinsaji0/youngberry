import { useState, useEffect, useCallback } from "react";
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
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook for fetching merchant leads with filtering
 * 
 * @param filters - Optional filters for stage, search, postcode, category, assigned admin, overdue
 * @returns { leads, loading, error, refetch }
 */
export function useMerchantLeads(filters: UseMerchantLeadsFilters = {}): UseMerchantLeadsResult {
  const [leads, setLeads] = useState<MerchantLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let query = supabase
        .from("merchant_lead")
        .select("*")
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

      const { data, error: fetchError } = await query;

      if (fetchError) {
        throw new Error(fetchError.message);
      }

      // Type assertion since Supabase types may not be updated yet
      setLeads((data as MerchantLead[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch leads"));
    } finally {
      setLoading(false);
    }
  }, [
    filters.stage,
    filters.search,
    filters.postcode_area,
    filters.category,
    filters.assigned_admin_id,
    filters.overdueOnly,
  ]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  return {
    leads,
    loading,
    error,
    refetch: fetchLeads,
  };
}
