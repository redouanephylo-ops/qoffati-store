import {
  corsHeaders,
  jsonOk,
  jsonError,
  createServiceClient,
  requireAdmin,
} from '../_shared/db.ts';

interface Variant {
  label: string;
  price_delta: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const ok = await requireAdmin(req);
    if (!ok) return jsonError('Unauthorized', 401);

    const supabase = createServiceClient();

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) return jsonError('Query failed', 500);
      return jsonOk({ products: data ?? [] });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const name = String(body.name ?? '').trim();
      const price = Number(body.price);
      if (!name || !Number.isFinite(price) || price <= 0) {
        return jsonError('Invalid name or price', 400);
      }
      const cost = body.cost_price === null || body.cost_price === '' || body.cost_price === undefined
        ? null
        : Number(body.cost_price);
      if (cost !== null && (!Number.isFinite(cost) || cost < 0)) {
        return jsonError('Invalid cost_price', 400);
      }

      const { data, error } = await supabase
        .from('products')
        .insert({
          name,
          description: String(body.description ?? '').trim(),
          category: String(body.category ?? 'basics'),
          price,
          unit: body.sale_by_weight ? 'kg' : 'piece',
          sale_by_piece: Boolean(body.sale_by_piece),
          sale_by_weight: Boolean(body.sale_by_weight),
          sale_by_budget: Boolean(body.sale_by_budget),
          variants: Array.isArray(body.variants) ? body.variants : [],
          image_url: body.image_url ? String(body.image_url) : null,
          brand: String(body.brand ?? '').trim(),
          size_label: String(body.size_label ?? '').trim(),
          category_id: body.category_id ? String(body.category_id) : null,
          subcategory_id: body.subcategory_id ? String(body.subcategory_id) : null,
          is_active: true,
        })
        .select();
      if (error) return jsonError('Insert failed', 500);

      const product = data?.[0];
      if (product && cost !== null) {
        const { error: costErr } = await supabase
          .from('products')
          .update({ cost_price: cost })
          .eq('id', product.id);
        if (costErr) return jsonError('Cost save failed', 500);
      }
      return jsonOk({ product });
    }

    if (req.method === 'PATCH') {
      const body = await req.json();
      const id = String(body.id ?? '');
      if (!id) return jsonError('Missing id', 400);

      const patch: Record<string, unknown> = {};
      if (body.name !== undefined) patch.name = String(body.name).trim();
      if (body.description !== undefined) patch.description = String(body.description).trim();
      if (body.category !== undefined) patch.category = String(body.category);
      if (body.price !== undefined) {
        const price = Number(body.price);
        if (!Number.isFinite(price) || price <= 0) return jsonError('Invalid price', 400);
        patch.price = price;
      }
      if (body.sale_by_piece !== undefined) patch.sale_by_piece = Boolean(body.sale_by_piece);
      if (body.sale_by_weight !== undefined) patch.sale_by_weight = Boolean(body.sale_by_weight);
      if (body.sale_by_budget !== undefined) patch.sale_by_budget = Boolean(body.sale_by_budget);
      if (body.variants !== undefined) patch.variants = Array.isArray(body.variants) ? body.variants : [];
      if (body.image_url !== undefined) patch.image_url = body.image_url ? String(body.image_url) : null;
      if (body.brand !== undefined) patch.brand = String(body.brand).trim();
      if (body.size_label !== undefined) patch.size_label = String(body.size_label).trim();
      if (body.category_id !== undefined) patch.category_id = body.category_id ? String(body.category_id) : null;
      if (body.subcategory_id !== undefined) patch.subcategory_id = body.subcategory_id ? String(body.subcategory_id) : null;
      if (body.is_active !== undefined) patch.is_active = Boolean(body.is_active);
      if (body.cost_price !== undefined) {
        const cost = body.cost_price === null || body.cost_price === ''
          ? null
          : Number(body.cost_price);
        if (cost !== null && (!Number.isFinite(cost) || cost < 0)) {
          return jsonError('Invalid cost_price', 400);
        }
        patch.cost_price = cost;
      }

      const { error } = await supabase.from('products').update(patch).eq('id', id);
      if (error) return jsonError('Update failed', 500);
      return jsonOk({ updated: true });
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      const id = url.searchParams.get('id');
      if (!id) return jsonError('Missing id', 400);
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) return jsonError('Delete failed', 500);
      return jsonOk({ deleted: true });
    }

    return jsonError('Method not allowed', 405);
  } catch (_e) {
    return jsonError('Unexpected error', 500);
  }
});
