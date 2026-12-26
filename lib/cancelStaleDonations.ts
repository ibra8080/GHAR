import type { SupabaseClient } from "@supabase/supabase-js";

const STALE_AFTER_DAYS = 30;

// Donations that were never confirmed become "cancelled" 30 days after they were created (no e-mail):
// - "pending", whatever the payment method
// - "abandoned" bank transfers, because the reminder steps leave them out and they would stay open forever
// Active recurring donations are never touched.
export async function cancelStaleDonations(supabase: SupabaseClient, now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - STALE_AFTER_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("donors")
    .update({ status: "cancelled" })
    .lt("created_at", cutoff)
    .not("is_recurring_master", "is", true)
    .or("status.eq.pending,and(status.eq.abandoned,payment_method.eq.bank)")
    .select("id");
  if (error) throw error;

  return data.length;
}
