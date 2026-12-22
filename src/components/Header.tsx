import { useCart } from '@/lib/cart';
import { ShoppingBasket, Settings } from 'lucide-react';

interface HeaderProps {
  onOpenAdmin: () => void;
}

export default function Header({ onOpenAdmin }: HeaderProps) {
  const { count, openCart } = useCart();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-md shadow-emerald-600/20">
            <ShoppingBasket className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-emerald-800 leading-tight">متجر تفراوت</h1>
            <p className="text-[11px] text-amber-600 font-semibold">خير الدار، حتال لباب الدار</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAdmin}
            className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-emerald-700 px-3 py-2 rounded-lg hover:bg-emerald-50 transition-colors"
            title="دخول الإدارة"
          >
            <Settings size={18} />
            <span className="hidden sm:inline">الإدارة</span>
          </button>
          <button
            onClick={openCart}
            className="relative flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-md shadow-emerald-600/25 transition-all active:scale-95"
          >
            <ShoppingBasket size={20} />
            <span className="hidden sm:inline">السلة</span>
            {count > 0 && (
              <span className="absolute -top-2 -left-2 bg-amber-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center shadow">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
