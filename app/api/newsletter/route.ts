import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail("Enter a valid email address.", 400);
  }
  if (body?.consent !== true) {
    return fail("Confirm consent to receive studio emails.", 400);
  }

  const supabase = db();
  const { data: existing } = await supabase
    .from("newsletter_subscribers")
    .select("id")
    .eq("email", email)
    .limit(1);
  if (existing?.length) return NextResponse.json({ ok: true });

  const insert = await supabase.from("newsletter_subscribers").insert({
    email,
    consent: true,
    consented_at: new Date().toISOString(),
  });
  const { error } =
    insert.error && /consent/i.test(insert.error.message)
      ? await supabase.from("newsletter_subscribers").insert({ email })
      : insert;
  if (error && error.code !== "23505") return fail("Could not save your email.", 500);
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Please sign in.", 401);

  const supabase = db();
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return fail("Please sign in.", 401);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (!["admin", "owner", "super_admin", "manager"].includes(profile?.role ?? "")) return fail("Admins only.", 403);

  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, source, subscribed_at")
    .order("subscribed_at", { ascending: false });
  if (error) return fail("Could not load subscribers.", 500);
  return NextResponse.json({ subscribers: data });
}
