import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { verifyAndUpdatePaystackPayment } from "@/lib/paystack-payment";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!["admin", "owner", "super_admin", "manager"].includes(profile?.role ?? "")) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await request.json()) as { eventId?: string; reference?: string };
  const reference = String(body.reference || "").trim();
  if (!reference) {
    return NextResponse.json({ error: "Payment reference is missing." }, { status: 400 });
  }

  try {
    const result = await verifyAndUpdatePaystackPayment(reference);
    const admin = getSupabaseAdmin();
    if (body.eventId) {
      await admin
        .from("webhook_events")
        .update({ status: "replayed", processed_at: new Date().toISOString(), error_message: null })
        .eq("id", body.eventId);
    }
    await admin.from("admin_audit_log").insert({
      actor_id: user.id,
      actor_email: user.email,
      action: "replay_webhook",
      target_type: "webhook_events",
      target_id: body.eventId ?? reference,
    });
    return NextResponse.json({ replayed: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Replay failed." },
      { status: 500 }
    );
  }
}
