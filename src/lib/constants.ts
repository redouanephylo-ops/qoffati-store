export const CATEGORIES = [
  { id: 'all', label: 'الكل' },
  { id: 'basics', label: 'مواد أساسية' },
  { id: 'oils', label: 'زيوت' },
  { id: 'legumes', label: 'قطاني' },
  { id: 'canned', label: 'معلبات' },
  { id: 'spices', label: 'توابل' },
  { id: 'offers', label: 'عروض وباقات شهرية' },
] as const;

export const CITIES = ['سلا', 'الرباط'] as const;

export const NEIGHBORHOODS: Record<string, string[]> = {
  'سلا': [
    'حي السلام', 'سيدي موسى', 'حي الرياض', 'تابريكت', 'باب المريسة',
    'حي المسيرة', 'الكرامة', 'سيدي الحسني', 'بطانية', 'حي النهضة',
    'سيدي يعقوب', 'بلحاج', 'حي الشرق', 'الحي المحمدي', 'دوار العسكر',
  ],
  'الرباط': [
    'أكدال', 'اليوسفية', 'حي الرياض', 'سوسي', 'النعصير',
    'حي السلام', 'تاكدوم', 'برج السوق', 'المتوسط', 'سيدي ماء العزايم',
    'حسان', 'أوريكا', 'القبابة', 'حي الفتح', 'الصوافة',
  ],
};

export const DELIVERY_FEE = 10;
export const FREE_DELIVERY_THRESHOLD = 299;

export const WEIGHT_OPTIONS = [
  { grams: 100, label: '100 غرام' },
  { grams: 250, label: '250 غ / رابعة' },
  { grams: 500, label: '500 غ / نص كيلو' },
  { grams: 1000, label: '1 كيلو' },
];

export const BUDGET_OPTIONS = [5, 10, 20, 50];

export const ADMIN_PASSWORD = 'goufti2026';

export const DEFAULT_HERO_IMAGE =
  'https://images.pexels.com/photos/35787276/pexels-photo-35787276.jpeg?auto=compress&cs=tinysrgb&w=1600';
