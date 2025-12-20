import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface CategoryConfig {
  slug: string;
  display_name: string;
  supports_menu: boolean;
  supports_orders: boolean;
  supports_bookings: boolean;
  icon: string | null;
  display_order: number;
  is_active: boolean;
}

interface UseCategoryConfigResult {
  config: CategoryConfig | null;
  loading: boolean;
  error: string | null;
  supportsMenu: boolean;
  supportsOrders: boolean;
  supportsBookings: boolean;
}

/**
 * Hook to get category configuration from database.
 * This is the SINGLE SOURCE OF TRUTH for category behavior.
 */
export function useCategoryConfig(category: string | null): UseCategoryConfigResult {
  const [config, setConfig] = useState<CategoryConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!category) {
      setConfig(null);
      setLoading(false);
      return;
    }

    const fetchConfig = async () => {
      setLoading(true);
      try {
        const { data, error: fetchError } = await supabase
          .from("category_config")
          .select("*")
          .eq("slug", category.toLowerCase())
          .maybeSingle();

        if (fetchError) throw fetchError;
        setConfig(data as CategoryConfig | null);
      } catch (err: any) {
        console.error("Error fetching category config:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, [category]);

  return {
    config,
    loading,
    error,
    supportsMenu: config?.supports_menu ?? false,
    supportsOrders: config?.supports_orders ?? false,
    supportsBookings: config?.supports_bookings ?? false,
  };
}

/**
 * Synchronous check for menu support using category_config lookup.
 * Use this when you already have the config data or need inline check.
 */
export function checkSupportsMenu(categoryConfig: CategoryConfig | null): boolean {
  return categoryConfig?.supports_menu ?? false;
}

/**
 * Get all active category configs (for admin dropdowns, etc.)
 */
export async function getAllCategoryConfigs(): Promise<CategoryConfig[]> {
  const { data, error } = await supabase
    .from("category_config")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (error) {
    console.error("Error fetching category configs:", error);
    return [];
  }

  return data as CategoryConfig[];
}
