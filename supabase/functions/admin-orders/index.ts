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
    const ok = await requireAdmin(req);
    if (!ok) return jsonError('Unauthorized', 401);

    if (req.method !== 'GET') return jsonError('Method not allowed', 405);

    const url = new URL(req.url);
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') ?? 100)));
    const supabase = createServiceClient();

    const [{ data: orders, error }, { data: products, error: pErr }] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(limit),
      supabase.from('products').select('id, name, price, cost_price, variants'),
    ]);
    if (error || pErr) return jsonError('Query failed', 500);

    // cost ratio = cost_price / sale price (per unit); line cost = line amount × ratio
    const ratioByName = new Map<string, number | null>();
    for (const p of products ?? []) {
      const cost = p.cost_price === null ? null : Number(p.cost_price);
      const ratio = cost === null ? null : cost / Math.max(Number(p.price), 0.000001);
      ratioByName.set(p.name, ratio);
      for (const v of (p.variants ?? []) as { label: string }[]) {
        ratioByName.set(`${p.name}||${v.label}`, ratio);
      }
    }

    const enriched = (orders ?? []).map((o) => {
      const items = Array.isArray(o.items) ? o.items : [];
      let costSum = 0;
      let known = items.length > 0;
      for (const it of items) {
        const key = it.variant_label ? `${it.name}||${it.variant_label}` : it.name;
        const ratio = ratioByName.has(key) ? ratioByName.get(key)! : (ratioByName.get(it.name) ?? null);
        if (ratio === null || ratio === undefined) { known = false; continue; }
        costSum += Number(it.amount) * ratio;
      }
      const revenue = Number(o.total);
      return { ...o, profit: known ? Math.round((revenue - costSum) * 100) / 100 : null };
    });

    return jsonOk({ orders: enriched });
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
