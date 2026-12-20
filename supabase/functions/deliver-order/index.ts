import { corsHeaders, jsonOk, jsonError, createServiceClient } from '../_shared/db.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { order_id, token } = await req.json();
    if (!order_id || !token) return jsonError('Missing fields', 400);

    // The token is the operator's admin password, checked against the vault.
    const adminPassword = await getAdminPassword();
    if (!adminPassword || token !== adminPassword) {
      return jsonError('Unauthorized', 401);
    }

    const supabase = createServiceClient();

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('id, phone, total, status, cashback_credited')
      .eq('id', order_id)
      .maybeSingle();

    if (orderErr || !order) return jsonError('Order not found', 404);
    if (order.status !== 'delivered') return jsonError('Order is not delivered', 400);

    // Atomic claim: only one call can flip cashback_credited for this order.
    const { data: claimed, error: claimErr } = await supabase
      .from('orders')
      .update({ cashback_credited: true })
      .eq('id', order_id)
      .eq('cashback_credited', false)
      .select()
      .maybeSingle();

    if (claimErr) return jsonError('Claim failed', 500);
    if (!claimed) return jsonOk({ credited: false, reason: 'already_credited' });

    // Current month totals for this phone
    const now = new Date();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
    ).toISOString();

    const { data: orders, error: totErr } = await supabase
      .from('orders')
      .select('total')
      .eq('phone', order.phone)
      .eq('status', 'delivered')
      .gte('created_at', monthStart);

    if (totErr) return jsonError('Query failed', 500);

    const deliveredTotal = (orders ?? []).reduce((s, o) => s + Number(o.total), 0);

    if (deliveredTotal >= 1000) {
      const { data: wallet } = await supabase
        .from('wallets')
        .select('balance')
        .eq('phone', order.phone)
        .maybeSingle();

      if (!wallet) {
        const { error: insErr } = await supabase
          .from('wallets')
          .insert({ phone: order.phone, balance: 50 });
        if (insErr) return jsonError('Wallet insert failed', 500);
      } else {
        const { error: updErr } = await supabase
          .from('wallets')
          .update({ balance: Number(wallet.balance) + 50 })
          .eq('phone', order.phone);
        if (updErr) return jsonError('Wallet update failed', 500);
      }
      return jsonOk({ credited: true, balance_added: 50 });
    }

    return jsonOk({ credited: true, balance_added: 0, delivered_total: deliveredTotal });
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});

async function getAdminPassword(): Promise<string | null> {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;
  const { createClient } = await import('npm:@supabase/supabase-js@2.57.4');
  const admin = createClient(url, key);
  const { data } = await admin.schema('vault').from('decrypted_secrets')
    .select('decrypted_secret')
    .eq('name', 'goufti-admin-password')
    .maybeSingle();
  return data?.decrypted_secret ?? null;
}
