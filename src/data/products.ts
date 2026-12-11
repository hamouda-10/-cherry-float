export type ProductCategory = 'all' | 'cream-floats' | 'egyptian-craft' | 'coffee-soda';

export interface SodaProduct {
  id: string;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  descriptionAr: string;
  priceEgp: number;
  largeExtraEgp: number;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabelAr: string;
  notes: string[];
  volumeMl: number;
  calories: number;
  image: string;
  accentHex: string;
  featured?: boolean;
  badgeText?: string;
}

export interface ProductAddon {
  id: string;
  labelAr: string;
  priceEgp: number;
}

export const PRODUCT_ADDONS: ProductAddon[] = [
  { id: 'extra-cream', labelAr: 'طبقة كريمة فوم إضافية', priceEgp: 25 },
  { id: 'extra-syrup', labelAr: 'جرعة شراب فاكهة طبيعي إضافية', priceEgp: 20 },
  { id: 'cocoa-dust', labelAr: 'رشة كاكاو بلجيكي داكن', priceEgp: 15 },
  { id: 'real-cherries', labelAr: 'حبتا كرز ماراشينو إضافيتان', priceEgp: 30 },
];

export const ICE_LEVELS = [
  { id: 'regular', labelAr: 'ثلج قياسي' },
  { id: 'less', labelAr: 'ثلج قليل' },
  { id: 'extra', labelAr: 'ثلج إضافي' },
] as const;

export type IceLevelId = (typeof ICE_LEVELS)[number]['id'];

export const SODA_PRODUCTS: SodaProduct[] = [
  {
    id: 'cherry-float',
    nameAr: 'تشيري فلوت الكلاسيكي',
    nameEn: 'Cherry Float',
    subtitleAr: 'المشروب الأيقوني لريد تايل صودا',
    descriptionAr:
      'شراب الكرز الداكن الحامض مع صودا فائقة الانتعاش ومكعبات ثلج كريستالي، تعلوه طبقة كريمة وردية ناعمة ورشة كاكاو داكن مع كرزتين لامعتين.',
    priceEgp: 165,
    largeExtraEgp: 35,
    category: 'cream-floats',
    categoryLabelAr: 'فلوت بالكريمة',
    notes: ['مثلج', 'فوار', 'كرز طبيعي'],
    volumeMl: 350,
    calories: 195,
    image: '/src/assets/images/soda_cherry_float_1797020662657.jpg',
    accentHex: '#8f5a54',
    featured: true,
    badgeText: 'الأكثر طلباً',
  },
  {
    id: 'hibiscus-pomegranate',
    nameAr: 'كركديه أسواني ورمان فلوت',
    nameEn: 'Hibiscus Pomegranate Float',
    subtitleAr: 'توقيع مصري حرفي بلمسة عصرية',
    descriptionAr:
      'خلاصة كركديه أسواني منقوع على البارد مع رمان طبيعي وصودا فوّارة، متوجة برغوة كريمة برائحة الورد وحبات الرمان الياقوتية.',
    priceEgp: 155,
    largeExtraEgp: 35,
    category: 'egyptian-craft',
    categoryLabelAr: 'نكهات مصرية',
    notes: ['كركديه أسواني', 'رمان طازج', 'رغوة ورد'],
    volumeMl: 350,
    calories: 170,
    image: '/src/assets/images/soda_hibiscus_pomegranate_1797020665813.jpg',
    accentHex: '#7d2834',
    featured: true,
    badgeText: 'إصدار القاهرة',
  },
  {
    id: 'mango-passion',
    nameAr: 'مانجو إسماعيلاوي وباشن فلوت',
    nameEn: 'Mango Passion Float',
    subtitleAr: 'انتعاش صيفي بطبقة جوز الهند',
    descriptionAr:
      'بيوريه مانجو إسماعيلاوي ناضج ممزوج بصودا باردة وباشن فروت منعش، تعلوه كريمة جوز هند مخفوقة وبذور الباشن اللامعة.',
    priceEgp: 185,
    largeExtraEgp: 40,
    category: 'egyptian-craft',
    categoryLabelAr: 'نكهات مصرية',
    notes: ['مانجو طبيعي', 'باشن فروت', 'كريمة جوز الهند'],
    volumeMl: 350,
    calories: 215,
    image: '/src/assets/images/soda_mango_passion_1797020665765.jpg',
    accentHex: '#b47422',
  },
  {
    id: 'blueberry-lavender',
    nameAr: 'توت أزرق ولافندر فلوت',
    nameEn: 'Blueberry Lavender Float',
    subtitleAr: 'توازن زهري هادئ وكريمة فانيليا',
    descriptionAr:
      'شراب التوت البري الأزرق المحضّر يومياً مع لمسة لافندر عطري وصودا نقية، يعلوه فوم فانيليا مدغشقر وحبات توت طازجة.',
    priceEgp: 175,
    largeExtraEgp: 35,
    category: 'cream-floats',
    categoryLabelAr: 'فلوت بالكريمة',
    notes: ['توت بري', 'لافندر عطري', 'فوم فانيليا'],
    volumeMl: 350,
    calories: 185,
    image: '/src/assets/images/soda_blueberry_lavender_1797020661335.jpg',
    accentHex: '#5a436e',
  },
  {
    id: 'peach-cream',
    nameAr: 'خوخ أبيض وكريمة وردية فلوت',
    nameEn: 'White Peach Cream Float',
    subtitleAr: 'حلاوة الخوخ الطازج مع فوران ناعم',
    descriptionAr:
      'شراب الخوخ الأبيض المعتّق مع مياه غازية فاخرة ومكعبات ثلج صافية، تتوسطها رغوة كريمة حريرية وشريحة خوخ مكرمل.',
    priceEgp: 170,
    largeExtraEgp: 35,
    category: 'cream-floats',
    categoryLabelAr: 'فلوت بالكريمة',
    notes: ['خوخ أبيض', 'فوران ناعم', 'كريمة حريرية'],
    volumeMl: 350,
    calories: 180,
    image: '/src/assets/images/soda_peach_cream_1797020663533.jpg',
    accentHex: '#b56e57',
  },
  {
    id: 'caramel-espresso',
    nameAr: 'كراميل مملح وإسبريسو صودا',
    nameEn: 'Salted Caramel Espresso Float',
    subtitleAr: 'قهوة مختصة فوّارة بطبقة كراميل',
    descriptionAr:
      'استخلاص مزدوج من القهوة الإثيوبية المختصة فوق صودا تونيك باردة وثلج نقي، متوجة برغوة كراميل مملح كثيفة.',
    priceEgp: 190,
    largeExtraEgp: 40,
    category: 'coffee-soda',
    categoryLabelAr: 'صودا قهوة',
    notes: ['إسبريسو مختص', 'صودا تونيك', 'كراميل مملح'],
    volumeMl: 350,
    calories: 205,
    image: '/src/assets/images/soda_caramel_espresso_1797020663999.jpg',
    accentHex: '#6c4328',
    badgeText: 'لعشاق القهوة',
  },
];

export const EGYPT_GOVERNORATES = [
  { name: 'القاهرة — الزمالك والمعادي ومصر الجديدة', fee: 45, eta: '٣٠–٤٥ دقيقة' },
  { name: 'القاهرة الجديدة — التجمع الخامس والرحاب', fee: 50, eta: '٣٥–٥٠ دقيقة' },
  { name: 'الجيزة — المهندسين والدقي والهرم', fee: 45, eta: '٣٥–٥٠ دقيقة' },
  { name: 'الشيخ زايد و٦ أكتوبر', fee: 55, eta: '٤٠–٥٥ دقيقة' },
  { name: 'الإسكندرية — سموحة وكفر عبده وسان ستيفانو', fee: 55, eta: '٤٠–٥٥ دقيقة' },
  { name: 'المنصورة وطنطا (شحن مبرد نفس اليوم)', fee: 65, eta: '٢–٤ ساعات' },
] as const;

export const FREE_DELIVERY_THRESHOLD_EGP = 450;

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('ar-EG')} ج.م`;
}
