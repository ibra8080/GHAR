import { NextRequest, NextResponse } from 'next/server';
import { safeEqual } from '@/lib/apiAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { sendDonationEmail } from '@/lib/sendDonationEmail';
import { paymentMatches, readPayPalEvent } from '@/lib/paypalEvent';

// Donations that may still be confirmed. Completed ones stay as they are (PayPal repeats events),
// cancelled ones are left for the admin.
const OPEN_STATUSES = ['pending', 'abandoned', 'abandoned2', 'expired'];

function verifyPayPalWebhook(req: NextRequest): boolean {
  const secret = new URL(req.url).searchParams.get('secret');
  return safeEqual(secret, process.env.PAYPAL_WEBHOOK_SECRET);
}

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(req: NextRequest) {
  if (!verifyPayPalWebhook(req)) {
    console.error('Invalid PayPal webhook secret');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    const event = await req.json();
    console.log('PayPal webhook event:', event.event_type);

    const payment = readPayPalEvent(event);
    if (!payment) return NextResponse.json({ received: true });

    const supabase = getSupabaseAdmin();
    const lookup = payment.donorId
      ? { column: 'id', value: payment.donorId }
      : payment.subscriptionId
      ? { column: 'paypal_tx_id', value: payment.subscriptionId }
      : null;
    if (!lookup) {
      console.warn('PayPal payment without a donation id: confirm by hand', payment.transactionId);
      return NextResponse.json({ received: true });
    }

    const { data: donor, error } = await supabase
      .from('donors')
      .select('*')
      .eq(lookup.column, lookup.value)
      .maybeSingle();
    if (error) throw error;

    if (!donor || donor.payment_method !== 'paypal' || !OPEN_STATUSES.includes(donor.status)) {
      console.log('PayPal event changes no donation', payment.transactionId ?? payment.subscriptionId);
      return NextResponse.json({ received: true });
    }

    // Subscription started but not paid yet: remember its id so that the first payment finds the donation.
    if (payment.amount === null) {
      const { error: linkError } = await supabase
        .from('donors')
        .update({ paypal_tx_id: payment.subscriptionId })
        .eq('id', donor.id);
      if (linkError) throw linkError;
      return NextResponse.json({ received: true });
    }

    if (!paymentMatches(payment, donor.amount)) {
      console.warn('PayPal amount or currency differs from the donation: confirm by hand', donor.id);
      return NextResponse.json({ received: true });
    }

    const update: Record<string, unknown> = {
      status: 'completed',
      paypal_tx_id: payment.transactionId ?? payment.subscriptionId,
    };
    // Same follow-up as when an admin confirms a monthly donation.
    if (donor.donation_type === 'monthly' && !donor.is_recurring_master && !donor.parent_donor_id) {
      const nextDate = new Date();
      nextDate.setMonth(nextDate.getMonth() + 1);
      update.is_recurring_master = true;
      update.recurring_active = true;
      update.next_charge_date = nextDate.toISOString().split('T')[0];
    }

    // The status filter makes sure that two events at the same moment confirm (and e-mail) only once.
    const { data: confirmed, error: updateError } = await supabase
      .from('donors')
      .update(update)
      .eq('id', donor.id)
      .in('status', OPEN_STATUSES)
      .select('*')
      .maybeSingle();
    if (updateError) throw updateError;

    // Donors who asked for a notice are handled like bank transfers: the admin reviews and sends it (with the PDFs).
    // Everyone else gets the plain confirmation email (no attachment) right away.
    if (confirmed && !confirmed.wants_receipt) {
      try {
        await sendDonationEmail(confirmed, 'de');
      } catch (emailError) {
        console.error('Donation confirmed, but the e-mail failed:', confirmed.id, emailError);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    // PayPal sends the event again after an error.
    console.error('PayPal webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
