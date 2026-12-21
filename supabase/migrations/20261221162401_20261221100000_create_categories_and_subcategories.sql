/*
# أقسام رئيسية وفئات فرعية للمتجر

1. جداول جديدة
- `categories` (الأقسام الرئيسية): id، slug، name_ar (عربي)، name_fr (فرنسي)، sort_order، is_active.
- `subcategories` (الفئات الفرعية): id، category_id (مفتاح أجنبي، حذفها لا يحذف القسم بإعادة التقييم
  RESTRICT لحماية البيانات)، slug، name_ar، name_fr، sort_order، is_active.
2. تعديل جدول المنتجات (إضافات فقط — لا حذف)
- `category_id` (uuid، nullable): القسم الرئيسي للمنتج.
- `subcategory_id` (uuid، nullable): الفئة الفرعية.
- `brand` (text): الماركة.
- `size_label` (text): الحجم/الوزن.
- المنتجات القديمة تبقى كما هي (category النصي القديم محفوظ) وستظهر تحت تبويب «الكل».
3. بيانات أولية
- 3 أقسام رئيسية: مواد التنظيف، النظافة والعناية الشخصية، عالم الطفل.
- 15 فئة فرعية فارغة (5 + 7 + 3) حسب الهيكل المطلوب، بدون أي منتجات.
4. الأمان (RLS + GRANT)
- تفعيل RLS على الجدولين.
- القراءة عامة للزبائن (anon, authenticated) لأن الأقسام تظهر في الواجهة.
- الكتابة (إضافة/تعديل/حذف فئات) عبر دوال الخادم بـ service_role فقط — الزبائن لا يكتبون.
5. ملاحظات
- لا حذف لبيانات موجودة: جدولا products وorders وsettings وwallets كما هي.
- sort_order للترتيب في الواجهة.
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_ar text NOT NULL,
  name_fr text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE,
  name_ar text NOT NULL,
  name_fr text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- أعمدة المنتجات الجديدة (إضافة آمنة)
ALTER TABLE products ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES categories(id) ON DELETE SET NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory_id uuid REFERENCES subcategories(id) ON DELETE SET NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS brand text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS size_label text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS subcategories_category_idx ON subcategories(category_id);
CREATE INDEX IF NOT EXISTS products_subcategory_idx ON products(subcategory_id);

-- RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_public_read" ON categories;
CREATE POLICY "categories_public_read" ON categories FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "subcategories_public_read" ON subcategories;
CREATE POLICY "subcategories_public_read" ON subcategories FOR SELECT
TO anon, authenticated USING (true);

-- الصلاحيات: قراءة عامة، كتابة عبر service_role فقط
GRANT SELECT ON categories, subcategories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories, subcategories TO service_role;

-- منح service_role على أعمدة المنتجات الجديدة (الدوال تكتب بها)
GRANT INSERT (category_id, subcategory_id, brand, size_label) ON products TO service_role;
GRANT UPDATE (category_id, subcategory_id, brand, size_label) ON products TO service_role;

-- البيانات الأولية: الأقسام الثلاثة
INSERT INTO categories (slug, name_ar, name_fr, sort_order) VALUES
  ('entretien-nettoyage', 'مواد التنظيف', 'Entretien et nettoyage', 1),
  ('hygiene-soins', 'النظافة والعناية الشخصية', 'Hygiène, beauté et soins', 2),
  ('monde-bebe', 'عالم الطفل', 'Le monde de bébé', 3)
ON CONFLICT (slug) DO NOTHING;

-- الفئات الفرعية: مواد التنظيف (5)
INSERT INTO subcategories (category_id, slug, name_ar, name_fr, sort_order)
SELECT c.id, v.slug, v.name_ar, v.name_fr, v.sort_order
FROM (VALUES
  ('entretien-nettoyage', 'lessive-soin-linge', 'مسحوق وسائل الغسيل والعناية بالملابس', 'Lessive & soin du linge', 1),
  ('entretien-nettoyage', 'nettoyants-vaisselle', 'منظفات الأواني', 'Nettoyants vaisselle', 2),
  ('entretien-nettoyage', 'nettoyants-desinfectants', 'منظفات الأرضيات، المطهرات ومعطرات الجو', 'Produits nettoyants, désinfectants & désodorisants', 3),
  ('entretien-nettoyage', 'essuie-tout-sacs', 'ورق المطبخ، الأكياس ولوازم التنظيف', 'Essuie-tout, sacs poubelle & accessoires ménagers', 4),
  ('entretien-nettoyage', 'insecticides-droguerie', 'مبيدات الحشرات، ملمع الأحذية ومواد الدروغري', 'Insecticides, cirage & droguerie', 5)
) AS v(cat_slug, slug, name_ar, name_fr, sort_order)
JOIN categories c ON c.slug = v.cat_slug
WHERE NOT EXISTS (SELECT 1 FROM subcategories s WHERE s.slug = v.slug);

-- الفئات الفرعية: النظافة والعناية الشخصية (7)
INSERT INTO subcategories (category_id, slug, name_ar, name_fr, sort_order)
SELECT c.id, v.slug, v.name_ar, v.name_fr, v.sort_order
FROM (VALUES
  ('hygiene-soins', 'shampoings-capillaires', 'الشامبو والعناية بالشعر', 'Shampoings & soins capillaires', 1),
  ('hygiene-soins', 'gels-douche-savons', 'جل الاستحمام والصابون', 'Gels douche & savons', 2),
  ('hygiene-soins', 'hygiene-hommes', 'نظافة وعناية الرجال', 'Hygiène & soins pour hommes', 3),
  ('hygiene-soins', 'hygiene-femmes', 'نظافة وعناية النساء', 'Hygiène & soins pour femmes', 4),
  ('hygiene-soins', 'hygiene-dentaire', 'نظافة الفم والأسنان', 'Hygiène dentaire', 5),
  ('hygiene-soins', 'soins-corps', 'العناية بالجسم', 'Soins du corps', 6),
  ('hygiene-soins', 'papiers-mouchoirs-coton', 'الورق الصحي، المناديل والقطن', 'Papiers toilette, mouchoirs & coton', 7)
) AS v(cat_slug, slug, name_ar, name_fr, sort_order)
JOIN categories c ON c.slug = v.cat_slug
WHERE NOT EXISTS (SELECT 1 FROM subcategories s WHERE s.slug = v.slug);

-- الفئات الفرعية: عالم الطفل (3)
INSERT INTO subcategories (category_id, slug, name_ar, name_fr, sort_order)
SELECT c.id, v.slug, v.name_ar, v.name_fr, v.sort_order
FROM (VALUES
  ('monde-bebe', 'lait-repas-bebe', 'حليب الأطفال ووجبات الرضع', 'Lait infantile & repas bébé', 1),
  ('monde-bebe', 'couches-bebe', 'حفاضات الأطفال', 'Couches bébé', 2),
  ('monde-bebe', 'hygiene-soin-bebe', 'نظافة وعناية الرضيع', 'Hygiène et soin bébé', 3)
) AS v(cat_slug, slug, name_ar, name_fr, sort_order)
JOIN categories c ON c.slug = v.cat_slug
WHERE NOT EXISTS (SELECT 1 FROM subcategories s WHERE s.slug = v.slug);
