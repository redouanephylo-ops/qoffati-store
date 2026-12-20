import { CATEGORIES } from '@/lib/constants';

interface CategoryTabsProps {
  active: string;
  onChange: (id: string) => void;
}

export default function CategoryTabs({ active, onChange }: CategoryTabsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
      {CATEGORIES.map((c) => (
        <button
          key={c.id}
          onClick={() => onChange(c.id)}
          className={`whitespace-nowrap text-sm font-bold px-4 py-2 rounded-full border transition-all active:scale-95 ${
            active === c.id
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
              : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-400 hover:text-emerald-700'
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
