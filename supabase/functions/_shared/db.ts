import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Token',
};

export function jsonOk(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function createServiceClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url!, key!);
}

export function getPhoneFromRequest(req: Request): string | null {
  const url = new URL(req.url);
  const q = url.searchParams.get('phone');
  if (q) return q.replace(/\D/g, '');
  return null;
}

export async function getAdminPassword(): Promise<string | null> {
  const supabase = createServiceClient();
  const { data } = await supabase.schema('vault').from('decrypted_secrets')
    .select('decrypted_secret')
    .eq('name', 'goufti-admin-password')
    .maybeSingle();
  return data?.decrypted_secret ?? null;
}

export async function requireAdmin(req: Request): Promise<boolean> {
  const token = req.headers.get('X-Admin-Token') ?? '';
  if (!token) return false;
  const adminPassword = await getAdminPassword();
  return Boolean(adminPassword) && token === adminPassword;
}
