/*
# متجر قُفّتي — إنشاء جداول المتجر

1. جداول جديدة
- `products`: المنتجات (اسم، تصنيف، سعر، وحدة، طرق البيع المتاحة، الشركات/الأحجام، صورة)
  - `sale_by_piece` / `sale_by_weight` / `sale_by_budget`: مربعات اختيار طرق البيع الثلاث
  - `variants`: مصفوفة JSON للشركات/الأحجام (مثال: [{"label":"1 لتر","price_delta":0}])
  - `image_url`: صورة المنتج
- `orders`: الطلبات الواردة (الاسم، الهاتف، المدينة، الحي، العنوان، وقت التوصيل، المجموع، رسوم التوصيل، الحالة، والمنتجات بصيغة JSON)
- `settings`: إعدادات المتجر (مفتاح/قيمة)، يستخدم لتخزين رابط صورة الواجهة الرئيسية (key: hero_image_url)
2. بيانات تجريبية
- 6 منتجات: دقيق، زيت، عدس، شاي، طماطم معلبة، توابل — تغطي طرق البيع المختلفة
- إعداد مبدئي لصورة الواجهة (سوق مغربي)
3. الأمان (RLS)
- تفعيل RLS على الجداول الثلاثة.
- التطبيق بدون تسجيل دخول: كل السياسات `TO anon, authenticated`.
- المنتجات: قراءة عامة، والكتابة مسموحة (لوحة الإدارة بكلمة مرور بسيطة في الواجهة، مبدئية للتجربة).
- الطلبات: إدخال عام من الزبائن، وقراءة/تحديث للإدارة (نفس المبدأ المبدئي).
4. الصلاحيات
- GRANT على الجداول والأدوار anon وauthenticated.
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'basics',
  price numeric(10,2) NOT NULL,
  unit text NOT NULL DEFAULT 'piece',
  sale_by_piece boolean NOT NULL DEFAULT false,
  sale_by_weight boolean NOT NULL DEFAULT false,
  sale_by_budget boolean NOT NULL DEFAULT false,
  variants jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  neighborhood text NOT NULL,
  address text NOT NULL,
  delivery_time text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric(10,2) NOT NULL,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 10,
  total numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO products (name, description, category, price, unit, sale_by_piece, sale_by_weight, sale_by_budget, variants, image_url, is_active)
SELECT * FROM (VALUES
  ('دقيق فاخر', 'دقيق فاخر للخبز والمعجنات — جودة عالية', 'basics', 8.50::numeric, 'kg', false, true, true, '[]'::jsonb, 'https://images.pexels.com/photos/209206/pexels-photo-209206.jpeg?auto=compress&cs=tinysrgb&w=800', true),
  ('زيت المائدة', 'زيت طعام نقي — متوفر بأحجام متعددة', 'oils', 22.00::numeric, 'liter', true, false, false, '[{"label":"1 لتر","price_delta":0},{"label":"2 لتر","price_delta":18},{"label":"5 لتر","price_delta":88}]'::jsonb, 'https://images.pexels.com/photos/991111/pexels-photo-991111.jpeg?auto=compress&cs=tinysrgb&w=800', true),
  ('عدس مجروش', 'عدس بلدي مجروش — غني بالبروتين', 'legumes', 18.00::numeric, 'kg', false, true, true, '[]'::jsonb, 'https://images.pexels.com/photos/2263348/pexels-photo-2263348.jpeg?auto=compress&cs=tinysrgb&w=800', true),
  ('شاي أتاي المناعية', 'شاي صيني أصلي للشاي المغربي', 'teas', 45.00::numeric, 'kg', false, true, true, '[{"label":"علبة 200غ","price_delta":0}]'::jsonb, 'https://images.pexels.com/photos/539451/pexels-photo-539451.jpeg?auto=compress&cs=tinysrgb&w=800', true),
  ('طماطم معلبة (صلصة)', 'صلصة طماطم معلبة — عدة شركات', 'canned', 9.50::numeric, 'piece', true, false, false, '[{"label":"كوتي 400غ","price_delta":0},{"label":"أضواء 400غ","price_delta":-1},{"label":"سيال 800غ","price_delta":7}]'::jsonb, 'https://images.pexels.com/photos/1743229/pexels-photo-1743229.jpeg?auto=compress&cs=tinysrgb&w=800', true),
  ('توابل مشكلة (رأس الحانوت)', 'خلطة توابل مغربية أصيلة', 'spices', 60.00::numeric, 'kg', false, true, true, '[]'::jsonb, 'https://images.pexels.com/photos/1340116/pexels-photo-1340116.jpeg?auto=compress&cs=tinysrgb&w=800', true)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);

INSERT INTO settings (key, value)
VALUES ('hero_image_url', 'https://images.pexels.com/photos/35787276/pexels-photo-35787276.jpeg?auto=compress&cs=tinysrgb&w=1600')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON settings TO anon, authenticated;

DROP POLICY IF EXISTS "products_public_read" ON products;
CREATE POLICY "products_public_read" ON products FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "products_admin_write" ON products;
CREATE POLICY "products_admin_write" ON products FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "products_admin_update" ON products;
CREATE POLICY "products_admin_update" ON products FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "products_admin_delete" ON products;
CREATE POLICY "products_admin_delete" ON products FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "orders_insert" ON orders;
CREATE POLICY "orders_insert" ON orders FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "orders_read" ON orders;
CREATE POLICY "orders_read" ON orders FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "orders_update" ON orders;
CREATE POLICY "orders_update" ON orders FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "settings_read" ON settings;
CREATE POLICY "settings_read" ON settings FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "settings_write" ON settings;
CREATE POLICY "settings_write" ON settings FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "settings_insert" ON settings;
CREATE POLICY "settings_insert" ON settings FOR INSERT
TO anon, authenticated WITH CHECK (true);