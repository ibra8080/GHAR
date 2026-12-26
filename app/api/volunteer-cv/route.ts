import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CV_BUCKET } from "@/lib/volunteerCv";

// Public volunteer form: permission to upload one file under a random name. It allows no reading.
// The bucket itself only accepts PDF files up to the size limit.
export async function POST() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .storage.from(CV_BUCKET)
      .createSignedUploadUrl(`${randomUUID()}.pdf`);
    if (error) throw error;
    return NextResponse.json({ path: data.path, token: data.token });
  } catch (error) {
    console.error("CV upload permission error:", error);
    return NextResponse.json({ error: "Upload not available" }, { status: 500 });
  }
}
