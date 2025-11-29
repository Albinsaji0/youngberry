import { supabase } from "@/integrations/supabase/client";

export type UserRole = "student" | "business" | "admin" | "customer";

export async function getUserRole(userId: string): Promise<UserRole | null> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .single();

  if (error || !data) return null;
  return data.role as UserRole;
}

export function getRoleRedirectPath(role: UserRole): string {
  switch (role) {
    case "student":
      return "/student/home";
    case "business":
      return "/business/dashboard";
    case "admin":
      return "/admin/dashboard";
    case "customer":
      return "/customer/home";
    default:
      return "/login";
  }
}
