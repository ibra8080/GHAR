import { timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from './supabaseAdmin';

const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

export function safeEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

// Returns null when the caller is a signed-in admin, otherwise the response to send back.
export async function requireAdmin(req: Request): Promise<NextResponse | null> {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return unauthorized();

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return unauthorized();

  const { data: admin } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle();
  return admin ? null : NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

// Vercel sends "Authorization: Bearer <CRON_SECRET>" with every cron request.
export function requireCron(req: Request): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return unauthorized();
  return safeEqual(req.headers.get('authorization'), `Bearer ${secret}`) ? null : unauthorized();
}
