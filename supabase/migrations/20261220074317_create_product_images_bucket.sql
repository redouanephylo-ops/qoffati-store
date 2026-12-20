/*
# إنشاء حاوية تخزين صور المتجر (product-images)

1. التخزين
- حاوية (bucket) جديدة باسم `product-images` عامة القراءة، لصور المنتجات وصورة الواجهة.
- حد الحجم: 5 ميغابايت لكل ملف.
- الأنواع المسموحة: jpg / jpeg / png / webp فقط (يُفرض على مستوى الحاوية، لا في الواجهة فقط).
2. الأمان
- الرفع (INSERT) مسموح لدور anon وauthenticated داخل مجلد uploads فقط.
- القراءة العامة (SELECT) مسموحة للجميع لأن الصور تعرض في المتجر.
- الحذف والتحديث محصوران بنفس أدوار الرفع (لوحة الإدارة محمية بكلمة مرور في الواجهة حاليًا).
3. ملاحظات
- سياسة RLS على جدول storage.objects تخزين، وليست على جداول public.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
CREATE POLICY "product_images_public_read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product_images_upload" ON storage.objects;
CREATE POLICY "product_images_upload"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'product-images' AND (storage.foldername(name))[1] = 'uploads');

DROP POLICY IF EXISTS "product_images_delete" ON storage.objects;
CREATE POLICY "product_images_delete"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (bucket_id = 'product-images' AND (storage.foldername(name))[1] = 'uploads');