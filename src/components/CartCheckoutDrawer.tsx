import { useEffect, useState } from 'react';
import {
  X,
  Minus,
  Plus,
  Trash2,
  Check,
  Copy,
  CreditCard,
  Smartphone,
  Banknote,
  Building2,
  Receipt,
  ArrowRight,
  ShoppingBag,
  Clock,
} from 'lucide-react';
import {
  EGYPT_GOVERNORATES,
  FREE_DELIVERY_THRESHOLD_EGP,
  ICE_LEVELS,
  formatEgp,
} from '../data/products';
import type {
  CartItem,
  PaymentMethodId,
  SavedOrder,
  WalletProviderId,
} from '../types/shop';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  orders: SavedOrder[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onOrderComplete: (order: SavedOrder) => void;
}

type DrawerView = 'cart' | 'checkout' | 'receipt' | 'orders';

const WALLET_PROVIDERS: { id: WalletProviderId; labelAr: string }[] = [
  { id: 'vodafone', labelAr: 'فودافون كاش' },
  { id: 'orange', labelAr: 'أورنج كاش' },
  { id: 'etisalat', labelAr: 'اتصالات كاش' },
  { id: 'we', labelAr: 'WE Pay' },
];

const PAYMENT_OPTIONS: {
  id: PaymentMethodId;
  titleAr: string;
  subtitleAr: string;
  icon: typeof Smartphone;
}[] = [
  {
    id: 'instapay',
    titleAr: 'إنستا باي (InstaPay)',
    subtitleAr: 'تحويل فوري بدون رسوم عبر شبكة المدفوعات اللحظية',
    icon: Building2,
  },
  {
    id: 'wallet',
    titleAr: 'محفظة إلكترونية',
    subtitleAr: 'فودافون كاش، أورنج كاش، اتصالات كاش أو WE Pay',
    icon: Smartphone,
  },
  {
    id: 'card',
    titleAr: 'بطاقة ميزة أو فيزا / ماستركارد',
    subtitleAr: 'الدفع الآمن بالبطاقات البنكية المصرية والدولية',
    icon: CreditCard,
  },
  {
    id: 'fawry',
    titleAr: 'فوري (Fawry Pay)',
    subtitleAr: 'احصل على كود دفع فوري صالح لمدة ٢٤ ساعة',
    icon: Receipt,
  },
  {
    id: 'cod',
    titleAr: 'الدفع عند الاستلام (كاش)',
    subtitleAr: 'ادفع بالجنيه المصري عند وصول المندوب لباب بيتك',
    icon: Banknote,
  },
];

export function CartCheckoutDrawer({
  open,
  onClose,
  items,
  orders,
  onUpdateQty,
  onRemoveItem,
  onOrderComplete,
}: CartCheckoutDrawerProps) {
  const [view, setView] = useState<DrawerView>('cart');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState('');

  // Checkout fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [govIndex, setGovIndex] = useState(0);
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instapay');
  const [instapaySender, setInstapaySender] = useState('');
  const [walletProvider, setWalletProvider] = useState<WalletProviderId>('vodafone');
  const [walletNumber, setWalletNumber] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [copiedIpa, setCopiedIpa] = useState(false);
  const [formError, setFormError] = useState('');
  const [latestOrder, setLatestOrder] = useState<SavedOrder | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && view === 'receipt' && !latestOrder) {
      setView('cart');
    }
  }, [open, view, latestOrder]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPriceEgp * item.quantity, 0);
  const discount = appliedPromo === 'REDTILE15' ? Math.round(subtotal * 0.15) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const selectedGov = EGYPT_GOVERNORATES[govIndex] || EGYPT_GOVERNORATES[0];
  const qualifiesFreeDelivery = afterDiscount >= FREE_DELIVERY_THRESHOLD_EGP;
  const deliveryFee = items.length === 0 || qualifiesFreeDelivery ? 0 : selectedGov.fee;
  const grandTotal = afterDiscount + deliveryFee;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD_EGP - afterDiscount);

  const handleApplyPromo = () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    if (clean === 'REDTILE15' || clean === 'CHERRY15') {
      setAppliedPromo('REDTILE15');
      setPromoError('');
    } else {
      setAppliedPromo(null);
      setPromoError('كود الخصم غير صالح. جرّب REDTILE15 لخصم ١٥٪.');
    }
  };

  const handleCopyIpa = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('redtilesoda@instapay').catch(() => {});
    }
    setCopiedIpa(true);
    setTimeout(() => setCopiedIpa(false), 2000);
  };

  const formatCardNumberInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const validateAndSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (customerName.trim().length < 3) {
      setFormError('يرجى إدخال الاسم الكامل للمستلم.');
      return;
    }

    const phoneClean = customerPhone.replace(/\D/g, '');
    if (!/^01[0125]\d{8}$/.test(phoneClean)) {
      setFormError('يرجى إدخال رقم موبايل مصري صحيح (يبدأ بـ 010 أو 011 أو 012 أو 015 ومكون من ١١ رقم).');
      return;
    }

    if (address.trim().length < 8) {
      setFormError('يرجى كتابة العنوان بالتفصيل (الشارع، رقم العمارة، الدور).');
      return;
    }

    let paymentSummaryAr = '';
    let fawryCode: string | undefined;

    if (paymentMethod === 'instapay') {
      if (instapaySender.trim().length < 3) {
        setFormError('يرجى إدخال عنوان إنستا باي الخاص بك أو آخر ٤ أرقام من رقم العملية.');
        return;
      }
      paymentSummaryAr = `إنستا باي (${instapaySender.trim()})`;
    } else if (paymentMethod === 'wallet') {
      const wClean = walletNumber.replace(/\D/g, '');
      if (!/^01[0125]\d{8}$/.test(wClean)) {
        setFormError('يرجى إدخال رقم المحفظة الإلكترونية المكون من ١١ رقم.');
        return;
      }
      const prov = WALLET_PROVIDERS.find((w) => w.id === walletProvider)?.labelAr || 'محفظة إلكترونية';
      paymentSummaryAr = `${prov} — ${wClean}`;
    } else if (paymentMethod === 'card') {
      const cDigits = cardNumber.replace(/\D/g, '');
      if (cDigits.length < 16) {
        setFormError('يرجى إدخال رقم البطاقة البنكية (١٦ رقم).');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setFormError('يرجى إدخال تاريخ الانتهاء بصيغة MM/YY.');
        return;
      }
      if (cardCvv.replace(/\D/g, '').length < 3) {
        setFormError('يرجى إدخال رمز الأمان CVV المكون من ٣ أرقام.');
        return;
      }
      if (cardHolder.trim().length < 3) {
        setFormError('يرجى إدخال الاسم المدون على البطاقة.');
        return;
      }
      const isMeeza = cDigits.startsWith('5078');
      paymentSummaryAr = `${isMeeza ? 'بطاقة ميزة' : 'بطاقة بنكية'} تنتهي بـ ${cDigits.slice(-4)}`;
    } else if (paymentMethod === 'fawry') {
      fawryCode = `94${Math.floor(10000000 + Math.random() * 89999999)}`;
      paymentSummaryAr = `فوري باي — كود ${fawryCode}`;
    } else {
      paymentSummaryAr = 'الدفع نقداً عند الاستلام (كاش)';
    }

    const orderNumber = `RTS-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: SavedOrder = {
      orderNumber,
      createdAtIso: new Date().toISOString(),
      items: items.map((i) => ({ ...i })),
      subtotalEgp: subtotal,
      discountEgp: discount,
      deliveryFeeEgp: deliveryFee,
      totalEgp: grandTotal,
      paymentMethod,
      paymentSummaryAr,
      fawryCode,
      customerName: customerName.trim(),
      customerPhone: phoneClean,
      governorate: selectedGov.name,
      address: address.trim(),
      etaAr: selectedGov.eta,
    };

    setLatestOrder(newOrder);
    onOrderComplete(newOrder);
    setAppliedPromo(null);
    setPromoInput('');
    setView('receipt');
  };

  const getIceLabel = (id: string) =>
    ICE_LEVELS.find((i) => i.id === id)?.labelAr || 'ثلج قياسي';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#261616]/45"
      role="dialog"
      aria-modal="true"
      aria-label="سلة التسوق وإتمام الطلب"
      onClick={onClose}
    >
      <div
        data-lenis-prevent
        className="relative flex h-full w-full max-w-lg flex-col bg-[#f6f4f4] text-[#261616] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#261616]/10 px-6 py-4">
          <div className="flex items-center gap-3">
            {view === 'checkout' && (
              <button
                type="button"
                onClick={() => setView('cart')}
                aria-label="العودة للسلة"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#261616] hover:bg-[#ecebec] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-ruqaa text-2xl font-bold text-[#261616]">
              {view === 'cart' && 'سلة المشروبات'}
              {view === 'checkout' && 'إتمام الطلب والدفع'}
              {view === 'receipt' && 'تم تأكيد طلبك'}
              {view === 'orders' && 'طلباتي السابقة'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {orders.length > 0 && view !== 'orders' && (
              <button
                type="button"
                onClick={() => setView('orders')}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#8f5a54] hover:bg-[#8f5a54]/10 whitespace-nowrap cursor-pointer"
              >
                طلباتي ({orders.length.toLocaleString('ar-EG')})
              </button>
            )}
            {view === 'orders' && (
              <button
                type="button"
                onClick={() => setView('cart')}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#8f5a54] hover:bg-[#8f5a54]/10 whitespace-nowrap cursor-pointer"
              >
                السلة
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق السلة"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#261616] hover:bg-[#ecebec] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* VIEW 1: CART */}
          {view === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ecebec] text-[#8f5a54]">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <h3 className="font-ruqaa mt-4 text-2xl font-bold text-[#261616]">
                    سلتك فارغة حالياً
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#261616]/65">
                    اختر مشروبك المفضل من قائمة ريد تايل صودا وسنحضّره طازجاً بالثلج النقي والكريمة الوردية.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 rounded-full bg-[#8f5a54] px-7 py-3 text-sm font-semibold text-white hover:bg-[#612420] cursor-pointer"
                  >
                    تصفح القائمة
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Free delivery progress */}
                  <div className="rounded-xl bg-[#ecebec] px-4 py-3 text-xs text-[#261616]/80">
                    {qualifiesFreeDelivery ? (
                      <p className="font-semibold text-[#612420]">
                        تهانينا! طلبك مؤهل للتوصيل المبرد المجاني.
                      </p>
                    ) : (
                      <p>
                        أضف بقيمة{' '}
                        <span className="font-semibold tabular-nums text-[#612420]">
                          {formatEgp(remainingForFree)}
                        </span>{' '}
                        للحصول على توصيل مجاني (فوق {formatEgp(FREE_DELIVERY_THRESHOLD_EGP)}).
                      </p>
                    )}
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#d2cfd0]">
                      <div
                        className="h-full rounded-full bg-[#8f5a54] transition-all duration-300"
                        style={{
                          width: `${Math.min(100, (afterDiscount / FREE_DELIVERY_THRESHOLD_EGP) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Items list */}
                  <ul className="divide-y divide-[#261616]/10">
                    {items.map((item) => (
                      <li key={item.key} className="flex gap-4 py-4 first:pt-0">
                        <img
                          src={item.image}
                          alt={item.nameAr}
                          referrerPolicy="no-referrer"
                          className="h-20 w-20 shrink-0 rounded-xl object-cover bg-[#ecebec]"
                        />
                        <div className="flex flex-1 flex-col justify-between min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-ruqaa text-lg font-bold text-[#261616] truncate">
                                {item.nameAr}
                              </h4>
                              <p className="text-xs text-[#261616]/60 mt-0.5">
                                {item.size === 'large' ? 'حجم كبير (٥٠٠ مل)' : 'حجم وسط (٣٥٠ مل)'}
                                <span aria-hidden="true" className="mx-1.5">·</span>
                                {getIceLabel(item.iceLevel)}
                              </p>
                              {item.addonLabels.length > 0 && (
                                <p className="text-xs text-[#8f5a54] mt-0.5">
                                  + {item.addonLabels.join('، ')}
                                </p>
                              )}
                              {item.note && (
                                <p className="text-xs text-[#261616]/55 mt-0.5">
                                  ملاحظة: {item.note}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.key)}
                              aria-label={`حذف ${item.nameAr}`}
                              className="p-1 text-[#261616]/45 hover:text-[#612420] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 rounded-full border border-[#261616]/15 bg-white px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, -1)}
                                aria-label="تقليل الكمية"
                                className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-[#ecebec] cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[20px] text-center text-xs font-semibold tabular-nums">
                                {item.quantity.toLocaleString('ar-EG')}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, 1)}
                                aria-label="زيادة الكمية"
                                className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-[#ecebec] cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="text-sm font-semibold tabular-nums text-[#261616]">
                              {formatEgp(item.unitPriceEgp * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Promo code */}
                  <div className="border-t border-[#261616]/10 pt-4">
                    <label htmlFor="promo-code" className="block text-xs font-medium text-[#261616]/70 mb-1.5">
                      كود الخصم (جرّب <span className="font-mono font-semibold text-[#612420]">REDTILE15</span> لخصم ١٥٪)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="promo-code"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="أدخل كود الخصم"
                        className="flex-1 rounded-xl border border-[#261616]/15 bg-white px-3.5 py-2 text-sm text-[#261616] focus:border-[#8f5a54] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="rounded-xl border border-[#8f5a54] px-4 py-2 text-xs font-semibold text-[#8f5a54] hover:bg-[#8f5a54] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        تطبيق
                      </button>
                    </div>
                    {appliedPromo && (
                      <p className="mt-1.5 text-xs font-medium text-[#612420]">
                        تم تطبيق خصم ١٥٪ بنجاح (−{formatEgp(discount)})
                      </p>
                    )}
                    {promoError && (
                      <p className="mt-1.5 text-xs text-red-700">{promoError}</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* VIEW 2: CHECKOUT & LOCAL EGYPTIAN PAYMENTS */}
          {view === 'checkout' && (
            <form id="egypt-checkout-form" onSubmit={validateAndSubmitOrder} className="space-y-6">
              {/* Customer & Delivery */}
              <div className="space-y-3.5">
                <h3 className="text-sm font-semibold text-[#261616]">بيانات التوصيل</h3>
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium text-[#261616]/70 mb-1">
                    الاسم الكامل
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: كريم محمود"
                    className="w-full rounded-xl border border-[#261616]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#8f5a54] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="c-phone" className="block text-xs font-medium text-[#261616]/70 mb-1">
                    رقم الموبايل المصري
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full rounded-xl border border-[#261616]/15 bg-white px-3.5 py-2.5 text-sm text-left tabular-nums focus:border-[#8f5a54] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="c-gov" className="block text-xs font-medium text-[#261616]/70 mb-1">
                    المنطقة / المحافظة
                  </label>
                  <select
                    id="c-gov"
                    value={govIndex}
                    onChange={(e) => setGovIndex(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#261616]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#8f5a54] focus:outline-none"
                  >
                    {EGYPT_GOVERNORATES.map((g, idx) => (
                      <option key={g.name} value={idx}>
                        {g.name} — {qualifiesFreeDelivery ? 'توصيل مجاني' : formatEgp(g.fee)} ({g.eta})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="c-address" className="block text-xs font-medium text-[#261616]/70 mb-1">
                    العنوان بالتفصيل
                  </label>
                  <textarea
                    id="c-address"
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الشارع، رقم العقار، الدور، علامة مميزة"
                    className="w-full rounded-xl border border-[#261616]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#8f5a54] focus:outline-none"
                  />
                </div>
              </div>

              {/* Egyptian Local Payment Methods */}
              <div className="space-y-3 border-t border-[#261616]/10 pt-5">
                <h3 className="text-sm font-semibold text-[#261616]">
                  طريقة الدفع (بالجنيه المصري)
                </h3>

                <div className="space-y-2.5">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className={`rounded-xl border transition-colors ${
                          active
                            ? 'border-[#8f5a54] bg-white'
                            : 'border-[#261616]/12 bg-white/55 hover:border-[#261616]/25'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-right cursor-pointer"
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                              active
                                ? 'bg-[#8f5a54] text-white'
                                : 'bg-[#ecebec] text-[#261616]/70'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#261616]">{opt.titleAr}</p>
                            <p className="text-xs text-[#261616]/60">{opt.subtitleAr}</p>
                          </div>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              active ? 'border-[#8f5a54] bg-[#8f5a54]' : 'border-[#261616]/30'
                            }`}
                          >
                            {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                          </span>
                        </button>

                        {/* Method-specific Egyptian payment inputs */}
                        {active && opt.id === 'instapay' && (
                          <div className="border-t border-[#261616]/8 px-4 py-3.5 space-y-3 bg-[#f6f4f4]/60 rounded-b-xl">
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#ecebec] px-3 py-2">
                              <div className="text-xs">
                                <span className="block text-[#261616]/65">عنوان إنستا باي للتحويل:</span>
                                <span dir="ltr" className="font-mono font-semibold text-[#612420]">
                                  redtilesoda@instapay
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={handleCopyIpa}
                                className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-[#261616] border border-[#261616]/12 hover:bg-[#ecebec] cursor-pointer"
                              >
                                {copiedIpa ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                <span>{copiedIpa ? 'تم النسخ' : 'نسخ'}</span>
                              </button>
                            </div>
                            <div>
                              <label htmlFor="ipa-sender" className="block text-xs text-[#261616]/70 mb-1">
                                عنوان إنستا باي الخاص بك أو رقم مرجع التحويل
                              </label>
                              <input
                                id="ipa-sender"
                                type="text"
                                dir="ltr"
                                value={instapaySender}
                                onChange={(e) => setInstapaySender(e.target.value)}
                                placeholder="yourname@instapay"
                                className="w-full rounded-lg border border-[#261616]/15 bg-white px-3 py-2 text-sm text-left focus:border-[#8f5a54] focus:outline-none"
                              />
                            </div>
                          </div>
                        )}

                        {active && opt.id === 'wallet' && (
                          <div className="border-t border-[#261616]/8 px-4 py-3.5 space-y-3 bg-[#f6f4f4]/60 rounded-b-xl">
                            <div className="grid grid-cols-2 gap-2">
                              {WALLET_PROVIDERS.map((wp) => (
                                <button
                                  key={wp.id}
                                  type="button"
                                  onClick={() => setWalletProvider(wp.id)}
                                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                                    walletProvider === wp.id
                                      ? 'border-[#8f5a54] bg-[#8f5a54] text-white'
                                      : 'border-[#261616]/12 bg-white text-[#261616]/80'
                                  }`}
                                >
                                  {wp.labelAr}
                                </button>
                              ))}
                            </div>
                            <div>
                              <label htmlFor="wallet-num" className="block text-xs text-[#261616]/70 mb-1">
                                رقم المحفظة الإلكترونية
                              </label>
                              <input
                                id="wallet-num"
                                type="tel"
                                dir="ltr"
                                value={walletNumber}
                                onChange={(e) => setWalletNumber(e.target.value)}
                                placeholder="01012345678"
                                className="w-full rounded-lg border border-[#261616]/15 bg-white px-3 py-2 text-sm text-left tabular-nums focus:border-[#8f5a54] focus:outline-none"
                              />
                            </div>
                          </div>
                        )}

                        {active && opt.id === 'card' && (
                          <div className="border-t border-[#261616]/8 px-4 py-3.5 space-y-3 bg-[#f6f4f4]/60 rounded-b-xl">
                            <p className="text-xs text-[#261616]/65">
                              يدعم بطاقات ميزة (Meeza) المصرية وفيزا وماستركارد بالجنيه المصري.
                            </p>
                            <div>
                              <label htmlFor="card-num" className="block text-xs text-[#261616]/70 mb-1">
                                رقم البطاقة
                              </label>
                              <input
                                id="card-num"
                                type="text"
                                inputMode="numeric"
                                dir="ltr"
                                value={cardNumber}
                                onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                                placeholder="5078 1234 5678 9012"
                                className="w-full rounded-lg border border-[#261616]/15 bg-white px-3 py-2 text-sm text-left tabular-nums focus:border-[#8f5a54] focus:outline-none"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label htmlFor="card-exp" className="block text-xs text-[#261616]/70 mb-1">
                                  تاريخ الانتهاء
                                </label>
                                <input
                                  id="card-exp"
                                  type="text"
                                  inputMode="numeric"
                                  dir="ltr"
                                  value={cardExpiry}
                                  onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                                  placeholder="08/28"
                                  className="w-full rounded-lg border border-[#261616]/15 bg-white px-3 py-2 text-sm text-left tabular-nums focus:border-[#8f5a54] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label htmlFor="card-cvv" className="block text-xs text-[#261616]/70 mb-1">
                                  رمز الأمان CVV
                                </label>
                                <input
                                  id="card-cvv"
                                  type="password"
                                  inputMode="numeric"
                                  maxLength={4}
                                  dir="ltr"
                                  value={cardCvv}
                                  onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                  placeholder="123"
                                  className="w-full rounded-lg border border-[#261616]/15 bg-white px-3 py-2 text-sm text-left tabular-nums focus:border-[#8f5a54] focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label htmlFor="card-holder" className="block text-xs text-[#261616]/70 mb-1">
                                الاسم على البطاقة
                              </label>
                              <input
                                id="card-holder"
                                type="text"
                                value={cardHolder}
                                onChange={(e) => setCardHolder(e.target.value)}
                                placeholder="KARIM MAHMOUD"
                                className="w-full rounded-lg border border-[#261616]/15 bg-white px-3 py-2 text-sm focus:border-[#8f5a54] focus:outline-none"
                              />
                            </div>
                          </div>
                        )}

                        {active && opt.id === 'fawry' && (
                          <div className="border-t border-[#261616]/8 px-4 py-3 bg-[#f6f4f4]/60 rounded-b-xl text-xs text-[#261616]/75 leading-relaxed">
                            عند تأكيد الطلب سيصدر لك كود دفع فوري (١٠ أرقام) يمكنك سداده فوراً عبر تطبيق myFawry أو أي ماكينة فوري قريبة منك.
                          </div>
                        )}

                        {active && opt.id === 'cod' && (
                          <div className="border-t border-[#261616]/8 px-4 py-3 bg-[#f6f4f4]/60 rounded-b-xl text-xs text-[#261616]/75 leading-relaxed">
                            المبلغ المطلوب عند الاستلام:{' '}
                            <span className="font-semibold tabular-nums text-[#612420]">
                              {formatEgp(grandTotal)}
                            </span>{' '}
                            — التوصيل في عبوات حرارية مبردة تحفظ طبقة الكريمة والثلج.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                  {formError}
                </div>
              )}
            </form>
          )}

          {/* VIEW 3: ORDER RECEIPT */}
          {view === 'receipt' && latestOrder && (
            <div className="space-y-5 py-2">
              <div className="rounded-2xl bg-[#ecebec] p-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#8f5a54] text-white">
                  <Check className="h-6 w-6" />
                </div>
                <p className="mt-3 text-xs font-medium text-[#8f5a54]">
                  رقم الطلب #{latestOrder.orderNumber}
                </p>
                <h3 className="font-ruqaa mt-1 text-3xl font-bold text-[#261616]">
                  شكراً لطلبك يا {latestOrder.customerName}
                </h3>
                <p className="mt-1.5 text-sm text-[#261616]/70">
                  جاري تحضير مشروباتك الآن — وقت التوصيل المتوقع {latestOrder.etaAr}.
                </p>
              </div>

              {latestOrder.fawryCode && (
                <div className="rounded-xl border border-[#8f5a54]/40 bg-[#8f5a54]/8 p-4 text-center">
                  <p className="text-xs font-medium text-[#612420]">كود الدفع عبر فوري (صالح ٢٤ ساعة)</p>
                  <p dir="ltr" className="mt-1 font-mono text-2xl font-bold tracking-widest text-[#261616] tabular-nums">
                    {latestOrder.fawryCode}
                  </p>
                </div>
              )}

              <div className="space-y-2.5 rounded-xl border border-[#261616]/10 bg-white p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#261616]/65">طريقة الدفع</span>
                  <span className="font-medium text-[#261616]">{latestOrder.paymentSummaryAr}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#261616]/65">المنطقة</span>
                  <span className="font-medium text-[#261616] text-left">{latestOrder.governorate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#261616]/65">العنوان</span>
                  <span className="font-medium text-[#261616] text-left max-w-[60%]">{latestOrder.address}</span>
                </div>
                <div className="border-t border-[#261616]/10 pt-2.5 mt-2.5 space-y-1.5">
                  {latestOrder.items.map((it) => (
                    <div key={it.key} className="flex justify-between text-xs text-[#261616]/80">
                      <span>
                        {it.quantity.toLocaleString('ar-EG')}× {it.nameAr}
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatEgp(it.unitPriceEgp * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#261616]/10 pt-2.5 flex justify-between font-bold text-[#261616]">
                  <span>الإجمالي</span>
                  <span className="tabular-nums">{formatEgp(latestOrder.totalEgp)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setView('cart');
                  onClose();
                }}
                className="w-full rounded-full bg-[#8f5a54] py-3.5 text-sm font-semibold text-white hover:bg-[#612420] cursor-pointer"
              >
                العودة إلى المتجر
              </button>
            </div>
          )}

          {/* VIEW 4: SAVED ORDERS */}
          {view === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#261616]/60">
                  لا توجد طلبات مسجلة حتى الآن.
                </p>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.orderNumber}
                    className="rounded-xl border border-[#261616]/10 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#8f5a54] tabular-nums">
                        طلب #{ord.orderNumber}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-[#261616]/55">
                        <Clock className="h-3.5 w-3.5" />
                        {new Date(ord.createdAtIso).toLocaleDateString('ar-EG', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <ul className="text-xs text-[#261616]/80 space-y-1">
                      {ord.items.map((it) => (
                        <li key={it.key} className="flex justify-between">
                          <span>
                            {it.quantity.toLocaleString('ar-EG')}× {it.nameAr}
                          </span>
                          <span className="tabular-nums">{formatEgp(it.unitPriceEgp * it.quantity)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center justify-between border-t border-[#261616]/10 pt-2 text-xs">
                      <span className="text-[#261616]/65">{ord.paymentSummaryAr}</span>
                      <span className="font-bold text-[#261616] tabular-nums">
                        {formatEgp(ord.totalEgp)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer Totals & CTA */}
        {(view === 'cart' || view === 'checkout') && items.length > 0 && (
          <div className="border-t border-[#261616]/12 bg-[#f6f4f4] px-6 py-4 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#261616]/70">
                <span>المجموع الفرعي</span>
                <span className="tabular-nums">{formatEgp(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#612420]">
                  <span>خصم ({appliedPromo})</span>
                  <span className="tabular-nums">−{formatEgp(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#261616]/70">
                <span>التوصيل المبرد</span>
                <span className="tabular-nums">
                  {deliveryFee === 0 ? 'مجاني' : formatEgp(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#261616]/10 pt-2 text-base font-bold text-[#261616]">
                <span>الإجمالي النهائي</span>
                <span className="tabular-nums">{formatEgp(grandTotal)}</span>
              </div>
            </div>

            {view === 'cart' ? (
              <button
                type="button"
                onClick={() => setView('checkout')}
                className="w-full rounded-full bg-[#8f5a54] py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#612420] cursor-pointer"
              >
                إتمام الطلب واختيار الدفع
              </button>
            ) : (
              <button
                type="submit"
                form="egypt-checkout-form"
                className="w-full rounded-full bg-[#8f5a54] py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#612420] cursor-pointer"
              >
                تأكيد الطلب — {formatEgp(grandTotal)}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
