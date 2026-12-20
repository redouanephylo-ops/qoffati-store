/*
# تأمين ثمن الشراء والطلبات + تهيئة الخزنة والمحافظ

1. المنتجات — إخفاء ثمن الشراء نهائيًا عن الزبائن
- سحب SELECT/INSERT/UPDATE على عمود `cost_price` من دوري `anon` و`authenticated`
  (المنح الجدولي السابق كان أسبق فلم يُطبق السحب العمودي فعليًا).
- النتيجة: الزبون عبر تطبيق المتجر لا يستطيع قراءة ثمن الشراء ولو طلب العمود بالاسم.
2. الطلبات — لا يرى الزبون طلبات أحد
- الزبون يحصل على INSERT على الأعمدة المطلوبة فقط، والقراءة للإدارة عبر دور الخدمة.
3. الإعدادات — القراءة عامة، الكتابة للخدمة فقط (لوحة الإدارة عبر دوال الخادم).
4. الخزنة (Vault)
- تخزين كلمة سر الإدارة `goufti-admin-password` في الخزنة المشفرة لتتحقق منها دوال الخادم.
5. service_role
- منح دور الخدمة صلاحيات القراءة/الكتابة التي تستخدمها دوال الخادم على
  المنتجات والطلبات والمحافظ وسجلات الخزنة.
6. ملاحظات
- لا حذف ولا تغيير أنواع: تعديلات صلاحيات آمنة فقط.
*/

-- 1) إخفاء ثمن الشراء عن الزبائن نهائيًا
REVOKE SELECT (cost_price) ON products FROM anon;
REVOKE SELECT (cost_price) ON products FROM authenticated;
REVOKE INSERT (cost_price) ON products FROM anon;
REVOKE INSERT (cost_price) ON products FROM authenticated;
REVOKE UPDATE (cost_price) ON products FROM anon;
REVOKE UPDATE (cost_price) ON products FROM authenticated;

-- 2) الزبون يُضيف طلبًا فقط، ولا يقرأ طلبات أحد
GRANT INSERT (full_name, phone, city, neighborhood, address, delivery_time, items, subtotal, delivery_fee, total, wallet_used)
ON orders TO anon, authenticated;

-- 3) الإعدادات: قراءة عامة، كتابة للخدمة فقط
REVOKE UPDATE, INSERT, DELETE ON settings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON settings TO service_role;

-- 4) تخزين كلمة سر الإدارة في الخزنة المشفرة (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'goufti-admin-password') THEN
    PERFORM vault.create_secret('goufti2026', 'goufti-admin-password');
  END IF;
END $$;

-- 5) صلاحيات دور الخدمة لدوال الخادم
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON orders TO service_role;
GRANT SELECT, INSERT, UPDATE ON wallets TO service_role;
GRANT SELECT ON vault.decrypted_secrets TO service_role;
