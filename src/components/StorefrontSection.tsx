import { useMemo, useState } from 'react';
import { SlidersHorizontal, Plus, Check, MapPin, Clock, Phone, ArrowUp } from 'lucide-react';
import {
  SODA_PRODUCTS,
  formatEgp,
  type ProductCategory,
  type SodaProduct,
} from '../data/products';

interface StorefrontSectionProps {
  onQuickAdd: (product: SodaProduct) => void;
  onCustomize: (product: SodaProduct) => void;
  onScrollTop: () => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';

const CATEGORY_TABS: { id: ProductCategory; labelAr: string }[] = [
  { id: 'all', labelAr: 'كل المشروبات' },
  { id: 'cream-floats', labelAr: 'فلوت بالكريمة' },
  { id: 'egyptian-craft', labelAr: 'نكهات مصرية' },
  { id: 'coffee-soda', labelAr: 'صودا قهوة' },
];

const BRANCHES = [
  {
    city: 'القاهرة — الزمالك',
    address: '١٨ شارع البرازيل، بجوار حديقة الأسماك',
    hours: 'يومياً ١١ صباحاً – ١ بعد منتصف الليل',
    phone: '02 2735 4410',
  },
  {
    city: 'القاهرة الجديدة — التجمع الخامس',
    address: 'ووتر واي ١، الدور الأرضي، الممشى الجنوبي',
    hours: 'يومياً ١٢ ظهراً – ٢ بعد منتصف الليل',
    phone: '02 2618 9022',
  },
  {
    city: 'الإسكندرية — كفر عبده',
    address: '٩ شارع سانت جيني، مقابل الميدان',
    hours: 'يومياً ١٢ ظهراً – ١ بعد منتصف الليل',
    phone: '03 546 2180',
  },
];

export function StorefrontSection({
  onQuickAdd,
  onCustomize,
  onScrollTop,
}: StorefrontSectionProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredProducts = useMemo(() => {
    const base =
      activeCategory === 'all'
        ? SODA_PRODUCTS
        : SODA_PRODUCTS.filter((p) => p.category === activeCategory);

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.priceEgp - b.priceEgp);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.priceEgp - a.priceEgp);
    }
    return base;
  }, [activeCategory, sortBy]);

  const handleQuickAddClick = (product: SodaProduct) => {
    onQuickAdd(product);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  return (
    <div className="relative z-10 bg-[#ecebec] text-[#261616]">
      {/* Storefront Catalog Section */}
      <section id="shop" className="mx-auto max-w-[1280px] px-5 sm:px-10 pt-20 pb-24 border-t border-[#261616]/10">
        {/* Editorial Heading & Filter Controls */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#8f5a54] tracking-wide">
              المتجر الإلكتروني · التوصيل المبرد داخل مصر
            </p>
            <h2 className="font-ruqaa mt-2 text-4xl sm:text-5xl font-bold leading-snug text-[#261616] [text-wrap:balance]">
              تشكيلة مشروبات ريد تايل صودا
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#261616]/75">
              كل كوب يُحضّر عند الطلب من شراب الفاكهة الطبيعي، ثلج كريستالي نقي، وطبقة كريمة مخفوقة طازجة.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Category Filter */}
            <div
              role="tablist"
              aria-label="تصنيف المشروبات"
              className="flex flex-wrap items-center gap-1 rounded-xl bg-[#e0dedf] p-1"
            >
              {CATEGORY_TABS.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#f6f4f4] text-[#261616] shadow-xs'
                        : 'text-[#261616]/70 hover:text-[#261616]'
                    }`}
                  >
                    {tab.labelAr}
                  </button>
                );
              })}
            </div>

            {/* Sort selector */}
            <div className="flex items-center gap-2 rounded-xl border border-[#261616]/12 bg-[#f6f4f4] px-3 py-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#8f5a54]" />
              <select
                aria-label="ترتيب المنتجات"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-transparent text-xs sm:text-sm font-medium text-[#261616] focus:outline-none cursor-pointer"
              >
                <option value="featured">الأكثر مبيعاً</option>
                <option value="price-asc">السعر: من الأقل</option>
                <option value="price-desc">السعر: من الأعلى</option>
              </select>
            </div>
          </div>
        </div>

        {/* Uniform 3-column Product Grid */}
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const added = recentlyAddedId === product.id;
            const imgBroken = brokenImages[product.id];
            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-[20px] bg-[#f6f4f4] transition-transform duration-200 hover:-translate-y-0.5 shadow-[0_14px_40px_-28px_rgba(38,22,22,0.28)]"
              >
                {/* Uniform 4:3 Studio Image */}
                <button
                  type="button"
                  onClick={() => onCustomize(product)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#e4e1e2] text-right cursor-pointer"
                >
                  {!imgBroken ? (
                    <img
                      src={product.image}
                      alt={product.nameAr}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#ecebec] to-[#d2cfd0] p-6 text-center">
                      <span className="font-ruqaa text-2xl text-[#612420]">{product.nameAr}</span>
                      <span className="mt-1 text-xs text-[#261616]/60">{product.categoryLabelAr}</span>
                    </div>
                  )}
                </button>

                {/* Uniform Card Body */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8f5a54]">
                      <span>{product.categoryLabelAr}</span>
                      {product.badgeText && (
                        <span className="font-semibold text-[#612420]">{product.badgeText}</span>
                      )}
                    </div>

                    <h3 className="font-ruqaa mt-1.5 text-2xl font-bold leading-snug text-[#261616]">
                      <button
                        type="button"
                        onClick={() => onCustomize(product)}
                        className="text-right hover:text-[#612420] transition-colors cursor-pointer"
                      >
                        {product.nameAr}
                      </button>
                    </h3>

                    {/* Clean unboxed tasting notes */}
                    <p className="mt-1.5 text-xs text-[#261616]/55">
                      {product.notes.join(' · ')}
                    </p>

                    <p className="mt-3 text-sm leading-relaxed text-[#261616]/75 line-clamp-2">
                      {product.descriptionAr}
                    </p>
                  </div>

                  {/* Aligned Price & Actions Baseline */}
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#261616]/10 pt-4">
                    <div>
                      <span className="font-ruqaa text-2xl font-bold text-[#261616] tabular-nums">
                        {formatEgp(product.priceEgp)}
                      </span>
                      <span className="block text-[11px] text-[#261616]/50">
                        {product.volumeMl} مل · شامل الضريبة
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCustomize(product)}
                        className="rounded-full border border-[#261616]/18 px-3.5 py-2 text-xs font-medium text-[#261616] transition-colors hover:border-[#8f5a54] hover:text-[#612420] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        تخصيص
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAddClick(product)}
                        className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          added ? 'bg-[#612420]' : 'bg-[#8f5a54] hover:bg-[#612420]'
                        }`}
                      >
                        {added ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>أُضيف</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>أضف للسلة</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Local Egyptian Payments & Delivery Strip */}
        <div className="mt-16 border-y border-[#261616]/10 py-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#261616]">
                خيارات دفع محلية مرنة بالجنيه المصري
              </p>
              <p className="mt-1 text-xs text-[#261616]/65">
                إنستا باي · فودافون كاش · أورنج واتصالات كاش · بطاقات ميزة وفيزا · فوري · الدفع عند الاستلام
              </p>
            </div>
            <p className="text-xs font-medium text-[#8f5a54]">
              توصيل مبرد مجاني للطلبات فوق {formatEgp(450)} · كود الخصم REDTILE15
            </p>
          </div>
        </div>
      </section>

      {/* Visit / Branches Section */}
      <section id="visit" className="mx-auto max-w-[1280px] px-5 sm:px-10 pb-20">
        <div className="grid gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4">
            <p className="text-xs font-semibold text-[#8f5a54]">زورونا في البار</p>
            <h2 className="font-ruqaa mt-2 text-4xl font-bold leading-snug text-[#261616]">
              فروع ريد تايل صودا في مصر
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#261616]/75">
              استمتع بتجربة تحضير المشروب أمامك بأدوات النحاس والزجاج المصقول، أو اطلب التوصيل المبرد مباشرة من أقرب فرع.
            </p>
          </div>

          <div className="lg:col-span-8 grid gap-6 sm:grid-cols-3">
            {BRANCHES.map((branch) => (
              <div
                key={branch.city}
                className="flex flex-col justify-between rounded-[18px] bg-[#f6f4f4] p-5 border border-[#261616]/8"
              >
                <div>
                  <h3 className="font-ruqaa text-xl font-bold text-[#261616]">{branch.city}</h3>
                  <div className="mt-3 space-y-2 text-xs text-[#261616]/75 leading-relaxed">
                    <p className="flex items-start gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#8f5a54]" />
                      <span>{branch.address}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#8f5a54]" />
                      <span>{branch.hours}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#8f5a54]" />
                      <span dir="ltr" className="tabular-nums">{branch.phone}</span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#261616]/10 py-8">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#261616]/60">
          <div className="flex items-center gap-3">
            <span className="font-ruqaa text-lg font-bold text-[#261616]">ريد تايل صودا</span>
            <span aria-hidden="true">·</span>
            <span>بار الصودا الحرفية — القاهرة والإسكندرية</span>
          </div>

          <button
            type="button"
            onClick={onScrollTop}
            className="flex items-center gap-1.5 font-medium text-[#8f5a54] hover:text-[#612420] transition-colors cursor-pointer"
          >
            <span>العودة لقصة التحضير</span>
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
