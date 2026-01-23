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
// AUDIT LOG HELPER
// =============================================================================

type OutreachActionType =
  | "create_lead"
  | "update_lead"
  | "delete_lead"
  | "change_lead_stage"
  | "set_lead_followup"
  | "reject_lead"
  | "toggle_onboarding_task"
  | "add_onboarding_task"
  | "link_lead_to_business";

/**
 * Log an admin action to the audit_log table
 * Non-blocking - failures are logged but don't throw
 */
async function logAdminAction(
  actionType: OutreachActionType,
  entityId: string | null,
  metadata: Record<string, unknown>
): Promise<void> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    await supabase.from("audit_log").insert([{
      admin_user_id: userData.user.id,
      action_type: actionType,
      entity_type: "merchant_lead",
      entity_id: entityId,
      metadata,
    }] as any);
  } catch (error) {
    // Non-blocking - log error but don't throw
    console.error("Failed to log audit action:", error);
  }
}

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

  const lead = data as MerchantLead;

  // Log audit
  await logAdminAction("create_lead", lead.id, {
    name: lead.name,
    category: lead.category,
    postcode_area: lead.postcode_area,
    source: lead.source,
  });

  return lead;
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

  // Get current lead for audit comparison
  const { data: currentLead } = await supabase
    .from("merchant_lead")
    .select("name, stage, assigned_admin_id")
    .eq("id", leadId)
    .single();

  const { data, error } = await supabase
    .from("merchant_lead")
    .update(patch)
    .eq("id", leadId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update lead: ${error.message}`);
  }

  const lead = data as MerchantLead;

  // Only log audit for important field changes
  const importantFields = ["name", "stage", "assigned_admin_id", "category", "postcode_area"];
  const changedFields = Object.keys(patch).filter(
    (key) => importantFields.includes(key) && patch[key as keyof MerchantLeadUpdate] !== undefined
  );

  if (changedFields.length > 0) {
    await logAdminAction("update_lead", leadId, {
      name: lead.name,
      changed_fields: changedFields,
      previous_values: currentLead ? Object.fromEntries(
        changedFields.map((f) => [f, (currentLead as Record<string, unknown>)[f]])
      ) : {},
      new_values: Object.fromEntries(
        changedFields.map((f) => [f, patch[f as keyof MerchantLeadUpdate]])
      ),
    });
  }

  return lead;
}

/**
 * Delete a merchant lead
 */
export async function deleteLead(leadId: string): Promise<void> {
  if (!leadId) {
    throw new Error("Lead ID is required");
  }

  // Get lead name for audit before deletion
  const { data: lead } = await supabase
    .from("merchant_lead")
    .select("name")
    .eq("id", leadId)
    .single();

  const { error } = await supabase
    .from("merchant_lead")
    .delete()
    .eq("id", leadId);

  if (error) {
    throw new Error(`Failed to delete lead: ${error.message}`);
  }

  // Log audit
  await logAdminAction("delete_lead", leadId, {
    name: (lead as { name: string } | null)?.name || "Unknown",
  });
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
    .select("name, stage")
    .eq("id", leadId)
    .single();

  if (fetchError) {
    throw new Error(`Failed to fetch lead: ${fetchError.message}`);
  }

  const oldStage = (currentLead as { stage: LeadStage; name: string }).stage;
  const leadName = (currentLead as { stage: LeadStage; name: string }).name;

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

  // Log audit
  await logAdminAction("change_lead_stage", leadId, {
    name: leadName,
    old_stage: oldStage,
    new_stage: newStage,
    note: note || null,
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

  // Get lead name for audit
  const { data: leadData } = await supabase
    .from("merchant_lead")
    .select("name")
    .eq("id", leadId)
    .single();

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

  // Log audit
  await logAdminAction("set_lead_followup", leadId, {
    name: (leadData as { name: string } | null)?.name || "Unknown",
    next_follow_up_at: nextFollowUpAt,
    note: note || null,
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

  // Get task and lead info for audit
  const { data: taskData } = await supabase
    .from("merchant_onboarding_task")
    .select("lead_id, label")
    .eq("id", taskId)
    .single();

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

  const task = data as MerchantOnboardingTask;

  // Log audit
  if (taskData) {
    await logAdminAction("toggle_onboarding_task", (taskData as { lead_id: string }).lead_id, {
      task_id: taskId,
      task_label: (taskData as { label: string }).label,
      is_completed: isCompleted,
    });
  }

  return task;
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

  const task = data as MerchantOnboardingTask;

  // Log audit
  await logAdminAction("add_onboarding_task", leadId, {
    task_id: task.id,
    task_key: taskKey,
    label: label,
  });

  return task;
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

  // Get lead name for audit
  const { data: leadData } = await supabase
    .from("merchant_lead")
    .select("name, stage")
    .eq("id", leadId)
    .single();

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

  // Log status change activity
  await addLeadActivity(leadId, "status_change", `Lead rejected: ${reason}`, {
    new_stage: "rejected",
    rejection_reason: reason,
  });

  // Log audit
  await logAdminAction("reject_lead", leadId, {
    name: (leadData as { name: string; stage: string } | null)?.name || "Unknown",
    previous_stage: (leadData as { name: string; stage: string } | null)?.stage || "unknown",
    rejection_reason: reason,
    rejection_notes: notes || null,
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

  // Get lead and business info for audit
  const [leadResult, businessResult] = await Promise.all([
    supabase.from("merchant_lead").select("name, stage").eq("id", leadId).single(),
    supabase.from("business").select("name").eq("id", businessId).single(),
  ]);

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

  // Log audit
  await logAdminAction("link_lead_to_business", leadId, {
    lead_name: (leadResult.data as { name: string } | null)?.name || "Unknown",
    business_id: businessId,
    business_name: (businessResult.data as { name: string } | null)?.name || "Unknown",
    previous_stage: (leadResult.data as { stage: string } | null)?.stage || "unknown",
  });

  return data as MerchantLead;
}
