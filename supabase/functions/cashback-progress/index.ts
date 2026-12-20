import {
  corsHeaders,
  getPhoneFromRequest,
  jsonError,
  jsonOk,
  createServiceClient,
} from '../_shared/db.ts';

function monthStart(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const phone = getPhoneFromRequest(req);
    if (!phone) return jsonError('Missing phone', 400);

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('orders')
      .select('total, cashback_credited')
      .eq('phone', phone)
      .eq('status', 'delivered')
      .gte('created_at', monthStart());

    if (error) return jsonError('Query failed', 500);

    const orders = data ?? [];
    const deliveredTotal = orders.reduce((s, o) => s + Number(o.total), 0);
    const credited = orders.some((o) => o.cashback_credited);

    return jsonOk({
      delivered_total: deliveredTotal,
      credited_this_month: credited,
    });
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
