import { ShieldCheck, RotateCcw } from 'lucide-react';

interface HeroProps {
  imageUrl: string;
}

export default function Hero({ imageUrl }: HeroProps) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        <img src="https://i.ibb.co/sd0k2Yd7/Whats-App-Image-2026-12-22-at-18-34-05.jpg" alt="سوق مغربي أصيل" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-l from-emerald-950/90 via-emerald-950/70 to-emerald-900/40" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 py-16 sm:py-24">
        <div className="max-w-xl">
          <span className="inline-block bg-amber-400/90 text-emerald-950 text-xs font-bold px-4 py-1.5 rounded-full mb-4">
            توصيل لسلا والرباط
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-snug mb-3">
            خير الدار، حتال لباب الدار
          </h1>
          <p className="text-emerald-50/90 text-base sm:text-lg leading-relaxed mb-6">
            مؤونة الدار من البقالة الأساسية بأسعار الجملة: قطاني، زيوت، توابل، معلبات وأكثر —
            نقدّموها لباب داركم في سلا والرباط.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#products"
              className="bg-amber-400 hover:bg-amber-300 text-emerald-950 font-bold px-6 py-3 rounded-xl shadow-lg transition-all active:scale-95"
            >
              تسوّق الآن
            </a>
            <span className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 text-white text-sm font-medium px-4 py-3 rounded-xl">
              <ShieldCheck size={18} className="text-amber-300" />
              افحص سلعتك عند الاستلام قبل أن تدفع أي درهم، وأرجع أو غيّر أي منتج لا يعجبك بكل حرية
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
