import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { 
  MerchantLead, 
  MerchantLeadActivity, 
  MerchantOnboardingTask 
} from "@/types/crm";

interface UseMerchantLeadResult {
  lead: MerchantLead | null;
  activities: MerchantLeadActivity[];
  tasks: MerchantOnboardingTask[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook for fetching a single merchant lead with its activities and onboarding tasks
 * 
 * @param leadId - The lead ID to fetch (no-op if empty/undefined)
 * @returns { lead, activities, tasks, loading, error, refetch }
 */
export function useMerchantLead(leadId: string | undefined): UseMerchantLeadResult {
  const [lead, setLead] = useState<MerchantLead | null>(null);
  const [activities, setActivities] = useState<MerchantLeadActivity[]>([]);
  const [tasks, setTasks] = useState<MerchantOnboardingTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchLead = useCallback(async () => {
    // No-op if leadId is empty
    if (!leadId) {
      setLead(null);
      setActivities([]);
      setTasks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch lead, activities, and tasks in parallel
      const [leadResult, activitiesResult, tasksResult] = await Promise.all([
        supabase
          .from("merchant_lead")
          .select("*")
          .eq("id", leadId)
          .single(),
        supabase
          .from("merchant_lead_activity")
          .select("*")
          .eq("lead_id", leadId)
          .order("created_at", { ascending: false }),
        supabase
          .from("merchant_onboarding_task")
          .select("*")
          .eq("lead_id", leadId)
          .order("created_at", { ascending: true }),
      ]);

      if (leadResult.error) {
        throw new Error(leadResult.error.message);
      }

      // Type assertions since Supabase types may not be updated yet
      setLead(leadResult.data as MerchantLead);
      setActivities((activitiesResult.data as MerchantLeadActivity[]) ?? []);
      setTasks((tasksResult.data as MerchantOnboardingTask[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch lead"));
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  return {
    lead,
    activities,
    tasks,
    loading,
    error,
    refetch: fetchLead,
  };
}
