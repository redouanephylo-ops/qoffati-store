import { corsHeaders, jsonOk, jsonError, createServiceClient } from '../_shared/db.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { phone } = await req.json();
    if (!phone) return jsonError('Missing phone', 400);

    const normalized = String(phone).replace(/\D/g, '');
    if (!/^0[5-7][0-9]{8}$/.test(normalized)) {
      return jsonError('Invalid phone', 400);
    }

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('wallets')
      .select('balance')
      .eq('phone', normalized)
      .maybeSingle();

    if (error) return jsonError('Query failed', 500);

    return jsonOk({ balance: data ? Number(data.balance) : 0 });
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
