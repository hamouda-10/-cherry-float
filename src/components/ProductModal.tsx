import { useEffect, useState } from 'react';
import { Minus, Plus, X, Check } from 'lucide-react';
import {
  ICE_LEVELS,
  PRODUCT_ADDONS,
  formatEgp,
  type IceLevelId,
  type SodaProduct,
} from '../data/products';
import { buildCartItemKey, type CartItem, type CupSize } from '../types/shop';

interface ProductModalProps {
  product: SodaProduct | null;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [size, setSize] = useState<CupSize>('regular');
  const [iceLevel, setIceLevel] = useState<IceLevelId>('regular');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (product) {
      setSize('regular');
      setIceLevel('regular');
      setSelectedAddons([]);
      setQuantity(1);
      setNote('');
      setImgError(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const addonsTotal = selectedAddons.reduce((sum, id) => {
    const addon = PRODUCT_ADDONS.find((a) => a.id === id);
    return sum + (addon ? addon.priceEgp : 0);
  }, 0);

  const unitPrice =
    product.priceEgp + (size === 'large' ? product.largeExtraEgp : 0) + addonsTotal;
  const lineTotal = unitPrice * quantity;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const addonLabels = selectedAddons
      .map((id) => PRODUCT_ADDONS.find((a) => a.id === id)?.labelAr)
      .filter((v): v is string => Boolean(v));

    onAddToCart({
      key: buildCartItemKey(product.id, size, iceLevel, selectedAddons),
      productId: product.id,
      nameAr: product.nameAr,
      image: product.image,
      size,
      iceLevel,
      addonIds: selectedAddons,
      addonLabels,
      unitPriceEgp: unitPrice,
      quantity,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261616]/50 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        data-lenis-prevent
        className="relative grid w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[22px] bg-[#f6f4f4] text-[#261616] shadow-2xl md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="absolute top-4 left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#f6f4f4]/90 text-[#261616] border border-[#261616]/12 transition-colors hover:bg-[#ecebec] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Image side */}
        <div className="md:col-span-5 bg-[#ecebec] flex flex-col justify-between">
          <div className="relative aspect-[4/3] md:aspect-auto md:h-full min-h-[260px] w-full overflow-hidden">
            {!imgError ? (
              <img
                src={product.image}
                alt={product.nameAr}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#ecebec] to-[#d2cfd0] p-6 text-center">
                <span className="font-ruqaa text-3xl text-[#612420]">{product.nameAr}</span>
                <span className="mt-2 text-xs text-[#261616]/60">{product.categoryLabelAr}</span>
              </div>
            )}
          </div>
        </div>

        {/* Customization side */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium text-[#8f5a54]">
                {product.categoryLabelAr}
                <span aria-hidden="true" className="mx-2">·</span>
                <span>{product.volumeMl} مل</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span className="tabular-nums">{product.calories} سعرة</span>
              </p>
              <h3
                id="product-modal-title"
                className="font-ruqaa mt-1.5 text-3xl sm:text-4xl font-bold leading-snug text-[#261616]"
              >
                {product.nameAr}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#261616]/75">
                {product.descriptionAr}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#8f5a54]">
                {product.notes.map((n, idx) => (
                  <span key={n}>
                    {idx > 0 && <span aria-hidden="true" className="ml-2 text-[#261616]/30">·</span>}
                    {n}
                  </span>
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div className="border-t border-[#261616]/10 pt-4">
              <span className="block text-sm font-semibold text-[#261616] mb-2.5">
                اختر الحجم
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSize('regular')}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition-colors cursor-pointer ${
                    size === 'regular'
                      ? 'border-[#8f5a54] bg-[#8f5a54]/10 text-[#261616] font-semibold'
                      : 'border-[#261616]/12 bg-white/60 text-[#261616]/75 hover:border-[#8f5a54]/50'
                  }`}
                >
                  <span>وسط (٣٥٠ مل)</span>
                  <span className="tabular-nums text-xs text-[#8f5a54]">
                    {formatEgp(product.priceEgp)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSize('large')}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition-colors cursor-pointer ${
                    size === 'large'
                      ? 'border-[#8f5a54] bg-[#8f5a54]/10 text-[#261616] font-semibold'
                      : 'border-[#261616]/12 bg-white/60 text-[#261616]/75 hover:border-[#8f5a54]/50'
                  }`}
                >
                  <span>كبير (٥٠٠ مل)</span>
                  <span className="tabular-nums text-xs text-[#8f5a54]">
                    +{formatEgp(product.largeExtraEgp)}
                  </span>
                </button>
              </div>
            </div>

            {/* Ice level */}
            <div>
              <span className="block text-sm font-semibold text-[#261616] mb-2.5">
                درجة الثلج
              </span>
              <div className="grid grid-cols-3 gap-2">
                {ICE_LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setIceLevel(lvl.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
                      iceLevel === lvl.id
                        ? 'border-[#8f5a54] bg-[#8f5a54] text-white font-medium'
                        : 'border-[#261616]/12 bg-white/60 text-[#261616]/80 hover:border-[#8f5a54]/50'
                    }`}
                  >
                    {lvl.labelAr}
                  </button>
                ))}
              </div>
            </div>

            {/* Add-ons */}
            <div>
              <span className="block text-sm font-semibold text-[#261616] mb-2.5">
                إضافات اختيارية
              </span>
              <div className="space-y-2">
                {PRODUCT_ADDONS.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition-colors cursor-pointer ${
                        checked
                          ? 'border-[#8f5a54] bg-[#8f5a54]/8 text-[#261616]'
                          : 'border-[#261616]/10 bg-white/50 text-[#261616]/80 hover:border-[#261616]/25'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            checked
                              ? 'border-[#8f5a54] bg-[#8f5a54] text-white'
                              : 'border-[#261616]/25 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span>{addon.labelAr}</span>
                      </span>
                      <span className="tabular-nums text-xs font-medium text-[#8f5a54]">
                        +{formatEgp(addon.priceEgp)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Special note */}
            <div>
              <label htmlFor="drink-note" className="block text-xs font-medium text-[#261616]/70 mb-1.5">
                ملاحظة للباريستا (اختياري)
              </label>
              <input
                id="drink-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="مثال: سكر أقل أو الكريمة على جنب"
                className="w-full rounded-xl border border-[#261616]/15 bg-white/80 px-3.5 py-2.5 text-sm text-[#261616] placeholder:text-[#261616]/40 focus:border-[#8f5a54] focus:outline-none"
              />
            </div>
          </div>

          {/* Contiguous purchase action bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#261616]/12 pt-5">
            <div className="flex items-center gap-3 rounded-full border border-[#261616]/15 bg-white/70 px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="تقليل الكمية"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#261616] hover:bg-[#ecebec] cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[24px] text-center text-sm font-semibold tabular-nums">
                {quantity.toLocaleString('ar-EG')}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="زيادة الكمية"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#261616] hover:bg-[#ecebec] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 min-w-[200px] flex items-center justify-center gap-3 rounded-full bg-[#8f5a54] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#612420] whitespace-nowrap cursor-pointer"
            >
              <span>أضف إلى السلة</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatEgp(lineTotal)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
