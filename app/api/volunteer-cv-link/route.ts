import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/apiAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { text } from "@/lib/formInput";
import { CV_BUCKET, storedCvPath } from "@/lib/volunteerCv";

const VALID_SECONDS = 5 * 60;

// Admin only: a link to one volunteer's CV that stops working after a few minutes.
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const { volunteerId } = await req.json();
    const supabase = getSupabaseAdmin();
    const { data: volunteer, error } = await supabase
      .from("volunteers")
      .select("cv_url")
      .eq("id", text(volunteerId, 100))
      .maybeSingle();
    if (error) throw error;

    const path = storedCvPath(volunteer?.cv_url);
    if (!path) return NextResponse.json({ error: "No CV" }, { status: 404 });

    const { data, error: linkError } = await supabase.storage.from(CV_BUCKET).createSignedUrl(path, VALID_SECONDS);
    if (linkError) throw linkError;
    return NextResponse.json({ url: data.signedUrl });
  } catch (error) {
    console.error("CV link error:", error);
    return NextResponse.json({ error: "Could not open the CV" }, { status: 500 });
  }
}
