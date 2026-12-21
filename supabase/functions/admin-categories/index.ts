import {
  corsHeaders,
  jsonOk,
  jsonError,
  createServiceClient,
  requireAdmin,
} from '../_shared/db.ts';

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return base || `cat-${Date.now().toString(36)}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (!(await requireAdmin(req))) return jsonError('Unauthorized', 401);

    const supabase = createServiceClient();

    if (req.method === 'GET') {
      const [{ data: cats, error: cErr }, { data: subs, error: sErr }] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase.from('subcategories').select('*').order('sort_order'),
      ]);
      if (cErr || sErr) return jsonError('Query failed', 500);
      return jsonOk({ categories: cats ?? [], subcategories: subs ?? [] });
    }

    if (req.method === 'POST') {
      const { type, category_id, name_ar, name_fr } = await req.json();
      const ar = String(name_ar ?? '').trim();
      if (!ar) return jsonError('Missing name_ar', 400);
      const fr = String(name_fr ?? '').trim() || ar;

      if (type === 'category') {
        const slug = slugify(fr);
        const { data, error } = await supabase
          .from('categories')
          .insert({ slug, name_ar: ar, name_fr: fr })
          .select()
          .maybeSingle();
        if (error) return jsonError('Insert failed', 500);
        return jsonOk({ category: data });
      }

      if (type === 'subcategory') {
        const catId = String(category_id ?? '');
        if (!catId) return jsonError('Missing category_id', 400);
        const { data: parent, error: pErr } = await supabase
          .from('categories')
          .select('id, name_fr')
          .eq('id', catId)
          .maybeSingle();
        if (pErr || !parent) return jsonError('Category not found', 404);
        const slug = slugify(`${parent.name_fr}-${fr}`);
        const { data, error } = await supabase
          .from('subcategories')
          .insert({ category_id: catId, slug, name_ar: ar, name_fr: fr })
          .select()
          .maybeSingle();
        if (error) return jsonError('Insert failed', 500);
        return jsonOk({ subcategory: data });
      }

      return jsonError('Invalid type', 400);
    }

    if (req.method === 'PATCH') {
      const { type, id, name_ar, name_fr, is_active } = await req.json();
      if (!id) return jsonError('Missing id', 400);
      const table = type === 'category' ? 'categories' : type === 'subcategory' ? 'subcategories' : null;
      if (!table) return jsonError('Invalid type', 400);

      const patch: Record<string, unknown> = {};
      if (name_ar !== undefined && String(name_ar).trim()) patch.name_ar = String(name_ar).trim();
      if (name_fr !== undefined && String(name_fr).trim()) patch.name_fr = String(name_fr).trim();
      if (is_active !== undefined) patch.is_active = Boolean(is_active);
      if (Object.keys(patch).length === 0) return jsonError('Nothing to update', 400);

      const { error } = await supabase.from(table).update(patch).eq('id', String(id));
      if (error) return jsonError('Update failed', 500);
      return jsonOk({ updated: true });
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      const type = url.searchParams.get('type');
      const id = url.searchParams.get('id');
      if (!id || (type !== 'category' && type !== 'subcategory')) {
        return jsonError('Invalid params', 400);
      }
      if (type === 'category') {
        // Block deleting a category that still has subcategories (protect structure)
        const { count, error: cntErr } = await supabase
          .from('subcategories')
          .select('id', { count: 'exact', head: true })
          .eq('category_id', id);
        if (cntErr) return jsonError('Query failed', 500);
        if ((count ?? 0) > 0) return jsonError('Category has subcategories', 409);
        const { error } = await supabase.from('categories').delete().eq('id', id);
        if (error) return jsonError('Delete failed', 500);
      } else {
        const { error } = await supabase.from('subcategories').delete().eq('id', id);
        if (error) return jsonError('Delete failed', 500);
      }
      return jsonOk({ deleted: true });
    }

    return jsonError('Method not allowed', 405);
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
