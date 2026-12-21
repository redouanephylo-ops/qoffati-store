import { useState } from 'react';
import { X, Trash2, Truck, Plus, Minus, Banknote, ShieldCheck, CheckCircle2, Loader2, Wallet } from 'lucide-react';
import { useCart } from '@/lib/cart';
import { formatPrice, deliveryFeeFor, remainingForFreeDelivery } from '@/lib/pricing';
import { CITIES, NEIGHBORHOODS } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import { useCustomer } from '@/lib/customer';
import type { OrderItemPayload } from '@/lib/types';

export default function CartDrawer() {
  const { items, subtotal, isOpen, closeCart, removeItem, updateAmount, clear } = useCart();
  const { phone: loggedPhone, walletBalance, setWalletBalance } = useCustomer();
  const [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('morning');
  const [submitting, setSubmitting] = useState(false);
  const [orderDone, setOrderDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [useWallet, setUseWallet] = useState(false);

  const effectivePhone = phone || loggedPhone || '';
  const deliveryFee = deliveryFeeFor(subtotal);
  const walletApplied = useWallet && walletBalance ? Math.min(walletBalance, subtotal + deliveryFee) : 0;
  const total = Math.max(0, subtotal + deliveryFee - walletApplied);
  const remaining = remainingForFreeDelivery(subtotal);
  const progress = Math.min(100, (subtotal / 299) * 100);

  const neighborhoods = city ? NEIGHBORHOODS[city] ?? [] : [];

  const submitOrder = async () => {
    setErrorMsg('');
    if (!fullName.trim() || !effectivePhone.trim() || !city || !neighborhood || !address.trim()) {
      setErrorMsg('المرجو ملء جميع الخانات');
      return;
    }
    if (!/^0[5-7][0-9]{8}$/.test(effectivePhone.replace(/\s/g, ''))) {
      setErrorMsg('المرجو إدخال رقم هاتف صحيح (10 أرقام)');
      return;
    }
    setSubmitting(true);
    try {
      const orderItems: OrderItemPayload[] = items.map((i) => ({
        name: i.name,
        variant_label: i.variant_label,
        mode: i.mode,
        quantity_label: i.quantity_label,
        amount: i.amount,
      }));
      const { error } = await supabase.from('orders').insert({
        full_name: fullName.trim(),
        phone: effectivePhone.trim(),
        city,
        neighborhood,
        address: address.trim(),
        delivery_time: deliveryTime === 'morning' ? 'صباحًا' : 'مساءً',
        items: orderItems,
        subtotal,
        delivery_fee: deliveryFee,
        total,
        wallet_used: walletApplied,
      });
      if (error) throw error;
      if (useWallet && walletApplied > 0 && loggedPhone) {
        setWalletBalance(Math.max(0, (walletBalance ?? 0) - walletApplied));
      }
      setOrderDone(true);
      clear();
      setFullName('');
      setPhone('');
      setCity('');
      setNeighborhood('');
      setAddress('');
      setDeliveryTime('morning');
      setUseWallet(false);
    } catch (e) {
      setErrorMsg('وقع خطأ أثناء إرسال الطلب، المرجو المحاولة من جديد');
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeCart} />
      <div className="relative mr-auto w-full max-w-md bg-stone-50 h-full shadow-2xl flex flex-col animate-slide-in">
        <div className="flex items-center justify-between px-4 py-4 bg-white border-b border-stone-100">
          <h2 className="font-extrabold text-lg text-stone-800">
            {orderDone ? 'تم استلام طلبك' : 'سلة مشترياتك'}
          </h2>
          <button
            onClick={closeCart}
            className="w-9 h-9 rounded-lg hover:bg-stone-100 flex items-center justify-center text-stone-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {orderDone ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
            <CheckCircle2 size={64} className="text-emerald-600" />
            <h3 className="text-xl font-extrabold text-stone-800">شكرًا على ثقتك!</h3>
            <p className="text-stone-600 leading-relaxed">
              توصلنا بطلبك وسنتصل بك لتأكيده قريبًا. تذكر: تفقد طلبيتك قبل الأداء، وإرجاع أي منتج ممكن بكل حرية.
            </p>
            <button
              onClick={() => { setOrderDone(false); closeCart(); }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl transition-colors"
            >
              متابعة التسوق
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center text-stone-400">
            <X size={48} className="opacity-30" />
            <p className="font-medium">سلتك فارغة — زيد ما يحتاج الدار!</p>
          </div>
        ) : (
          <>
            <div className="px-4 py-3 bg-white border-b border-stone-100">
              <div className="flex items-center gap-2 text-xs font-medium text-stone-600 mb-2">
                <Truck size={14} className="text-emerald-600" />
                {remaining > 0 ? (
                  <span>
                    زيد <b className="text-emerald-700">{formatPrice(remaining)}</b> وتوصيلك يولي مجاني!
                  </span>
                ) : (
                  <span className="text-emerald-700 font-bold">مبروك! التوصيل مجاني على طلبك</span>
                )}
              </div>
              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-amber-400 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {items.map((item) => (
                <div key={item.key} className="bg-white rounded-xl border border-stone-100 p-3 flex gap-3 items-start shadow-sm">
                  {item.image_url && (
                    <img src={item.image_url} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm text-stone-800">{item.name}</h4>
                      <button
                        onClick={() => removeItem(item.key)}
                        className="text-stone-300 hover:text-red-500 transition-colors shrink-0"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    {item.variant_label && (
                      <p className="text-xs text-stone-500 mt-0.5">{item.variant_label}</p>
                    )}
                    <p className="text-xs text-amber-700 font-semibold mt-0.5">{item.quantity_label}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-1">
                        {item.mode === 'piece' ? (
                          <>
                            <button
                              onClick={() => updateAmount(item.key, item.amount - (item.amount / item.quantity_value))}
                              className="w-6 h-6 rounded-md bg-stone-100 hover:bg-stone-200 flex items-center justify-center"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="text-xs font-bold w-6 text-center">{item.quantity_value}</span>
                            <button
                              onClick={() => updateAmount(item.key, item.amount + (item.amount / item.quantity_value))}
                              className="w-6 h-6 rounded-md bg-stone-100 hover:bg-stone-200 flex items-center justify-center"
                            >
                              <Plus size={12} />
                            </button>
                          </>
                        ) : null}
                      </div>
                      <span className="font-extrabold text-sm text-emerald-700">{formatPrice(item.amount)}</span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="bg-white rounded-xl border border-stone-100 p-4 space-y-3 shadow-sm">
                <h3 className="font-bold text-sm text-stone-800">معلومات التوصيل</h3>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="الاسم الكامل"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  />
                  <input
                    placeholder="الهاتف (06...)"
                    value={loggedPhone ? loggedPhone : phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={Boolean(loggedPhone)}
                    inputMode="tel"
                    dir="ltr"
                    className="border border-stone-200 rounded-lg px-3 py-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:bg-stone-100 disabled:text-stone-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={city}
                    onChange={(e) => { setCity(e.target.value); setNeighborhood(''); }}
                    className="border border-stone-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  >
                    <option value="">المدينة</option>
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={city && !neighborhoods.includes(neighborhood) && neighborhood !== '' ? '__other__' : neighborhood}
                    onChange={(e) => {
                      if (e.target.value === '__other__') {
                        setNeighborhood(' ');
                      } else {
                        setNeighborhood(e.target.value);
                      }
                    }}
                    disabled={!city}
                    className="border border-stone-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:bg-stone-100 disabled:text-stone-400"
                  >
                    <option value="">الحي</option>
                    {neighborhoods.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                    <option value="__other__">حي آخر (أكتبه يدوياً)</option>
                  </select>
                </div>
                {city && !neighborhoods.includes(neighborhood) && neighborhood !== '' && (
                  <input
                    placeholder="اكتب اسم الحي هنا..."
                    value={neighborhood.trimStart()}
                    onChange={(e) => setNeighborhood(e.target.value || ' ')}
                    className="w-full border border-emerald-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  />
                )}
                <input
                  placeholder="العنوان (الزنقة، الرقم...)"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
                />
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'morning', label: 'صباحًا' },
                    { id: 'evening', label: 'مساءً' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setDeliveryTime(t.id)}
                      className={`text-sm font-bold py-2 rounded-lg border transition-colors ${
                        deliveryTime === t.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 leading-relaxed">
                  <ShieldCheck size={16} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    الدفع نقدًا عند الاستلام — <b>افحص سلعتك قبل ما تخلص أي درهم</b>. عندك الحق ترجع أو تبدل أي منتج ما عجبكش.
                  </span>
                </div>
                {loggedPhone && walletBalance !== null && walletBalance > 0 && (
                  <label className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => setUseWallet(e.target.checked)}
                      className="accent-emerald-600 w-4 h-4"
                    />
                    <Wallet size={16} className="text-emerald-600 shrink-0" />
                    <span>
                      استخدام رصيد المحفظة (<b dir="ltr">{walletBalance} درهم</b>) — يُخصم من المبلغ المدفوع عند الاستلام
                    </span>
                  </label>
                )}
              </div>
            </div>

            <div className="bg-white border-t border-stone-100 p-4 space-y-2">
              {errorMsg && (
                <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}
              <div className="flex justify-between text-sm text-stone-600">
                <span>مجموع السلة</span>
                <span className="font-bold">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-stone-600">
                <span>التوصيل</span>
                <span className="font-bold">
                  {deliveryFee === 0 ? 'مجاني' : formatPrice(deliveryFee)}
                </span>
              </div>
              {walletApplied > 0 && (
                <div className="flex justify-between text-sm text-emerald-700">
                  <span>رصيد المحفظة المستعمل</span>
                  <span className="font-bold">-{formatPrice(walletApplied)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-stone-800 pt-2 border-t border-stone-100">
                <span>المجموع للخلاص عند الاستلام</span>
                <span className="text-emerald-700">{formatPrice(total)}</span>
              </div>
              <button
                onClick={submitOrder}
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-extrabold py-3.5 rounded-xl shadow-lg shadow-amber-500/25 transition-all active:scale-[0.98]"
              >
                {submitting ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Banknote size={20} />
                )}
                {submitting ? 'كنرسلو الطلب...' : 'تأكيد الطلب (الدفع عند الاستلام)'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
