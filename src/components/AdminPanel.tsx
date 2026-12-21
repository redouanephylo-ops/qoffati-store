import { useEffect, useState, useCallback } from 'react';
import { X, Lock, Plus, Trash2, Loader2, ImageIcon, Package, Pencil, TrendingUp, CheckCircle2, FolderTree } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ADMIN_PASSWORD, CATEGORIES, DEFAULT_HERO_IMAGE } from '@/lib/constants';
import ImagePicker from '@/components/ImagePicker';
import CatsManager from '@/components/CatsManager';
import { formatPrice } from '@/lib/pricing';
import type { AdminOrder, AdminProduct, Category, Subcategory } from '@/lib/types';

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
  onHeroChanged: (url: string) => void;
}

const emptyForm = {
  id: '',
  name: '',
  description: '',
  category: 'basics',
  brand: '',
  size_label: '',
  category_id: '',
  subcategory_id: '',
  price: '',
  cost_price: '',
  sale_by_piece: false,
  sale_by_weight: false,
  sale_by_budget: false,
  variantsText: '',
  image_url: '',
};

function margin(price: number, cost: number | null): { amount: number; pct: number } | null {
  if (cost === null || !Number.isFinite(price) || price <= 0) return null;
  return { amount: price - cost, pct: ((price - cost) / price) * 100 };
}

export default function AdminPanel({ open, onClose, onHeroChanged }: AdminPanelProps) {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('goufti-admin') === '1'
  );
  const [password, setPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [tab, setTab] = useState<'orders' | 'products' | 'cats' | 'hero'>('orders');

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState('');
  const [heroUrl, setHeroUrl] = useState('');
  const [heroSaving, setHeroSaving] = useState(false);
  const [heroMsg, setHeroMsg] = useState('');
  const [delivering, setDelivering] = useState<string | null>(null);
  const [ordersMsg, setOrdersMsg] = useState('');

  const adminHeaders = useCallback((): Record<string, string> => {
    return { 'Content-Type': 'application/json', 'X-Admin-Token': ADMIN_PASSWORD };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, productsRes, catsRes, heroRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-orders`, {
          headers: adminHeaders(),
        }),
        fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-products`, {
          headers: adminHeaders(),
        }),
        fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-categories`, {
          headers: adminHeaders(),
        }),
        supabase.from('settings').select('*').eq('key', 'hero_image_url').maybeSingle(),
      ]);
      if (ordersRes.ok) {
        const data = await ordersRes.json();
        if (Array.isArray(data.orders)) setOrders(data.orders);
      } else {
        setOrdersMsg('تعذر جلب الطلبات — تحقق من الاتصال');
      }
      if (productsRes.ok) {
        const data = await productsRes.json();
        if (Array.isArray(data.products)) setProducts(data.products);
      }
      if (catsRes.ok) {
        const data = await catsRes.json();
        if (Array.isArray(data.categories)) setCategories(data.categories);
        if (Array.isArray(data.subcategories)) setSubcategories(data.subcategories);
      }
      if (heroRes.data?.value) setHeroUrl(heroRes.data.value);
    } finally {
      setLoading(false);
    }
  }, [adminHeaders]);

  useEffect(() => {
    if (open && unlocked) loadData();
  }, [open, unlocked, loadData]);

  if (!open) return null;

  const tryUnlock = () => {
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem('goufti-admin', '1');
      setUnlocked(true);
      setPwError('');
    } else {
      setPwError('كلمة المرور غير صحيحة');
    }
  };

  const formMargin = margin(Number(form.price) || 0, form.cost_price === '' ? null : Number(form.cost_price));

  const editProduct = (p: AdminProduct) => {
    setFormMsg('');
    setForm({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      brand: p.brand ?? '',
      size_label: p.size_label ?? '',
      category_id: p.category_id ?? '',
      subcategory_id: p.subcategory_id ?? '',
      price: String(p.price),
      cost_price: p.cost_price === null ? '' : String(p.cost_price),
      sale_by_piece: p.sale_by_piece,
      sale_by_weight: p.sale_by_weight,
      sale_by_budget: p.sale_by_budget,
      variantsText: p.variants.map((v) => `${v.label} | ${v.price_delta}`).join('\n'),
      image_url: p.image_url ?? '',
    });
    document.querySelector('#admin-products-tab')?.scrollIntoView({ behavior: 'smooth' });
  };

  const saveProduct = async () => {
    setFormMsg('');
    if (!form.name.trim() || !form.price || Number(form.price) <= 0) {
      setFormMsg('المرجو إدخال اسم المنتج والسعر');
      return;
    }
    if (!form.sale_by_piece && !form.sale_by_weight && !form.sale_by_budget) {
      setFormMsg('المرجو اختيار طريقة بيع واحدة على الأقل');
      return;
    }
    if (form.cost_price !== '' && Number(form.cost_price) < 0) {
      setFormMsg('ثمن الشراء لا يمكن أن يكون سالبًا');
      return;
    }
    const variants = form.variantsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, delta] = line.split('|').map((s) => s.trim());
        return { label: label || 'نوع', price_delta: Number(delta) || 0 };
      });
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      brand: form.brand.trim(),
      size_label: form.size_label.trim(),
      category_id: form.category_id || null,
      subcategory_id: form.subcategory_id || null,
      price: Number(form.price),
      cost_price: form.cost_price === '' ? null : Number(form.cost_price),
      sale_by_piece: form.sale_by_piece,
      sale_by_weight: form.sale_by_weight,
      sale_by_budget: form.sale_by_budget,
      variants,
      image_url: form.image_url.trim() || null,
    };
    setSaving(true);
    try {
      const res = form.id
        ? await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-products`, {
            method: 'PATCH',
            headers: adminHeaders(),
            body: JSON.stringify({ id: form.id, ...payload }),
          })
        : await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-products`, {
            method: 'POST',
            headers: adminHeaders(),
            body: JSON.stringify(payload),
          });
      if (!res.ok) {
        setFormMsg('وقع خطأ أثناء الحفظ، حاول مرة أخرى');
        return;
      }
      setForm(emptyForm);
      setFormMsg(form.id ? 'تم تحديث المنتج بنجاح' : 'تمت إضافة المنتج بنجاح');
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id: string) => {
    await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-products?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: adminHeaders(),
    });
    loadData();
  };

  const markDelivered = async (orderId: string) => {
    setDelivering(orderId);
    setOrdersMsg('');
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/deliver-order`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ order_id: orderId, status: 'delivered' }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.credited) setOrdersMsg('تم التسليم وتمت إضافة مكافأة 50 درهم للمكافآت الشهرية');
        else if (data.reason === 'already_credited') setOrdersMsg('تم التسليم (الكاشباك قيد التتبع من طلبية سابقة)');
        else loadData();
      } else {
        setOrdersMsg('تعذر تحديث الطلبية');
      }
    } finally {
      setDelivering(null);
    }
  };

  const saveHero = async () => {
    setHeroSaving(true);
    const url = heroUrl.trim() || DEFAULT_HERO_IMAGE;
    let ok = false;
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-settings`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ key: 'hero_image_url', value: url }),
      });
      ok = res.ok;
    } finally {
      setHeroSaving(false);
    }
    if (ok) {
      setHeroMsg('');
      onHeroChanged(url);
    } else {
      setHeroMsg('تعذر حفظ الصورة، حاول مرة أخرى');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-2xl bg-stone-50 h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 bg-emerald-800 text-white">
          <h2 className="font-extrabold text-lg">لوحة تحكم الإدارة</h2>
          <button onClick={onClose} className="w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center">
            <X size={20} />
          </button>
        </div>

        {!unlocked ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
            <Lock size={48} className="text-stone-300" />
            <p className="text-stone-600 font-medium">دخول الإدارة</p>
            <input
              type="password"
              placeholder="كلمة المرور"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && tryUnlock()}
              className="border border-stone-200 rounded-xl px-4 py-3 w-64 text-center focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            {pwError && <p className="text-sm text-red-600 font-medium">{pwError}</p>}
            <button
              onClick={tryUnlock}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3 rounded-xl transition-colors"
            >
              دخول
            </button>
          </div>
        ) : (
          <>
            <div className="flex border-b border-stone-200 bg-white">
              {[
                { id: 'orders', label: 'الطلبات' },
                { id: 'products', label: 'المنتجات' },
                { id: 'cats', label: 'الأقسام' },
                { id: 'hero', label: 'صورة الواجهة' },
              ].map((t) => (
                <button
                  key={t.id}
                  id={t.id === 'products' ? 'admin-products-tab' : undefined}
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`flex-1 py-3 text-sm font-bold transition-colors ${
                    tab === t.id
                      ? 'text-emerald-700 border-b-2 border-emerald-600 bg-emerald-50/50'
                      : 'text-stone-500 hover:text-stone-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-12 text-stone-400">
                  <Loader2 className="animate-spin" size={32} />
                </div>
              ) : tab === 'orders' ? (
                <>
                  {ordersMsg && (
                    <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                      {ordersMsg}
                    </p>
                  )}
                  {orders.length === 0 ? (
                    <p className="text-center text-stone-400 py-12">ما كاين حتى طلب دابا</p>
                  ) : (
                    orders.map((o) => (
                      <div key={o.id} className="bg-white rounded-xl border border-stone-100 p-4 shadow-sm space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-bold text-stone-800">{o.full_name} — <span dir="ltr">{o.phone}</span></h4>
                            <p className="text-xs text-stone-500 mt-0.5">
                              {o.city}، {o.neighborhood} — {o.address} ({o.delivery_time})
                            </p>
                          </div>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${
                            o.status === 'delivered'
                              ? 'bg-stone-100 text-stone-500'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {o.status === 'delivered' ? 'تم التسليم' : 'جديد'}
                          </span>
                        </div>
                        <ul className="text-xs text-stone-600 space-y-1 border-t border-stone-100 pt-2">
                          {Array.isArray(o.items) &&
                            o.items.map((it, idx) => (
                              <li key={idx}>
                                • {it.name}
                                {it.variant_label ? ` (${it.variant_label})` : ''} — {it.quantity_label} : {formatPrice(it.amount)}
                              </li>
                            ))}
                        </ul>
                        <div className="flex items-center justify-between gap-2 text-sm font-extrabold text-stone-800 border-t border-stone-100 pt-2">
                          <span>المجموع ({formatPrice(o.delivery_fee)} توصيل)</span>
                          <span className="text-emerald-700">{formatPrice(o.total)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          {o.profit !== null ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                              <TrendingUp size={13} />
                              الربح: {formatPrice(o.profit)}
                            </span>
                          ) : (
                            <span className="text-xs text-stone-400">الربح: أدخل ثمن الشراء في المنتجات لحسابه</span>
                          )}
                          {o.status !== 'delivered' && (
                            <button
                              onClick={() => markDelivered(o.id)}
                              disabled={delivering === o.id}
                              className="flex items-center gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-3 py-1.5 rounded-lg transition-colors"
                            >
                              {delivering === o.id ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                              تم التسليم
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </>
              ) : tab === 'products' ? (
                <>
                  <div className="bg-white rounded-xl border border-stone-100 p-4 shadow-sm space-y-3">
                    <h3 className="font-bold text-sm text-stone-800 flex items-center gap-2">
                      {form.id ? <Pencil size={16} className="text-emerald-600" /> : <Plus size={16} className="text-emerald-600" />}
                      {form.id ? 'تعديل منتج' : 'إضافة منتج جديد'}
                    </h3>
                    {form.id && (
                      <button
                        onClick={() => setForm(emptyForm)}
                        className="text-xs font-bold text-stone-500 hover:text-stone-700 underline"
                      >
                        إلغاء التعديل وإضافة منتج جديد بدلًا من ذلك
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="اسم المنتج"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                      />
                      <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className="border border-stone-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
                      >
                        {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="الماركة (اختياري)"
                        value={form.brand}
                        onChange={(e) => setForm({ ...form, brand: e.target.value })}
                        className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                      />
                      <input
                        placeholder="الحجم / الوزن (مثال: 1 لتر)"
                        value={form.size_label}
                        onChange={(e) => setForm({ ...form, size_label: e.target.value })}
                        className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={form.category_id}
                        onChange={(e) => setForm({ ...form, category_id: e.target.value, subcategory_id: '' })}
                        className="border border-stone-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
                      >
                        <option value="">القسم الرئيسي</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name_ar}</option>
                        ))}
                      </select>
                      <select
                        value={form.subcategory_id}
                        onChange={(e) => setForm({ ...form, subcategory_id: e.target.value })}
                        disabled={!form.category_id}
                        className="border border-stone-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:bg-stone-100 disabled:text-stone-400"
                      >
                        <option value="">الفئة الفرعية</option>
                        {subcategories
                          .filter((s) => s.category_id === form.category_id)
                          .map((s) => (
                            <option key={s.id} value={s.id}>{s.name_ar}</option>
                          ))}
                      </select>
                    </div>
                    <input
                      placeholder="وصف قصير (اختياري)"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="السعر الأساسي (درهم)"
                        type="number"
                        min="0"
                        step="0.5"
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                        className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                      />
                      <input
                        placeholder="ثمن الشراء (سرّي — درهم)"
                        type="number"
                        min="0"
                        step="0.5"
                        value={form.cost_price}
                        onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
                        className="border border-stone-300 rounded-lg px-3 py-2 text-sm bg-amber-50/60 focus:outline-none focus:ring-2 focus:ring-amber-300"
                      />
                    </div>
                    {formMargin ? (
                      <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs font-bold text-emerald-800">
                        <TrendingUp size={14} />
                        <span>
                          هامش الربح: {formatPrice(formMargin.amount)} — {formMargin.pct.toFixed(1)}%
                        </span>
                      </div>
                    ) : (
                      <p className="text-[11px] text-stone-400">
                        أدخل ثمن الشراء ليُحسب هامش الربح تلقائيًا (يظهر لك فقط، لا يراه الزبائن).
                      </p>
                    )}
                    <ImagePicker
                      label="صورة المنتج (ارفعها من جهازك أو ضع رابطًا):"
                      value={form.image_url}
                      onChange={(url) => setForm({ ...form, image_url: url })}
                    />
                    <div>
                      <p className="text-xs font-bold text-stone-600 mb-1.5">طرق البيع المتاحة (اختر واحدة أو أكثر):</p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { id: 'sale_by_piece', label: 'بالقطعة' },
                          { id: 'sale_by_weight', label: 'بالوزن (العبار)' },
                          { id: 'sale_by_budget', label: 'بالميزانية (بالمبلغ)' },
                        ].map((m) => (
                          <label
                            key={m.id}
                            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                              form[m.id as keyof typeof form]
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                                : 'bg-white border-stone-200 text-stone-600'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(form[m.id as keyof typeof form])}
                              onChange={(e) => setForm({ ...form, [m.id]: e.target.checked })}
                              className="accent-emerald-600"
                            />
                            {m.label}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-stone-600 mb-1">
                        الشركات / الأحجام (سطر لكل نوع — مثال: زيت لوسيور 2 لتر | 18):
                      </p>
                      <textarea
                        placeholder={'1 لتر | 0\n2 لتر | 18\n5 لتر | 88'}
                        value={form.variantsText}
                        onChange={(e) => setForm({ ...form, variantsText: e.target.value })}
                        rows={3}
                        dir="rtl"
                        className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                      />
                      <p className="text-[11px] text-stone-400 mt-1">
                        الاسم ثم | ثم فرق السعر عن الأساسي (اختياري، 0 إذا نفس السعر)
                      </p>
                    </div>
                    {formMsg && (
                      <p className={`text-xs font-medium px-3 py-2 rounded-lg ${
                        formMsg.includes('نجاح')
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-600 border border-red-200'
                      }`}>
                        {formMsg}
                      </p>
                    )}
                    <button
                      onClick={saveProduct}
                      disabled={saving}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors"
                    >
                      {saving ? <Loader2 size={18} className="animate-spin" /> : <Package size={18} />}
                      {form.id ? 'حفظ التعديلات' : 'حفظ المنتج'}
                    </button>
                  </div>

                  {products.map((p) => {
                    const m = margin(Number(p.price), p.cost_price === null ? null : Number(p.cost_price));
                    return (
                      <div key={p.id} className="bg-white rounded-xl border border-stone-100 p-3 flex items-center gap-3 shadow-sm">
                        {p.image_url ? (
                          <img src={p.image_url} alt="" className="w-12 h-12 rounded-lg object-cover" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-stone-100 flex items-center justify-center text-stone-300">
                            <Package size={20} />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-sm text-stone-800">{p.name}</h4>
                          <p className="text-xs text-stone-500">
                            {formatPrice(p.price)}
                            {p.sale_by_piece ? ' • بالقطعة' : ''}
                            {p.sale_by_weight ? ' • بالوزن' : ''}
                            {p.sale_by_budget ? ' • بالميزانية' : ''}
                            {p.variants.length > 0 ? ` • ${p.variants.length} أنواع` : ''}
                          </p>
                          {m ? (
                            <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                              الربح: {formatPrice(m.amount)} ({m.pct.toFixed(1)}%)
                            </p>
                          ) : (
                            <p className="text-[11px] text-stone-400 mt-0.5">بلا ثمن شراء — الربح غير محسوب</p>
                          )}
                        </div>
                        <button
                          onClick={() => editProduct(p)}
                          className="text-stone-400 hover:text-emerald-600 transition-colors p-2"
                          title="تعديل"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => deleteProduct(p.id)}
                          className="text-stone-300 hover:text-red-500 transition-colors p-2"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </>
              ) : tab === 'cats' ? (
                <CatsManager
                  categories={categories}
                  subcategories={subcategories}
                  adminHeaders={adminHeaders}
                  reload={loadData}
                />
              ) : (
                <div className="bg-white rounded-xl border border-stone-100 p-4 shadow-sm space-y-3">
                  <h3 className="font-bold text-sm text-stone-800 flex items-center gap-2">
                    <ImageIcon size={16} className="text-emerald-600" />
                    تغيير صورة الواجهة الرئيسية
                  </h3>
                  {heroUrl && (
                    <img src={heroUrl} alt="" className="w-full h-36 object-cover rounded-lg" />
                  )}
                  <ImagePicker
                    value={heroUrl}
                    onChange={(url) => setHeroUrl(url)}
                  />
                  <button
                    onClick={saveHero}
                    disabled={heroSaving}
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors"
                  >
                    {heroSaving ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />}
                    حفظ الصورة
                  </button>
                  {heroMsg && (
                    <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-lg px-3 py-2">{heroMsg}</p>
                  )}
                  <p className="text-[11px] text-stone-400">
                    ستتغير صورة الواجهة في الرئيسية مباشرة بعد الحفظ.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
