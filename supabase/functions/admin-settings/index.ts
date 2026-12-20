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

    if (req.method === 'POST') {
      const { key, value } = await req.json();
      if (!key || typeof value !== 'string') return jsonError('Invalid payload', 400);
      if (!/^[a-z0-9_]+$/i.test(key)) return jsonError('Invalid key', 400);

      const supabase = createServiceClient();
      const { error } = await supabase
        .from('settings')
        .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      if (error) return jsonError('Save failed', 500);
      return jsonOk({ saved: true });
    }

    return jsonError('Method not allowed', 405);
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
