import { supabase } from "@/integrations/supabase/client";

type EventType =
  | "deal_view"
  | "deal_redeem"
  | "deal_favourite"
  | "deal_delivery_click"
  | "deal_modal_open"
  | "menu_tab_view"
  | "business_favourite"
  | "deal_create"
  | "deal_pause"
  | "deal_resume"
  | "boost_use"
  | "business_create"
  | "business_suspend"
  | "business_unsuspend"
  | "deal_force_pause"
  | "report_resolve"
  | "user_signup"
  | "user_login";

type EntityType = "deal" | "business" | "user" | "report" | "boost";

interface TrackEventParams {
  eventType: EventType;
  entityType?: EntityType;
  entityId?: string;
  metadata?: Record<string, any>;
}

/**
 * Track an event in the event_log table
 * This is fire-and-forget - errors are logged but don't block the user flow
 */
export const trackEvent = async ({
  eventType,
  entityType,
  entityId,
  metadata
}: TrackEventParams): Promise<void> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Get user role if available
    let role: string | null = null;
    if (user) {
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();
      
      role = roleData?.role || null;
    }

    // Insert event (fire and forget)
    await supabase.from("event_log").insert({
      user_id: user?.id || null,
      role,
      event_type: eventType,
      entity_type: entityType,
      entity_id: entityId,
      metadata: metadata || {}
    });
  } catch (error) {
    // Log to console but don't throw - tracking failures shouldn't break user flows
    console.error("Event tracking error:", error);
  }
};

/**
 * Check if user has recently performed an action (spam prevention)
 * @param actionKey - Unique key for the action type
 * @param cooldownMs - Cooldown period in milliseconds
 * @returns true if action is allowed, false if still in cooldown
 */
export const checkActionCooldown = (
  actionKey: string,
  cooldownMs: number = 1000
): boolean => {
  const lastActionKey = `last_action_${actionKey}`;
  const lastAction = localStorage.getItem(lastActionKey);
  
  if (!lastAction) {
    localStorage.setItem(lastActionKey, Date.now().toString());
    return true;
  }
  
  const timeSinceLastAction = Date.now() - parseInt(lastAction);
  
  if (timeSinceLastAction < cooldownMs) {
    return false;
  }
  
  localStorage.setItem(lastActionKey, Date.now().toString());
  return true;
};

/**
 * Reset action cooldown (useful after successful completion)
 */
export const resetActionCooldown = (actionKey: string): void => {
  localStorage.removeItem(`last_action_${actionKey}`);
};

// TODO: integrate external analytics provider here
// export const trackAnalyticsEvent = (event: string, properties: any) => {
//   // Integration with Google Analytics, Mixpanel, etc.
// };
