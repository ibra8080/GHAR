import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendDonationEmail } from "@/lib/sendDonationEmail";

export async function POST(req: NextRequest) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Webhook signature failed" }, { status: 400 });
  }

  if (
    event.type === "payment_intent.succeeded" ||
    event.type === "invoice.payment_succeeded"
  ) {
    const object = event.data.object as Stripe.PaymentIntent | Stripe.Invoice;
    const donorId = object.metadata?.donorId;

    if (donorId) {
      const supabase = getSupabaseAdmin();
      // جلب بيانات المتبرع
      const { data: donor } = await supabase
        .from("donors")
        .select("*")
        .eq("id", donorId)
        .single();

      // تحديث الـ status
      await supabase
        .from("donors")
        .update({ status: "completed", paypal_tx_id: object.id })
        .eq("id", donorId);

      // إرسال الفاتورة تلقائياً
      if (donor) {
        try {
          await sendDonationEmail(donor, 'de');
        } catch (_error) {
          console.error('Failed to send invoice:', _error);
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}