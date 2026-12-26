import { createClient } from '@supabase/supabase-js';

// Browser client for the admin pages. Runs as the signed-in user, RLS decides what they can access.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function adminPost(url: string, body: unknown): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  return fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session?.access_token ?? ''}`,
    },
    body: JSON.stringify(body),
  });
}
