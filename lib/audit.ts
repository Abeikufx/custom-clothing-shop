import { supabase } from "@/lib/supabase";

export async function logAdminAction(
  action: string,
  targetType: string,
  targetId?: string,
  details?: Record<string, unknown>
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("admin_audit_log").insert({
    actor_id: user.id,
    actor_email: user.email,
    action,
    target_type: targetType,
    target_id: targetId ?? null,
    details: details ?? {},
  });
}
