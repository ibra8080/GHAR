import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isEmail, isUuid, text } from "@/lib/formInput";

const DAY_MS = 24 * 60 * 60 * 1000;

// Public donate form. Creates or updates an unfinished donation ("abandoned") and returns only its id.
// Marking a donation as completed is possible only from the admin panel or a payment webhook.
export async function POST(req: NextRequest) {
  try {
    const input = await req.json();
    const amount = Math.round(Number(input.amount) * 100) / 100;
    const wantsReceipt = input.wants_receipt === true;
    const row = {
      name: text(input.name, 200),
      email: text(input.email, 254).toLowerCase(),
      amount,
      donation_type: input.donation_type === "monthly" ? "monthly" : "once",
      project: text(input.project, 200) || "general",
      payment_method: ["paypal", "bank", "card"].includes(input.payment_method) ? input.payment_method : "paypal",
      wants_receipt: wantsReceipt,
      address: wantsReceipt ? text(input.address, 500) || null : null,
      status: "abandoned",
    };
    if (!row.name || !isEmail(row.email) || !Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    if (isUuid(input.id)) {
      const { data, error } = await supabase
        .from("donors")
        .update(row)
        .eq("id", input.id)
        .eq("status", "abandoned")
        .gte("created_at", new Date(Date.now() - DAY_MS).toISOString())
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (data) return NextResponse.json({ id: data.id });
      // Not editable any more (already processed or too old): save it as a new donation below.
    }

    const { data, error } = await supabase
      .from("donors")
      .insert([{ ...row, country: text(input.country, 100), city: text(input.city, 100) }])
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error("Save donation error:", error);
    return NextResponse.json({ error: "Failed to save donation" }, { status: 500 });
  }
}
