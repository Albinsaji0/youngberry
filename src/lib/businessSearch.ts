import { supabase } from "@/integrations/supabase/client";

export interface BusinessSearchResult {
  id: string;
  name: string;
  city: string | null;
  postcode_area: string | null;
  main_image_url: string | null;
  is_verified: boolean | null;
}

/**
 * Search businesses by name (and tags if available)
 * Returns top 20 results ordered by verified status then name
 */
export async function searchBusinesses(query: string): Promise<BusinessSearchResult[]> {
  if (!query.trim()) {
    return [];
  }

  const searchTerm = `%${query.trim()}%`;

  const { data, error } = await supabase
    .from("business")
    .select("id, name, city, postcode_area, main_image_url, is_verified")
    .or(`name.ilike.${searchTerm},tags.cs.{${query.trim().toLowerCase()}}`)
    .order("is_verified", { ascending: false, nullsFirst: false })
    .order("name", { ascending: true })
    .limit(20);

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}
