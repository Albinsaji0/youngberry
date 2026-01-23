/**
 * TypeScript types for Merchant Outreach CRM (Expo)
 */

export type LeadStage = 'to_contact' | 'approached' | 'accepted' | 'onboarded' | 'rejected';

export type ActivityType = 'note' | 'call' | 'email' | 'meeting' | 'visit' | 'status_change' | 'followup_set';

export const LEAD_STAGES: { value: LeadStage; label: string; color: string }[] = [
  { value: 'to_contact', label: 'To Contact', color: '#6b7280' },
  { value: 'approached', label: 'Approached', color: '#f59e0b' },
  { value: 'accepted', label: 'Accepted', color: '#10b981' },
  { value: 'onboarded', label: 'Onboarded', color: '#6366f1' },
  { value: 'rejected', label: 'Rejected', color: '#ef4444' },
];

export const ACTIVITY_TYPES: { value: ActivityType; label: string; icon: string }[] = [
  { value: 'note', label: 'Note', icon: '📝' },
  { value: 'call', label: 'Call', icon: '📞' },
  { value: 'email', label: 'Email', icon: '✉️' },
  { value: 'meeting', label: 'Meeting', icon: '🤝' },
  { value: 'visit', label: 'Visit', icon: '🏪' },
  { value: 'status_change', label: 'Status Change', icon: '🔄' },
  { value: 'followup_set', label: 'Follow-up Set', icon: '📅' },
];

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

export interface MerchantLeadInsert {
  name: string;
  category?: string | null;
  postcode_area?: string | null;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  instagram?: string | null;
  stage?: LeadStage;
  assigned_admin_id?: string | null;
  source?: string | null;
  lead_score?: number;
}

export interface MerchantLeadUpdate {
  name?: string;
  category?: string | null;
  postcode_area?: string | null;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  instagram?: string | null;
  stage?: LeadStage;
  assigned_admin_id?: string | null;
  source?: string | null;
  lead_score?: number;
  last_contacted_at?: string | null;
  next_follow_up_at?: string | null;
  rejection_reason?: string | null;
  rejection_notes?: string | null;
  linked_business_id?: string | null;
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

export interface MerchantLeadActivityInsert {
  lead_id: string;
  activity_type: ActivityType;
  note?: string | null;
  metadata?: Record<string, unknown> | null;
  created_by: string;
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

export interface MerchantOnboardingTaskUpdate {
  is_completed?: boolean;
  completed_at?: string | null;
  completed_by?: string | null;
  note?: string | null;
}

export interface AdminUserLite {
  user_id: string;
  email: string;
  username: string | null;
  avatar_url: string | null;
}

export interface MerchantLeadWithBusiness extends MerchantLead {
  business?: {
    id: string;
    name: string;
    logo_url: string | null;
  } | null;
}

export interface BusinessLite {
  id: string;
  name: string;
  logo_url: string | null;
  category: string;
  postcode_area: string | null;
}

export interface LeadsFilter {
  stage?: LeadStage;
  search?: string;
  postcode_area?: string;
  category?: string;
  assigned_admin_id?: string;
  overdueOnly?: boolean;
}
