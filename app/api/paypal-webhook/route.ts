import { NextRequest, NextResponse } from 'next/server';
import { safeEqual } from '@/lib/apiAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { sendDonationEmail } from '@/lib/sendDonationEmail';

function verifyPayPalWebhook(req: NextRequest): boolean {
  const secret = new URL(req.url).searchParams.get('secret');
  return safeEqual(secret, process.env.PAYPAL_WEBHOOK_SECRET);
}

async function sendInvoiceEmail(donor: Parameters<typeof sendDonationEmail>[0]) {
  try {
    await sendDonationEmail(donor, 'de');
  } catch (error) {
    console.error('Send invoice error:', error);
  }
}

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();

    // التحقق من صحة الـ Webhook
    const isValid = verifyPayPalWebhook(req);
    if (!isValid) {
      console.error('Invalid PayPal webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const event = JSON.parse(body);
    const eventType = event.event_type;

    console.log('PayPal Webhook event:', eventType);

    // One-time donation completed
    if (eventType === 'PAYMENT.CAPTURE.COMPLETED' || eventType === 'PAYMENT.SALE.COMPLETED') {
      const amount = parseFloat(event.resource?.amount?.value ||
                                event.resource?.amount?.total || '0');

      // البحث عن التبرع في Supabase
      const { data: donors } = await supabase
        .from('donors')
        .select('*')
        .eq('status', 'pending')
        .eq('payment_method', 'paypal')
        .gte('amount', amount - 1)
        .lte('amount', amount + 1)
        .order('created_at', { ascending: false })
        .limit(1);

      if (donors && donors.length > 0) {
        const donor = donors[0];
        await supabase
          .from('donors')
          .update({ status: 'completed' })
          .eq('id', donor.id);

        await sendInvoiceEmail(donor);
      }
    }

    // Monthly subscription activated
    if (eventType === 'BILLING.SUBSCRIPTION.ACTIVATED') {
      const { data: donors } = await supabase
        .from('donors')
        .select('*')
        .eq('status', 'pending')
        .eq('payment_method', 'paypal')
        .eq('donation_type', 'monthly')
        .order('created_at', { ascending: false })
        .limit(1);

      if (donors && donors.length > 0) {
        const donor = donors[0];
        await supabase
          .from('donors')
          .update({ status: 'completed' })
          .eq('id', donor.id);

        await sendInvoiceEmail(donor);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}