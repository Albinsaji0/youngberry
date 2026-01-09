import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Business {
  id: string;
  name: string;
  category: string;
  tags: string[] | null;
  address: string | null;
  city: string | null;
  postcode: string | null;
  phone_number: string | null;
  logo_url: string | null;
  banner_url: string | null;
  main_image_url: string | null;
  website_url: string | null;
  boost_credits: number;
  loyalty_enabled: boolean;
  loyalty_stamps_required: number;
  loyalty_stamps_per_visit: number;
  loyalty_reward_description: string | null;
  is_verified: boolean | null;
  is_suspended: boolean;
  supports_orders: boolean;
  supports_bookings: boolean;
  opening_hours: unknown;
  owner_user_id: string;
  created_at: string;
  updated_at: string;
}

interface UseBusinessResult {
  business: Business | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useBusiness(): UseBusinessResult {
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchBusiness = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("business")
        .select("*")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      if (fetchError) {
        throw new Error(fetchError.message);
      }

      setBusiness(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch business"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBusiness();
  }, [fetchBusiness]);

  const refresh = useCallback(async () => {
    await fetchBusiness();
  }, [fetchBusiness]);

  return {
    business,
    loading,
    error,
    refresh,
  };
}

export default useBusiness;
