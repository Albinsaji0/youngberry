/**
 * Admin API for creating businesses via edge function
 */

import { supabase } from "@/integrations/supabase/client";

export interface CreateBusinessPayload {
  owner_email: string;
  owner_password: string;
  business_name: string;
  address?: string | null;
  city?: string | null;
  postcode?: string | null;
  postcode_area?: string | null;
  category?: string | null;
  phone_number?: string | null;
  website_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  lead_id?: string | null;
}

export interface CreateBusinessResponse {
  business_id: string;
  owner_user_id: string;
  business_name: string;
}

/**
 * Create a new business with owner account via edge function
 * This bypasses RLS and uses service role to create auth user + business
 */
export async function adminCreateBusiness(
  payload: CreateBusinessPayload
): Promise<CreateBusinessResponse> {
  const { data, error } = await supabase.functions.invoke<CreateBusinessResponse>(
    'admin-create-business',
    {
      body: payload,
    }
  );

  if (error) {
    throw new Error(error.message || 'Failed to create business');
  }

  if (!data) {
    throw new Error('No response from server');
  }

  return data;
}

/**
 * Create business from a merchant lead
 * Pre-fills data from lead and links them after creation
 */
export async function createBusinessFromLead(
  leadId: string,
  ownerEmail: string,
  ownerPassword: string,
  additionalData?: Partial<CreateBusinessPayload>
): Promise<CreateBusinessResponse> {
  // First fetch the lead data
  const { data: lead, error: leadError } = await supabase
    .from('merchant_lead')
    .select('name, postcode_area, category, phone, email, website')
    .eq('id', leadId)
    .single();

  if (leadError || !lead) {
    throw new Error('Failed to fetch lead data');
  }

  // Create business with lead data + additional overrides
  return adminCreateBusiness({
    owner_email: ownerEmail,
    owner_password: ownerPassword,
    business_name: lead.name,
    postcode_area: lead.postcode_area,
    category: lead.category,
    phone_number: lead.phone,
    website_url: lead.website,
    lead_id: leadId,
    ...additionalData,
  });
}
