/**
 * TypeScript types for Merchant Outreach CRM
 */

export type LeadStage = 'to_contact' | 'approached' | 'accepted' | 'onboarded' | 'rejected';

export type ActivityType = 'note' | 'call' | 'email' | 'meeting' | 'visit' | 'status_change' | 'followup_set';

export interface MerchantLead {
  id: string;
  name: string;
  category: string | null;
  postcode_area: string | null;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  stage: LeadStage;
  assigned_admin_id: string | null;
  source: string | null;
  lead_score: number;
  last_contacted_at: string | null;
  next_follow_up_at: string | null;
  rejection_reason: string | null;
  rejection_notes: string | null;
  linked_business_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface MerchantLeadActivity {
  id: string;
  lead_id: string;
  activity_type: ActivityType;
  note: string | null;
  metadata: Record<string, unknown> | null;
  created_by: string;
  created_at: string;
}

export interface MerchantOnboardingTask {
  id: string;
  lead_id: string;
  task_key: string;
  label: string;
  is_completed: boolean;
  completed_at: string | null;
  completed_by: string | null;
  note: string | null;
  created_at: string;
}

// Joined types
export interface MerchantLeadWithBusiness extends MerchantLead {
  business?: {
    id: string;
    name: string;
    logo_url: string | null;
  } | null;
}
