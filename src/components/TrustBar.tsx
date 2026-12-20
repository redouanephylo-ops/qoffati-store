import { ShieldCheck, Truck, RotateCcw, Banknote } from 'lucide-react';

const ITEMS = [
  { icon: Truck, text: 'توصيل بـ 10 دراهم فقط ومجاني ابتداءً من 299 درهم' },
  { icon: Banknote, text: 'تفقد طلبيتك قبل الأداء مع إمكانية الإرجاع أو التغيير الفوري' },
  { icon: ShieldCheck, text: 'افحص سلعتك عند الاستلام قبل أن تدفع أي درهم' },
  { icon: RotateCcw, text: 'أرجع أو غيّر أي منتج لا يعجبك بكل حرية' },
];

export default function TrustBar() {
  return (
    <section className="bg-emerald-800 text-white">
      <div className="max-w-6xl mx-auto px-4 py-2.5 overflow-x-auto">
        <div className="flex gap-6 min-w-max">
          {ITEMS.map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-2 text-xs sm:text-sm font-medium whitespace-nowrap">
              <Icon size={16} className="text-amber-300 shrink-0" />
              <span>{text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
