import {
  corsHeaders,
  jsonOk,
  jsonError,
  createServiceClient,
  requireAdmin,
} from '../_shared/db.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (!(await requireAdmin(req))) return jsonError('Unauthorized', 401);

    const { order_id, status } = await req.json();
    if (!order_id || !status) return jsonError('Missing fields', 400);

    const supabase = createServiceClient();

    if (status !== 'delivered') {
      const { error } = await supabase.from('orders').update({ status }).eq('id', order_id);
      if (error) return jsonError('Update failed', 500);
      return jsonOk({ updated: true, credited: false });
    }

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('id, phone, total, status, cashback_credited')
      .eq('id', order_id)
      .maybeSingle();

    if (orderErr || !order) return jsonError('Order not found', 404);
    if (order.status === 'delivered') return jsonOk({ updated: true, credited: false, reason: 'already_delivered' });

    const { error: statusErr } = await supabase
      .from('orders')
      .update({ status: 'delivered' })
      .eq('id', order_id);
    if (statusErr) return jsonError('Update failed', 500);

    // Atomic claim: only one call can flip cashback_credited for this order.
    const { data: claimed, error: claimErr } = await supabase
      .from('orders')
      .update({ cashback_credited: true })
      .eq('id', order_id)
      .eq('cashback_credited', false)
      .select()
      .maybeSingle();

    if (claimErr) return jsonError('Claim failed', 500);
    if (!claimed) return jsonOk({ updated: true, credited: false, reason: 'already_credited' });

    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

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
          .update({ balance: Number(wallet.balance) + 50, updated_at: new Date().toISOString() })
          .eq('phone', order.phone);
        if (updErr) return jsonError('Wallet update failed', 500);
      }
      return jsonOk({ updated: true, credited: true, balance_added: 50, delivered_total: deliveredTotal });
    }

    return jsonOk({ updated: true, credited: false, delivered_total: deliveredTotal });
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
