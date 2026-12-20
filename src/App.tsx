import { useEffect, useState } from 'react';
import { CartProvider } from '@/lib/cart';
import { CustomerProvider } from '@/lib/customer';
import { CATEGORIES } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/lib/types';
import Header from '@/components/Header';
import TrustBar from '@/components/TrustBar';
import Hero from '@/components/Hero';
import CategoryTabs from '@/components/CategoryTabs';
import ProductCard from '@/components/ProductCard';
import CartDrawer from '@/components/CartDrawer';
import AdminPanel from '@/components/AdminPanel';
import CustomerPanel from '@/components/CustomerPanel';
import { DEFAULT_HERO_IMAGE } from '@/lib/constants';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [adminOpen, setAdminOpen] = useState(false);
  const [heroUrl, setHeroUrl] = useState(DEFAULT_HERO_IMAGE);

  useEffect(() => {
    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'ar');
  }, []);

  useEffect(() => {
    supabase
      .from('settings')
      .select('value')
      .eq('key', 'hero_image_url')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value) setHeroUrl(data.value);
      });

    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error && data) setProducts(data);
        setLoading(false);
      });
  }, []);

  const filtered =
    category === 'all' ? products : products.filter((p) => p.category === category);

  return (
    <CustomerProvider>
      <CartProvider>
      <div className="min-h-screen bg-stone-50 font-body">
        <TrustBar />
        <Header onOpenAdmin={() => setAdminOpen(true)} />
        <Hero imageUrl={heroUrl} />

        <CustomerPanel />

        <main id="products" className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-stone-800">منتجات المتجر</h2>
              <p className="text-sm text-stone-500 mt-1">
                بِع بالقطعة، بالوزن، أو بالميزانية — كيف ما بغيت
              </p>
            </div>
          </div>

          <CategoryTabs active={category} onChange={setCategory} />

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl h-80 animate-pulse border border-stone-100" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-stone-400 py-16">ما كاين حتى منتج في هاد التصنيف دابا</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </main>

        <footer className="bg-emerald-900 text-emerald-100 mt-12">
          <div className="max-w-6xl mx-auto px-4 py-10 grid gap-6 sm:grid-cols-3">
            <div>
              <h3 className="text-xl font-extrabold text-white mb-1">قُفّتي</h3>
              <p className="text-sm text-amber-300 font-semibold">خير الدار، حتال لباب الدار</p>
            </div>
            <div className="text-sm leading-relaxed">
              <p className="font-bold text-white mb-1">مناطق التوصيل</p>
              <p>سلا والرباط — توصيل بـ 10 دراهم، مجاني من 299 درهم</p>
            </div>
            <div className="text-sm leading-relaxed">
              <p className="font-bold text-white mb-1">ضمان الثقة</p>
              <p>افحص سلعتك قبل الأداء — إرجاع أو تغيير فوري لأي منتج ما عجبكش</p>
            </div>
          </div>
          <div className="border-t border-emerald-800 py-4 text-center text-xs text-emerald-300">
            © 2026 قُفّتي — جميع الحقوق محفوظة
          </div>
        </footer>

        <CartDrawer />
        <AdminPanel
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          onHeroChanged={(url) => setHeroUrl(url)}
        />
      </div>
      </CartProvider>
    </CustomerProvider>
  );
}
