import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { BusinessLite } from '@/types/crm';

interface UseBusinessSearchResult {
  businesses: BusinessLite[];
  loading: boolean;
  error: Error | null;
  search: (query: string) => Promise<void>;
  clear: () => void;
}

/**
 * Hook for searching businesses by name
 */
export function useBusinessSearch(): UseBusinessSearchResult {
  const [businesses, setBusinesses] = useState<BusinessLite[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const search = useCallback(async (query: string) => {
    if (!query || query.trim().length < 2) {
      setBusinesses([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: searchError } = await supabase
        .from('business')
        .select('id, name, logo_url, category, postcode_area')
        .ilike('name', `%${query.trim()}%`)
        .limit(20);

      if (searchError) {
        throw new Error(searchError.message);
      }

      setBusinesses((data as BusinessLite[]) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to search businesses'));
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    setBusinesses([]);
    setError(null);
  }, []);

  return {
    businesses,
    loading,
    error,
    search,
    clear,
  };
}
