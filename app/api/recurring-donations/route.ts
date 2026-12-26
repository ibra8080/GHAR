import { requireCron } from "@/lib/apiAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const denied = requireCron(req);
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdmin();
    const today = new Date().toISOString().split("T")[0];

    // Also catch up on charges missed in the last 7 days (e.g. a failed cron run).
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    const { data: masters, error } = await supabase
      .from("donors")
      .select("*")
      .eq("is_recurring_master", true)
      .eq("recurring_active", true)
      .gte("next_charge_date", weekAgo)
      .lte("next_charge_date", today);
    if (error) throw error;

    if (!masters || masters.length === 0) {
      return NextResponse.json({ status: "ok", generated: 0 });
    }

    for (const master of masters) {
      await supabase.from("donors").insert([{
        name: master.name,
        email: master.email,
        amount: master.amount,
        donation_type: master.donation_type,
        project: master.project,
        payment_method: master.payment_method,
        status: "recurring_due",
        country: master.country,
        parent_donor_id: master.id,
      }]);

      const nextDate = new Date(master.next_charge_date);
      nextDate.setMonth(nextDate.getMonth() + 1);
      await supabase
        .from("donors")
        .update({ next_charge_date: nextDate.toISOString().split("T")[0] })
        .eq("id", master.id);
    }

    return NextResponse.json({ status: "ok", generated: masters.length });
  } catch (_error) {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}