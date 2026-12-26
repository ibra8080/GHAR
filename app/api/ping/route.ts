import { requireCron } from "@/lib/apiAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const denied = requireCron(req);
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdmin();
    await supabase.from("contact_messages").select("id").limit(1);
    return NextResponse.json({ status: "ok", timestamp: new Date().toISOString() });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}