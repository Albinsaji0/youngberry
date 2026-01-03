import { useQuery } from "@tanstack/react-query";
import { searchBusinesses, BusinessSearchResult } from "@/lib/businessSearch";

interface UseBusinessSearchResult {
  results: BusinessSearchResult[];
  loading: boolean;
  error: Error | null;
}

/**
 * Hook for searching businesses by name/tags
 * 
 * UI Guidance for debouncing:
 * ```tsx
 * const [searchQuery, setSearchQuery] = useState("");
 * const [debouncedQuery, setDebouncedQuery] = useState("");
 * 
 * useEffect(() => {
 *   const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300);
 *   return () => clearTimeout(timer);
 * }, [searchQuery]);
 * 
 * const { results, loading, error } = useBusinessSearch(debouncedQuery);
 * ```
 */
export function useBusinessSearch(query: string): UseBusinessSearchResult {
  const { data, isLoading, error } = useQuery({
    queryKey: ["business-search", query],
    queryFn: () => searchBusinesses(query),
    enabled: query.trim().length > 0,
    staleTime: 1000 * 60, // 1 minute cache
  });

  return {
    results: data ?? [],
    loading: isLoading,
    error: error as Error | null,
  };
}
