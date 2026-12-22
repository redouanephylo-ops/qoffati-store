import { useEffect, useState } from 'react';
import { CartProvider } from '@/lib/cart';
import { CustomerProvider } from '@/lib/customer';
import { CATEGORIES } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import type { Category, Product, Subcategory } from '@/lib/types';
import Header from '@/components/Header';
import TrustBar from '@/components/TrustBar';
import Hero from '@/components/Hero';
import ProductCard from '@/components/ProductCard';
import CartDrawer from '@/components/CartDrawer';
import AdminPanel from '@/components/AdminPanel';
import CustomerPanel from '@/components/CustomerPanel';
import { DEFAULT_HERO_IMAGE } from '@/lib/constants';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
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
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => {
        if (data) setCategories(data);
      });

    supabase
      .from('subcategories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => {
        if (data) setSubcategories(data);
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

  const subcategoriesForActive =
    activeCategory === null
      ? []
      : subcategories.filter((s) => s.category_id === activeCategory);

  const activeCategoryProducts = activeCategory === null
    ? products
    : products.filter((p) => p.category_id === activeCategory);

  const visibleProducts =
    activeCategory === null
      ? products
      : activeSubcategory === null
        ? activeCategoryProducts
        : activeCategoryProducts.filter((p) => p.subcategory_id === activeSubcategory);

  const activeCatLabel =
    categories.find((c) => c.id === activeCategory)?.name_ar ?? '';
  const activeSubLabel =
    subcategories.find((s) => s.id === activeSubcategory)?.name_ar ?? '';

  const openCategory = (id: string | null) => {
    setActiveCategory(id);
    setActiveSubcategory(null);
  };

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
              <h2 className="text-2xl font-extrabold text-stone-800">
                {activeSubLabel || activeCatLabel || 'كل المنتجات'}
              </h2>
              <p className="text-sm text-stone-500 mt-1">
                بِع بالقطعة، بالوزن، أو بالميزانية — كيف ما بغيت
              </p>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
            <button
              onClick={() => openCategory(null)}
              className={`whitespace-nowrap text-sm font-bold px-4 py-2 rounded-full border transition-all active:scale-95 ${
                activeCategory === null
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-400 hover:text-emerald-700'
              }`}
            >
              الكل
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => openCategory(c.id)}
                className={`whitespace-nowrap text-sm font-bold px-4 py-2 rounded-full border transition-all active:scale-95 ${
                  activeCategory === c.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-400 hover:text-emerald-700'
                }`}
              >
                {c.name_ar}
              </button>
            ))}
          </div>

          {activeCategory !== null && (
            <div className="flex flex-wrap gap-2 mt-3">
              <button
                onClick={() => setActiveSubcategory(null)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${
                  activeSubcategory === null
                    ? 'bg-amber-50 text-amber-800 border-amber-400'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300'
                }`}
              >
                كل الفئات
              </button>
              {subcategoriesForActive.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSubcategory(s.id)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${
                    activeSubcategory === s.id
                      ? 'bg-amber-50 text-amber-800 border-amber-400'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300'
                  }`}
                >
                  {s.name_ar}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl h-80 animate-pulse border border-stone-100" />
              ))}
            </div>
          ) : visibleProducts.length === 0 ? (
            <p className="text-center text-stone-400 py-16">
              {activeCategory !== null && activeSubcategory !== null
                ? 'لا توجد منتجات في هاد الفئة بعد — قريباً'
                : 'ما كاين حتى منتج في هاد القسم دابا'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
              {visibleProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </main>

        <footer className="bg-emerald-900 text-emerald-100 mt-12">
          <div className="max-w-6xl mx-auto px-4 py-10 grid gap-6 sm:grid-cols-3">
            <div>
              <h3 className="text-xl font-extrabold text-white mb-1">متجر تفراوت</h3>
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
            © 2026 متجر تفراوت — جميع الحقوق محفوظة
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
