import {
  corsHeaders,
  jsonOk,
  jsonError,
  createServiceClient,
  getPhoneFromRequest,
} from '../_shared/db.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const phone = getPhoneFromRequest(req);
    if (!phone) return jsonError('Missing phone', 400);
    if (!/^0[5-7][0-9]{8}$/.test(phone)) return jsonError('Invalid phone', 400);

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('orders')
      .select('items')
      .eq('phone', phone)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) return jsonError('Query failed', 500);
    return jsonOk({ items: data?.items ?? null });
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
