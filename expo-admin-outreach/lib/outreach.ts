/**
 * Outreach mutations and API functions for Expo
 */

import { supabase } from '@/lib/supabase';
import {
  MerchantLead,
  MerchantLeadInsert,
  MerchantLeadUpdate,
  MerchantLeadActivity,
  MerchantOnboardingTask,
  LeadStage,
  ActivityType,
} from '@/types/crm';

/**
 * Get current user ID
 */
async function getCurrentUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  return user.id;
}

/**
 * Log admin action to audit_log
 */
async function logAdminAction(
  actionType: string,
  entityId: string | null,
  metadata: Record<string, unknown>
): Promise<void> {
  try {
    const userId = await getCurrentUserId();
    await supabase.from('audit_log').insert({
      admin_user_id: userId,
      action_type: actionType,
      entity_type: 'merchant_lead',
      entity_id: entityId,
      metadata,
    });
  } catch (err) {
    console.warn('Failed to log admin action:', err);
  }
}

// ============ Lead CRUD ============

export async function createLead(payload: MerchantLeadInsert): Promise<MerchantLead> {
  const userId = await getCurrentUserId();
  
  const { data, error } = await supabase
    .from('merchant_lead')
    .insert({
      ...payload,
      stage: payload.stage ?? 'to_contact',
      lead_score: payload.lead_score ?? 0,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction('create_lead', data.id, { name: payload.name });
  
  return data as MerchantLead;
}

export async function updateLead(leadId: string, patch: MerchantLeadUpdate): Promise<MerchantLead> {
  const { data, error } = await supabase
    .from('merchant_lead')
    .update(patch)
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction('update_lead', leadId, { changes: Object.keys(patch) });
  
  return data as MerchantLead;
}

export async function deleteLead(leadId: string): Promise<void> {
  const { error } = await supabase
    .from('merchant_lead')
    .delete()
    .eq('id', leadId);

  if (error) throw new Error(error.message);

  await logAdminAction('delete_lead', leadId, {});
}

// ============ Activity Mutations ============

export async function addLeadActivity(
  leadId: string,
  activityType: ActivityType,
  note?: string | null,
  metadata?: Record<string, unknown> | null
): Promise<MerchantLeadActivity> {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('merchant_lead_activity')
    .insert({
      lead_id: leadId,
      activity_type: activityType,
      note: note ?? null,
      metadata: metadata ?? null,
      created_by: userId,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Update last_contacted_at for contact activities
  if (['call', 'email', 'meeting', 'visit'].includes(activityType)) {
    await supabase
      .from('merchant_lead')
      .update({ last_contacted_at: new Date().toISOString() })
      .eq('id', leadId);
  }

  return data as MerchantLeadActivity;
}

// ============ Stage Changes ============

export async function changeLeadStage(
  leadId: string,
  newStage: LeadStage,
  note?: string
): Promise<MerchantLead> {
  // Get current lead for metadata
  const { data: currentLead, error: fetchError } = await supabase
    .from('merchant_lead')
    .select('stage, name')
    .eq('id', leadId)
    .single();

  if (fetchError) throw new Error(fetchError.message);

  const fromStage = currentLead.stage;

  // Update stage
  const { data, error } = await supabase
    .from('merchant_lead')
    .update({ stage: newStage })
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Log activity
  await addLeadActivity(leadId, 'status_change', note ?? `Stage changed from ${fromStage} to ${newStage}`, {
    from: fromStage,
    to: newStage,
  });

  await logAdminAction('change_lead_stage', leadId, {
    name: currentLead.name,
    from: fromStage,
    to: newStage,
  });

  return data as MerchantLead;
}

export async function rejectLead(
  leadId: string,
  reason: string,
  notes?: string
): Promise<MerchantLead> {
  const { data: currentLead } = await supabase
    .from('merchant_lead')
    .select('stage, name')
    .eq('id', leadId)
    .single();

  const { data, error } = await supabase
    .from('merchant_lead')
    .update({
      stage: 'rejected',
      rejection_reason: reason,
      rejection_notes: notes ?? null,
    })
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await addLeadActivity(leadId, 'status_change', `Rejected: ${reason}${notes ? ` - ${notes}` : ''}`, {
    from: currentLead?.stage,
    to: 'rejected',
    reason,
  });

  await logAdminAction('reject_lead', leadId, {
    name: currentLead?.name,
    reason,
  });

  return data as MerchantLead;
}

// ============ Follow-up ============

export async function setFollowUp(
  leadId: string,
  nextFollowUpAt: string,
  note?: string
): Promise<MerchantLead> {
  const { data, error } = await supabase
    .from('merchant_lead')
    .update({ next_follow_up_at: nextFollowUpAt })
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await addLeadActivity(leadId, 'followup_set', note ?? `Follow-up scheduled for ${new Date(nextFollowUpAt).toLocaleDateString()}`, {
    next_follow_up_at: nextFollowUpAt,
  });

  await logAdminAction('set_followup', leadId, { next_follow_up_at: nextFollowUpAt });

  return data as MerchantLead;
}

export async function clearFollowUp(leadId: string): Promise<MerchantLead> {
  const { data, error } = await supabase
    .from('merchant_lead')
    .update({ next_follow_up_at: null })
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data as MerchantLead;
}

// ============ Mark Contacted ============

export async function markContacted(leadId: string, note?: string): Promise<MerchantLead> {
  const { data, error } = await supabase
    .from('merchant_lead')
    .update({ last_contacted_at: new Date().toISOString() })
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await addLeadActivity(leadId, 'visit', note ?? 'Marked as contacted');

  return data as MerchantLead;
}

// ============ Assignment ============

export async function assignLead(leadId: string, assignedAdminId: string | null): Promise<MerchantLead> {
  const { data, error } = await supabase
    .from('merchant_lead')
    .update({ assigned_admin_id: assignedAdminId })
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction('assign_lead', leadId, { assigned_admin_id: assignedAdminId });

  return data as MerchantLead;
}

// ============ Link Business ============

export async function linkBusinessToLead(leadId: string, businessId: string): Promise<MerchantLead> {
  const { data: currentLead } = await supabase
    .from('merchant_lead')
    .select('stage, name')
    .eq('id', leadId)
    .single();

  const newStage = currentLead?.stage === 'onboarded' ? 'onboarded' : 'onboarded';

  const { data, error } = await supabase
    .from('merchant_lead')
    .update({
      linked_business_id: businessId,
      stage: newStage,
    })
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await addLeadActivity(leadId, 'status_change', `Linked to business and marked as onboarded`, {
    linked_business_id: businessId,
    from: currentLead?.stage,
    to: 'onboarded',
  });

  await logAdminAction('link_lead_to_business', leadId, {
    name: currentLead?.name,
    business_id: businessId,
  });

  return data as MerchantLead;
}

// ============ Onboarding Tasks ============

export async function toggleOnboardingTask(
  taskId: string,
  isCompleted: boolean,
  note?: string | null
): Promise<MerchantOnboardingTask> {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('merchant_onboarding_task')
    .update({
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
      completed_by: isCompleted ? userId : null,
      note: note ?? null,
    })
    .eq('id', taskId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data as MerchantOnboardingTask;
}

export async function addCustomTask(leadId: string, label: string): Promise<MerchantOnboardingTask> {
  const taskKey = `custom_${Date.now()}`;

  const { data, error } = await supabase
    .from('merchant_onboarding_task')
    .insert({
      lead_id: leadId,
      task_key: taskKey,
      label,
      is_completed: false,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  await logAdminAction('add_onboarding_task', leadId, { task_key: taskKey, label });

  return data as MerchantOnboardingTask;
}

// ============ Filters Helpers ============

export async function getDistinctPostcodeAreas(): Promise<string[]> {
  const { data, error } = await supabase
    .from('merchant_lead')
    .select('postcode_area')
    .not('postcode_area', 'is', null);

  if (error) return [];

  const areas = [...new Set(data.map(d => d.postcode_area).filter(Boolean))];
  return areas.sort();
}

export async function getDistinctCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from('merchant_lead')
    .select('category')
    .not('category', 'is', null);

  if (error) return [];

  const categories = [...new Set(data.map(d => d.category).filter(Boolean))];
  return categories.sort();
}
