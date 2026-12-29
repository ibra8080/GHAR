import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/apiAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { sendDonationEmail } from '@/lib/sendDonationEmail';

// Admin only. The recipient and receipt data always come from the database, never from the request.
export async function POST(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const { donorId, lang } = await req.json();
    const { data: donor } = await getSupabaseAdmin()
      .from('donors')
      .select('*')
      .eq('id', donorId)
      .maybeSingle();
    if (!donor) return NextResponse.json({ error: 'Donor not found' }, { status: 404 });

    const { archived } = await sendDonationEmail(donor, lang === 'en' ? 'en' : 'de', true);
    return NextResponse.json({ success: true, archived });
  } catch (error) {
    console.error('Send invoice error:', error);
    return NextResponse.json({ error: 'Failed to send invoice' }, { status: 500 });
  }
}
