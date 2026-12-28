import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CV_BUCKET, isCvType } from "@/lib/volunteerCv";

// Public volunteer form: permission to upload one file under a random name. It allows no reading.
// The bucket itself only accepts PDF and Word files up to the size limit.
export async function POST(req: Request) {
  const { type } = await req.json().catch(() => ({}));
  if (!isCvType(type)) return NextResponse.json({ error: "Unknown file type" }, { status: 400 });

  try {
    const { data, error } = await getSupabaseAdmin()
      .storage.from(CV_BUCKET)
      .createSignedUploadUrl(`${randomUUID()}.${type}`);
    if (error) throw error;
    return NextResponse.json({ path: data.path, token: data.token });
  } catch (error) {
    console.error("CV upload permission error:", error);
    return NextResponse.json({ error: "Upload not available" }, { status: 500 });
  }
}
