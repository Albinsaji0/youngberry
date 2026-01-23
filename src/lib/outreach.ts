import { supabase } from "@/integrations/supabase/client";
import {
  MerchantLead,
  MerchantLeadInsert,
  MerchantLeadUpdate,
  MerchantLeadActivity,
  MerchantOnboardingTask,
  ActivityType,
  LeadStage,
} from "@/types/crm";

// =============================================================================
// LEAD MUTATIONS
// =============================================================================

/**
 * Create a new merchant lead
 */
export async function createLead(payload: MerchantLeadInsert): Promise<MerchantLead> {
  const { data, error } = await supabase
    .from("merchant_lead")
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create lead: ${error.message}`);
  }

  return data as MerchantLead;
}

/**
 * Update an existing merchant lead
 */
export async function updateLead(
  leadId: string,
  patch: MerchantLeadUpdate
): Promise<MerchantLead> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  const { data, error } = await supabase
    .from("merchant_lead")
    .update(patch)
    .eq("id", leadId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update lead: ${error.message}`);
  }

  return data as MerchantLead;
}

/**
 * Delete a merchant lead
 */
export async function deleteLead(leadId: string): Promise<void> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  const { error } = await supabase
    .from("merchant_lead")
    .delete()
    .eq("id", leadId);

  if (error) {
    throw new Error(`Failed to delete lead: ${error.message}`);
  }
}

// =============================================================================
// ACTIVITY MUTATIONS
// =============================================================================

/**
 * Add an activity to a lead
 */
export async function addLeadActivity(
  leadId: string,
  activityType: ActivityType,
  note?: string | null,
  metadata?: Record<string, unknown> | null
): Promise<MerchantLeadActivity> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from("merchant_lead_activity")
    .insert([{
      lead_id: leadId,
      activity_type: activityType,
      note: note ?? null,
      metadata: metadata ?? null,
      created_by: userData.user.id,
    }] as any)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to add activity: ${error.message}`);
  }

  // Update last_contacted_at for contact-type activities
  if (["call", "email", "meeting", "visit"].includes(activityType)) {
    await supabase
      .from("merchant_lead")
      .update({ last_contacted_at: new Date().toISOString() })
      .eq("id", leadId);
  }

  return data as MerchantLeadActivity;
}

// =============================================================================
// STAGE CHANGE
// =============================================================================

/**
 * Change lead stage and log a status_change activity
 */
export async function changeLeadStage(
  leadId: string,
  newStage: LeadStage,
  note?: string
): Promise<MerchantLead> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  // Get current lead to log the transition
  const { data: currentLead, error: fetchError } = await supabase
    .from("merchant_lead")
    .select("stage")
    .eq("id", leadId)
    .single();

  if (fetchError) {
    throw new Error(`Failed to fetch lead: ${fetchError.message}`);
  }

  const oldStage = (currentLead as { stage: LeadStage }).stage;

  // Update stage
  const { data: updatedLead, error: updateError } = await supabase
    .from("merchant_lead")
    .update({ stage: newStage })
    .eq("id", leadId)
    .select()
    .single();

  if (updateError) {
    throw new Error(`Failed to update stage: ${updateError.message}`);
  }

  // Log status change activity
  const activityNote = note || `Stage changed from "${oldStage}" to "${newStage}"`;
  await addLeadActivity(leadId, "status_change", activityNote, {
    old_stage: oldStage,
    new_stage: newStage,
  });

  return updatedLead as MerchantLead;
}

// =============================================================================
// FOLLOW-UP
// =============================================================================

/**
 * Set follow-up date and log a followup_set activity
 */
export async function setFollowUp(
  leadId: string,
  nextFollowUpAt: string,
  note?: string
): Promise<MerchantLead> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  // Update follow-up date
  const { data: updatedLead, error } = await supabase
    .from("merchant_lead")
    .update({ next_follow_up_at: nextFollowUpAt })
    .eq("id", leadId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to set follow-up: ${error.message}`);
  }

  // Log follow-up activity
  const formattedDate = new Date(nextFollowUpAt).toLocaleDateString();
  const activityNote = note || `Follow-up scheduled for ${formattedDate}`;
  await addLeadActivity(leadId, "followup_set", activityNote, {
    next_follow_up_at: nextFollowUpAt,
  });

  return updatedLead as MerchantLead;
}

/**
 * Clear follow-up date
 */
export async function clearFollowUp(leadId: string): Promise<MerchantLead> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  const { data, error } = await supabase
    .from("merchant_lead")
    .update({ next_follow_up_at: null })
    .eq("id", leadId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to clear follow-up: ${error.message}`);
  }

  return data as MerchantLead;
}

// =============================================================================
// ONBOARDING TASKS
// =============================================================================

/**
 * Toggle onboarding task completion status
 */
export async function toggleOnboardingTask(
  taskId: string,
  isCompleted: boolean,
  note?: string | null
): Promise<MerchantOnboardingTask> {
  if (!taskId) {
    throw new Error("Task ID is required");
  }

  const { data: userData } = await supabase.auth.getUser();

  const updatePayload: {
    is_completed: boolean;
    completed_at: string | null;
    completed_by: string | null;
    note?: string | null;
  } = {
    is_completed: isCompleted,
    completed_at: isCompleted ? new Date().toISOString() : null,
    completed_by: isCompleted ? userData.user?.id ?? null : null,
  };

  if (note !== undefined) {
    updatePayload.note = note;
  }

  const { data, error } = await supabase
    .from("merchant_onboarding_task")
    .update(updatePayload)
    .eq("id", taskId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update task: ${error.message}`);
  }

  return data as MerchantOnboardingTask;
}

/**
 * Add a custom onboarding task
 */
export async function addOnboardingTask(
  leadId: string,
  taskKey: string,
  label: string
): Promise<MerchantOnboardingTask> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  const { data, error } = await supabase
    .from("merchant_onboarding_task")
    .insert({
      lead_id: leadId,
      task_key: taskKey,
      label: label,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to add task: ${error.message}`);
  }

  return data as MerchantOnboardingTask;
}

// =============================================================================
// REJECTION
// =============================================================================

/**
 * Mark lead as rejected with reason
 */
export async function rejectLead(
  leadId: string,
  reason: string,
  notes?: string
): Promise<MerchantLead> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  const { data, error } = await supabase
    .from("merchant_lead")
    .update({
      stage: "rejected" as LeadStage,
      rejection_reason: reason,
      rejection_notes: notes ?? null,
    })
    .eq("id", leadId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to reject lead: ${error.message}`);
  }

  // Log status change
  await addLeadActivity(leadId, "status_change", `Lead rejected: ${reason}`, {
    new_stage: "rejected",
    rejection_reason: reason,
  });

  return data as MerchantLead;
}

// =============================================================================
// LINKING
// =============================================================================

/**
 * Link lead to a business (after onboarding)
 */
export async function linkLeadToBusiness(
  leadId: string,
  businessId: string
): Promise<MerchantLead> {
  if (!leadId || !businessId) {
    throw new Error("Lead ID and Business ID are required");
  }

  const { data, error } = await supabase
    .from("merchant_lead")
    .update({
      linked_business_id: businessId,
      stage: "onboarded" as LeadStage,
    })
    .eq("id", leadId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to link lead to business: ${error.message}`);
  }

  await addLeadActivity(leadId, "status_change", "Lead onboarded and linked to business", {
    linked_business_id: businessId,
    new_stage: "onboarded",
  });

  return data as MerchantLead;
}
