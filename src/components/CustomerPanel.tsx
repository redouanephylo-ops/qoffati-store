import { useEffect, useState } from 'react';
import { Gift, LogIn, LogOut, Loader2, Repeat } from 'lucide-react';
import { useCustomer } from '@/lib/customer';
import { supabase } from '@/lib/supabase';
import type { CartItem } from '@/lib/types';
import { useCart } from '@/lib/cart';

const MONTHLY_TARGET = 1000;
const CASHBACK = 50;

export default function CustomerPanel() {
  const { phone, signIn, signOut, walletBalance, setWalletBalance } = useCustomer();
  const { addItem } = useCart();
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [deliveredTotal, setDeliveredTotal] = useState(0);
  const [pastItems, setPastItems] = useState<CartItem[] | null>(null);

  const fetchWallet = async (p: string) => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/wallet-balance`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ phone: p }),
        }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.balance === 'number') setWalletBalance(data.balance);
    } catch {
      // silent — wallet display only
    }
  };

  const fetchProgress = async (p: string) => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cashback-progress?phone=${encodeURIComponent(p)}`,
        {
          headers: { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` },
        }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.delivered_total === 'number') setDeliveredTotal(data.delivered_total);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (phone) {
      fetchWallet(phone);
      fetchProgress(phone);
    }
  }, [phone]);

  const trySignIn = () => {
    const normalized = input.replace(/\D/g, '');
    if (!/^0[5-7][0-9]{8}$/.test(normalized)) {
      setError('المرجو إدخال رقم هاتف مغربي صحيح (مثال: 0612345678)');
      return;
    }
    setError('');
    signIn(normalized);
    setInput('');
  };

  const loadLastOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: dbErr } = await supabase
        .from('orders')
        .select('items')
        .eq('phone', phone)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (dbErr) throw dbErr;
      if (!data?.items || !Array.isArray(data.items)) {
        setError('ما لقيناش طلبية سابقة لهاد الرقم');
        return;
      }
      const restored: CartItem[] = data.items.map((it: {
        name: string;
        variant_label: string | null;
        mode: string;
        quantity_label: string;
        amount: number;
      }, idx: number) => ({
        key: `reorder-${Date.now()}-${idx}`,
        product_id: `reorder-${idx}`,
        name: it.name,
        image_url: null,
        variant_label: it.variant_label,
        mode: (it.mode as CartItem['mode']) || 'piece',
        quantity_label: it.quantity_label,
        quantity_value: 1,
        amount: it.amount,
      }));
      setPastItems(restored);
    } catch {
      setError('تعذر جلب الطلبية السابقة');
    } finally {
      setLoading(false);
    }
  };

  if (!phone) {
    return (
      <section className="max-w-6xl mx-auto px-4 pb-8">
        <div className="bg-gradient-to-l from-emerald-800 to-emerald-700 rounded-2xl p-6 sm:p-8 text-white">
          <div className="flex items-center gap-2 mb-2">
            <Gift size={22} className="text-amber-300" />
            <h2 className="text-xl font-extrabold">حساب الزبون ومكافأة الشهر</h2>
          </div>
          <p className="text-sm text-emerald-50/90 leading-relaxed mb-4">
            سجّل برقم هاتفك فقط (بلا كلمة سر): تتبع مشترياتك، أعد طلب مشترياتك السابقة بضغطة زر،
            وربح <b className="text-amber-300">50 درهم</b> كل شهر تكمل فيه مشتريات مستلمة بقيمة{' '}
            <b className="text-amber-300">1000 درهم</b>.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              placeholder="رقم هاتفك (06...)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && trySignIn()}
              inputMode="tel"
              dir="ltr"
              className="flex-1 min-w-40 border border-white/30 bg-white/10 backdrop-blur rounded-xl px-4 py-3 text-sm text-white placeholder:text-emerald-100/60 text-right focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              onClick={trySignIn}
              className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold px-6 py-3 rounded-xl transition-colors active:scale-95"
            >
              <LogIn size={18} />
              دخول
            </button>
          </div>
          {error && <p className="text-xs text-amber-200 font-medium mt-2">{error}</p>}
        </div>
      </section>
    );
  }

  const progress = Math.min(100, (deliveredTotal / MONTHLY_TARGET) * 100);
  const remaining = Math.max(0, MONTHLY_TARGET - deliveredTotal);

  return (
    <section className="max-w-6xl mx-auto px-4 pb-8">
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Gift size={20} className="text-emerald-600" />
            <h2 className="font-extrabold text-stone-800">
              حسابك — <span dir="ltr">{phone}</span>
            </h2>
          </div>
          <button
            onClick={signOut}
            className="flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-red-600 transition-colors"
          >
            <LogOut size={14} />
            خروج
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <p className="text-xs font-bold text-amber-800 mb-2">
              مكافأة الشهر: {CASHBACK} درهم عند إكمال {MONTHLY_TARGET} درهم مشتريات مستلمة
            </p>
            <div className="h-3 bg-amber-100 rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-gradient-to-l from-amber-400 to-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-amber-900">
              {remaining > 0 ? (
                <>باقي <b>{remaining} درهم</b> وترد المكافأة</>
              ) : (
                <b>مبروك! كملت الهدف — المكافأة تدار مع تسليم كل طلبية</b>
              )}
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-emerald-800">رصيد محفظتك</p>
              {walletBalance !== null && (
                <p className="text-lg font-extrabold text-emerald-700">
                  {walletBalance} درهم
                </p>
              )}
            </div>
            <button
              onClick={loadLastOrder}
              disabled={loading}
              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold py-2.5 rounded-xl transition-colors"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Repeat size={16} />}
              أعد طلب مشترياتي السابقة
            </button>
            {error && <p className="text-xs text-red-600 font-medium">{error}</p>}
            {pastItems && (
              <div className="text-xs text-emerald-900 space-y-1 border-t border-emerald-200 pt-2">
                {pastItems.map((it, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span>• {it.name} {it.variant_label ? `(${it.variant_label})` : ''} — {it.quantity_label}</span>
                    <button
                      onClick={() => { addItem(it); setPastItems(null); }}
                      className="font-bold text-emerald-700 hover:text-emerald-900 underline"
                    >
                      أضف للسلة
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
