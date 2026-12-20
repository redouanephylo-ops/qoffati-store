import { useEffect, useState, useCallback } from 'react';
import { X, Lock, Plus, Trash2, Loader2, ImageIcon, Package } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ADMIN_PASSWORD, CATEGORIES, DEFAULT_HERO_IMAGE } from '@/lib/constants';
import ImagePicker from '@/components/ImagePicker';
import { formatPrice } from '@/lib/pricing';
import type { Order, Product } from '@/lib/types';

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
  onHeroChanged: (url: string) => void;
}

const emptyForm = {
  name: '',
  description: '',
  category: 'basics',
  price: '',
  sale_by_piece: false,
  sale_by_weight: false,
  sale_by_budget: false,
  variantsText: '',
  image_url: '',
};

export default function AdminPanel({ open, onClose, onHeroChanged }: AdminPanelProps) {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('goufti-admin') === '1'
  );
  const [password, setPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [tab, setTab] = useState<'orders' | 'products' | 'hero'>('orders');

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState('');
  const [heroUrl, setHeroUrl] = useState('');
  const [heroSaving, setHeroSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [ordersRes, productsRes, heroRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('settings').select('*').eq('key', 'hero_image_url').maybeSingle(),
    ]);
    if (ordersRes.data) setOrders(ordersRes.data);
    if (productsRes.data) setProducts(productsRes.data);
    if (heroRes.data?.value) setHeroUrl(heroRes.data.value);
    setLoading(false);
  }, []);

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
    const variants = form.variantsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, delta] = line.split('|').map((s) => s.trim());
        return { label: label || 'نوع', price_delta: Number(delta) || 0 };
      });
    setSaving(true);
    const { error } = await supabase.from('products').insert({
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      price: Number(form.price),
      unit: form.sale_by_weight ? 'kg' : 'piece',
      sale_by_piece: form.sale_by_piece,
      sale_by_weight: form.sale_by_weight,
      sale_by_budget: form.sale_by_budget,
      variants,
      image_url: form.image_url.trim() || null,
      is_active: true,
    });
    setSaving(false);
    if (error) {
      setFormMsg('وقع خطأ أثناء الحفظ، حاول مرة أخرى');
      return;
    }
    setForm(emptyForm);
    setFormMsg('تمت إضافة المنتج بنجاح');
    loadData();
  };

  const deleteProduct = async (id: string) => {
    await supabase.from('products').delete().eq('id', id);
    loadData();
  };

  const saveHero = async () => {
    setHeroSaving(true);
    const url = heroUrl.trim() || DEFAULT_HERO_IMAGE;
    const { error } = await supabase
      .from('settings')
      .upsert({ key: 'hero_image_url', value: url, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    setHeroSaving(false);
    if (!error) {
      onHeroChanged(url);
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
                { id: 'hero', label: 'صورة الواجهة' },
              ].map((t) => (
                <button
                  key={t.id}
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
                orders.length === 0 ? (
                  <p className="text-center text-stone-400 py-12">ما كاين حتى طلب دابا</p>
                ) : (
                  orders.map((o) => (
                    <div key={o.id} className="bg-white rounded-xl border border-stone-100 p-4 shadow-sm space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-bold text-stone-800">{o.full_name} — {o.phone}</h4>
                          <p className="text-xs text-stone-500 mt-0.5">
                            {o.city}، {o.neighborhood} — {o.address} ({o.delivery_time})
                          </p>
                        </div>
                        <span className="text-xs bg-emerald-100 text-emerald-700 font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
                          جديد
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
                      <div className="flex justify-between text-sm font-extrabold text-stone-800 border-t border-stone-100 pt-2">
                        <span>المجموع ({formatPrice(o.delivery_fee)} توصيل)</span>
                        <span className="text-emerald-700">{formatPrice(o.total)}</span>
                      </div>
                    </div>
                  ))
                )
              ) : tab === 'products' ? (
                <>
                  <div className="bg-white rounded-xl border border-stone-100 p-4 shadow-sm space-y-3">
                    <h3 className="font-bold text-sm text-stone-800 flex items-center gap-2">
                      <Plus size={16} className="text-emerald-600" />
                      إضافة منتج جديد
                    </h3>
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
                    </div>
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
                      حفظ المنتج
                    </button>
                  </div>

                  {products.map((p) => (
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
                      </div>
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="text-stone-300 hover:text-red-500 transition-colors p-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </>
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
