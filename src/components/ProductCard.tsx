import { useState } from 'react';
import { Product } from '@/lib/types';
import { WEIGHT_OPTIONS, BUDGET_OPTIONS } from '@/lib/constants';
import { formatPrice } from '@/lib/pricing';
import { useCart } from '@/lib/cart';
import { ShoppingBasket } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [mode, setMode] = useState<'piece' | 'weight' | 'budget'>(
    product.sale_by_piece ? 'piece' : product.sale_by_weight ? 'weight' : 'budget'
  );
  const [variantIndex, setVariantIndex] = useState(0);
  const [pieces, setPieces] = useState(1);
  const [weightGrams, setWeightGrams] = useState(1000);
  const [budget, setBudget] = useState(10);
  const [added, setAdded] = useState(false);

  const variant = product.variants[variantIndex] ?? null;
  const basePrice = product.price + (variant?.price_delta ?? 0);

  const modes: { id: 'piece' | 'weight' | 'budget'; label: string; enabled: boolean }[] = [
    { id: 'piece', label: 'بالقطعة', enabled: product.sale_by_piece },
    { id: 'weight', label: 'بالوزن', enabled: product.sale_by_weight },
    { id: 'budget', label: 'بالميزانية', enabled: product.sale_by_budget },
  ];
  const availableModes = modes.filter((m) => m.enabled);

  let amount = 0;
  let quantityLabel = '';
  let quantityValue = 0;
  if (mode === 'piece') {
    amount = basePrice * pieces;
    quantityLabel = pieces > 1 ? `${pieces} قطع` : 'قطعة واحدة';
    quantityValue = pieces;
  } else if (mode === 'weight') {
    amount = (basePrice * weightGrams) / 1000;
    quantityLabel = weightGrams >= 1000 ? `${weightGrams / 1000} كغ` : `${weightGrams} غ`;
    quantityValue = weightGrams / 1000;
  } else {
    const kg = budget / (basePrice || 1);
    amount = budget;
    quantityLabel = `${budget} درهم (${(Math.round(kg * 1000))} غ)`;
    quantityValue = kg;
  }

  const handleAdd = () => {
    addItem({
      key: `${product.id}-${mode}-${variantIndex}-${mode === 'piece' ? pieces : mode === 'weight' ? weightGrams : budget}`,
      product_id: product.id,
      name: product.name,
      image_url: product.image_url,
      variant_label: variant?.label ?? null,
      mode,
      quantity_label: quantityLabel,
      quantity_value: quantityValue,
      amount,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden flex flex-col hover:shadow-lg transition-shadow duration-300">
      <div className="h-44 bg-stone-100 overflow-hidden">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-contain p-2 bg-white"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-stone-300">
            <ShoppingBasket size={48} />
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div>
          <h3 className="font-bold text-stone-800">{product.name}</h3>
          {product.description && (
            <p className="text-xs text-stone-500 mt-1 leading-relaxed line-clamp-2">
              {product.description}
            </p>
          )}
        </div>

        {availableModes.length > 1 && (
          <div className="flex gap-1 bg-stone-100 rounded-lg p-1">
            {availableModes.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex-1 text-xs font-semibold py-1.5 rounded-md transition-colors ${
                  mode === m.id
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {product.variants.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {product.variants.map((v, i) => (
              <button
                key={v.label}
                onClick={() => setVariantIndex(i)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  variantIndex === i
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-400'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        {mode === 'piece' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPieces((p) => Math.max(1, p - 1))}
              className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 font-bold text-stone-700 transition-colors"
            >
              −
            </button>
            <span className="w-10 text-center font-bold text-stone-800">{pieces}</span>
            <button
              onClick={() => setPieces((p) => p + 1)}
              className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 font-bold text-stone-700 transition-colors"
            >
              +
            </button>
            <span className="text-xs text-stone-500 mr-auto">{formatPrice(basePrice)} / القطعة</span>
          </div>
        )}

        {mode === 'weight' && (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-1.5">
              {WEIGHT_OPTIONS.map((w) => (
                <button
                  key={w.grams}
                  onClick={() => setWeightGrams(w.grams)}
                  className={`text-xs py-1.5 rounded-lg border font-medium transition-colors ${
                    weightGrams === w.grams
                      ? 'bg-amber-50 text-amber-800 border-amber-400'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-stone-500">
              <span>{formatPrice(basePrice)} / الكيلو</span>
              {weightGrams !== 1000 && weightGrams !== 100 && weightGrams !== 250 && weightGrams !== 500 && null}
            </div>
          </div>
        )}

        {mode === 'budget' && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
              {BUDGET_OPTIONS.map((b) => (
                <button
                  key={b}
                  onClick={() => setBudget(b)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                    budget === b
                      ? 'bg-amber-50 text-amber-800 border-amber-400'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300'
                  }`}
                >
                  {b} درهم
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                value={budget}
                onChange={(e) => setBudget(Math.max(1, Number(e.target.value) || 1))}
                className="w-20 border border-stone-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <span className="text-xs text-stone-500">أدخل مبلغك بالدرهم</span>
            </div>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-stone-100">
          <div className="font-extrabold text-emerald-700">{formatPrice(amount)}</div>
          <button
            onClick={handleAdd}
            className={`flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-xl transition-all ${
              added
                ? 'bg-amber-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <ShoppingBasket size={16} />
            {added ? 'أُضيف' : 'أضف للسلة'}
          </button>
        </div>
      </div>
    </div>
  );
}
