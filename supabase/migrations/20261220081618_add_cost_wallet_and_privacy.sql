/*
# تكلفة الشراء السرية + محفظة الزبائن + تسجيل دخول الهاتف

1. منتجات — أسرار التكلفة
- عمود جديد `cost_price` (numeric، قابل للـ NULL) على `products`: ثمن الشراء/التكلفة.
- سحب صلاحية SELECT على `cost_price` من anon وauthenticated: الزبائن عبر Data API
  لا يمكنهم قراءة ثمن الشراء إطلاقًا (حتى لو طلبوا العمود مباشرة).
- منح UPDATE على `cost_price` فقط للدور `service_role` (لوحة الإدارة عبر الدوال، لاحقًا).
2. طلبات — خصوصية
- سحب صلاحيات SELECT/UPDATE/DELETE من anon وauthenticated: الزبون لا يرى طلبات الآخرين،
  ولوحة الإدارة تقرأ عبر service_role (تتجاوز RLS لكن ليس GRANT — لذا منح service_role).
- إضافة عمود `cashback_credited` (boolean) لتتبع ذمة الكاشباك لكل طلبية.
- إضافة عمود `wallet_used` (numeric) لتسجيل الرصيد المستعمل في الطلبية.
3. محافظ
- جدول جديد `wallets`: phone (مفتاح رئيسي)، balance، updated_at.
- القراءة/الكتابة فقط عبر service_role (لا سياسات للزبائن).
4. ملاحظات
- الكاشباك: عند وصول مجموع الطلبات (تم التسليم) في الشهر الميلادي إلى 1000 درهم،
  تُضاف 50 درهم للرقم. التتبع عبر دوال Edge بـ service_role.
- ثمن الشراء والربح لا يظهران نهائيًا في واجهة المتجر (العمود مسحوب من أدوار الزبائن).
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_price numeric(10,2);

REVOKE SELECT (cost_price) ON products FROM anon;
REVOKE SELECT (cost_price) ON products FROM authenticated;

GRANT SELECT (cost_price) ON products TO service_role;
GRANT UPDATE (cost_price) ON products TO service_role;

REVOKE SELECT ON orders FROM anon;
REVOKE SELECT ON orders FROM authenticated;
REVOKE UPDATE ON orders FROM anon;
REVOKE UPDATE ON orders FROM authenticated;
REVOKE DELETE ON orders FROM anon;
REVOKE DELETE ON orders FROM authenticated;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashback_credited boolean NOT NULL DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS wallet_used numeric(10,2) NOT NULL DEFAULT 0;

GRANT SELECT ON orders TO service_role;
GRANT UPDATE (status, cashback_credited) ON orders TO service_role;

CREATE TABLE IF NOT EXISTS wallets (
  phone text PRIMARY KEY,
  balance numeric(10,2) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON wallets TO service_role;

DROP POLICY IF EXISTS "wallets_service_only" ON wallets;
CREATE POLICY "wallets_service_only"
ON wallets FOR SELECT
TO service_role
USING (true);

DROP POLICY IF EXISTS "wallets_service_insert" ON wallets;
CREATE POLICY "wallets_service_insert"
ON wallets FOR INSERT
TO service_role
WITH CHECK (true);

DROP POLICY IF EXISTS "wallets_service_update" ON wallets;
CREATE POLICY "wallets_service_update"
ON wallets FOR UPDATE
TO service_role
USING (true)
WITH CHECK (true);

-- استرجاع أرصدة محفظة موجودة (لأن العمود wallet_used كان ضمن صلاحيات سابقة)
GRANT INSERT (full_name, phone, city, neighborhood, address, delivery_time, items, subtotal, delivery_fee, total, wallet_used) ON orders TO anon;
GRANT INSERT (full_name, phone, city, neighborhood, address, delivery_time, items, subtotal, delivery_fee, total, wallet_used) ON orders TO authenticated;