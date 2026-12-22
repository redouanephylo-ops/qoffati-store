export const CATEGORIES = [
  { id: 'all', label: 'الكل' },
  { id: 'basics', label: 'مواد أساسية' },
  { id: 'oils', label: 'زيوت' },
  { id: 'legumes', label: 'قطاني' },
  { id: 'canned', label: 'معلبات' },
  { id: 'spices', label: 'توابل' },
  { id: 'cleaning', label: 'مواد التنظيف' },
  { id: 'offers', label: 'عروض وباقات شهرية' },
] as const;

export const CITIES = ['سلا', 'الرباط'] as const;

export const NEIGHBORHOODS: Record<string, string[]> = {
  'سلا': [
    'حي السلام', 'تابريكت', 'بطانة', 'سيدي موسى', 'باب المريسة',
    'حي الرحمة', 'حي الانبعاث', 'حي كريمة', 'العيايدة', 'سلا الجديدة',
    'بيت المستقبل', 'بيت المستقبل 2', 'الضحى الكزارة', 'الكزارة',
    'حي الشماعو', 'المزرعة', 'حي النهضة', 'سيدي عبد الله', 'بوقنادل'
  ],
  'الرباط': [
    'أكدال', 'حي الرياض', 'حسان', 'المدينة القديمة', 'المحيط',
    'ديور الجامع', 'العكاري', 'يعقوب المنصور', 'حي الفتح', 'المنال',
    'G5', 'القامرة', 'الحي المحمدي', 'السويسي', 'الأوداية',
    'أبي رقراق', 'النهضة', 'التقدم', 'اليوسفية', 'المنزه', 'الليمون'
  ],
};

export const DELIVERY_FEE = 10;
export const FREE_DELIVERY_THRESHOLD = 199;

export const WEIGHT_OPTIONS = [
  { grams: 100, label: '100 غرام' },
  { grams: 250, label: '250 غ / رابعة' },
  { grams: 500, label: '500 غ / نص كيلو' },
  { grams: 1000, label: '1 كيلو' },
];

export const BUDGET_OPTIONS = [5, 10, 20, 50];

export const ADMIN_PASSWORD = 'goufti2026';

export const DEFAULT_HERO_IMAGE =
  'https://i.ibb.co/sd0k2Yd7/Whats-App-Image-2026-12-22-at-18-34-05.jpg';
