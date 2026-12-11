/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { SODA_PRODUCTS, formatEgp, type SodaProduct } from './data/products';
import { initSodaStage, type SodaStageController } from './lib/sodaStageEngine';
import {
  createQuickCartItem,
  type CartItem,
  type SavedOrder,
} from './types/shop';
import { ProductModal } from './components/ProductModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { StorefrontSection } from './components/StorefrontSection';

const CART_STORAGE_KEY = 'red_tile_soda_cart_v1';
const ORDERS_STORAGE_KEY = 'red_tile_soda_orders_v1';

const CHERRY_FLOAT_PRODUCT = SODA_PRODUCTS[0];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const noteTextRef = useRef<HTMLSpanElement>(null);
  const storyWrapperRef = useRef<HTMLDivElement>(null);
  const storyCardRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<SodaStageController | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    loadStorage<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [orders, setOrders] = useState<SavedOrder[]>(() =>
    loadStorage<SavedOrder[]>(ORDERS_STORAGE_KEY, [])
  );
  const [selectedProduct, setSelectedProduct] = useState<SodaProduct | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navSolid, setNavSolid] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist cart & orders locally
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {}
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {}
  }, [orders]);

  // Initialize WebGL2 chroma-key + spliced MP4Box/WebCodecs + Lenis engine
  useEffect(() => {
    if (
      !stageRef.current ||
      !shadowRef.current ||
      !canvasRef.current ||
      !noteRef.current ||
      !noteTextRef.current ||
      !storyWrapperRef.current ||
      !storyCardRef.current
    ) {
      return;
    }

    const pinEls = Array.from(
      storyWrapperRef.current.querySelectorAll<HTMLElement>('.story-pin')
    );
    const headEls = Array.from(
      storyWrapperRef.current.querySelectorAll<HTMLElement>('.story-head')
    );

    const ctrl = initSodaStage({
      stageEl: stageRef.current,
      shadowEl: shadowRef.current,
      canvasEl: canvasRef.current,
      noteEl: noteRef.current,
      noteTextEl: noteTextRef.current,
      storyWrapperEl: storyWrapperRef.current,
      storyCardEl: storyCardRef.current,
      pinEls,
      headEls,
    });

    controllerRef.current = ctrl;
    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
  }, []);

  // Pause Lenis scroll when drawer or modal is open
  useEffect(() => {
    if (drawerOpen || selectedProduct) {
      controllerRef.current?.pauseScroll();
      document.body.style.overflow = 'hidden';
    } else {
      controllerRef.current?.resumeScroll();
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen, selectedProduct]);

  // Solidify top bar background once user scrolls into storefront
  useEffect(() => {
    const onScroll = () => {
      const wrapper = storyWrapperRef.current;
      if (!wrapper) return;
      const threshold = wrapper.offsetHeight - window.innerHeight * 0.85;
      setNavSolid(window.scrollY > threshold);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  };

  const handleAddCartItem = (incoming: CartItem) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === incoming.key);
      if (existing) {
        return prev.map((item) =>
          item.key === incoming.key
            ? {
                ...item,
                quantity: item.quantity + incoming.quantity,
                note: incoming.note || item.note,
              }
            : item
        );
      }
      return [...prev, incoming];
    });
    showToast(`تمت إضافة «${incoming.nameAr}» إلى السلة`);
  };

  const handleQuickAdd = (product: SodaProduct) => {
    handleAddCartItem(createQuickCartItem(product));
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleOrderComplete = (order: SavedOrder) => {
    setOrders((prev) => [order, ...prev].slice(0, 20));
    setCartItems([]);
  };

  const handleAnchorScroll = (e: React.MouseEvent<HTMLAnchorElement>, selector: string) => {
    e.preventDefault();
    controllerRef.current?.scrollToTarget(selector, 1.8);
  };

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div dir="rtl" className="min-h-screen bg-[#ecebec] text-[#261616]">
      {/* Fixed 3-Zone Top Navigation Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-30 flex items-center justify-between gap-8 px-5 sm:px-12 h-16 sm:h-[88px] transition-colors duration-200 ${
          navSolid
            ? 'bg-[#ecebec]/95 border-b border-[#261616]/10'
            : 'bg-transparent'
        }`}
      >
        {/* Zone 1: Single-line Brand Wordmark in Aref Ruqaa */}
        <a
          href="#s1"
          onClick={(e) => handleAnchorScroll(e, '#s1')}
          className="font-ruqaa text-2xl sm:text-[30px] font-bold text-[#261616] whitespace-nowrap shrink-0 leading-none"
        >
          ريد تايل صودا
        </a>

        {/* Zone 2: 4 Concise Single-Line Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-10 text-sm font-medium text-[#261616]/85"
        >
          <a
            href="#s1"
            onClick={(e) => handleAnchorScroll(e, '#s1')}
            className="hover:text-[#612420] transition-colors whitespace-nowrap shrink-0"
          >
            القصة
          </a>
          <a
            href="#s2"
            onClick={(e) => handleAnchorScroll(e, '#s2')}
            className="hover:text-[#612420] transition-colors whitespace-nowrap shrink-0"
          >
            التحضير
          </a>
          <a
            href="#shop"
            onClick={(e) => handleAnchorScroll(e, '#shop')}
            className="hover:text-[#612420] transition-colors whitespace-nowrap shrink-0"
          >
            المتجر
          </a>
          <a
            href="#visit"
            onClick={(e) => handleAnchorScroll(e, '#visit')}
            className="hover:text-[#612420] transition-colors whitespace-nowrap shrink-0"
          >
            الفروع
          </a>
        </nav>

        {/* Zone 3: Single Primary Action (Cart Trigger) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-2 rounded-full bg-[#8f5a54] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#612420] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>السلة</span>
            {totalCount > 0 && (
              <span className="tabular-nums">({totalCount.toLocaleString('ar-EG')})</span>
            )}
          </button>
        </div>
      </header>

      {/* Fixed WebGL2 Chroma-Key Stage (Glass on Left in RTL) */}
      <div id="story-stage" ref={stageRef} aria-hidden="true">
        <div id="glass-shadow" ref={shadowRef} />
        <canvas id="glass-canvas" ref={canvasRef} />
      </div>

      {/* Fixed Handwritten Arabic Ruq'ah Step Note */}
      <div id="story-note" ref={noteRef} aria-hidden="true">
        <span ref={noteTextRef} />
        <svg viewBox="0 0 62 40">
          <path d="M60 4 C 44 6, 32 30, 6 30 M16 22 L5 30 L15 37" />
        </svg>
      </div>

      {/* 4-Section Interactive Scroll Story */}
      <main ref={storyWrapperRef} className="story-main">
        {/* Section 1: Hero */}
        <section id="s1" className="story-sec">
          <div className="story-pin">
            <p className="story-copy story-fade d1">
              كرز داكن، صودا باردة
              <br />
              ورغوة كريمة وردية.
            </p>
            <h1 className="story-head">
              <span className="line">
                <span>تشيري فلوت</span>
              </span>
            </h1>
          </div>
        </section>

        {/* Section 2: Step 01 — Cherry Syrup */}
        <section id="s2" className="story-sec">
          <div className="story-pin">
            <div className="story-step story-fade d1">٠١</div>
            <p className="story-copy story-fade d2">
              شراب الكرز الحامض الغني
              <br />
              يضع الأساس لكل رشفة.
            </p>
            <h2 className="story-head">
              <span className="line">
                <span>الكرز أولاً</span>
              </span>
            </h2>
          </div>
        </section>

        {/* Section 3: Step 02 — Ice & Soda */}
        <section id="s3" className="story-sec">
          <div className="story-pin">
            <div className="story-step story-fade d1">٠٢</div>
            <p className="story-copy story-fade d2">
              ثلج نقي وصودا فوّارة
              <br />
              يرفعان النكهة ويمنحانها الانتعاش.
            </p>
            <h2 className="story-head">
              <span className="line">
                <span>فوران في المنتصف</span>
              </span>
            </h2>
          </div>
        </section>

        {/* Section 4: Step 03 — Cream, Cocoa, Stir, Cherries + Signature Product Card */}
        <section id="s4" className="story-sec">
          <div className="story-pin">
            <div className="story-step story-fade d1">٠٣</div>

            <div ref={storyCardRef} className="story-card">
              <h2 className="story-card-title">تشيري فلوت</h2>
              <p className="story-card-text">
                شراب كرز داكن مع صودا باردة ومكعبات ثلج صافية، تعلوها طبقة كريمة وردية ناعمة ورشة كاكاو داكن.
              </p>

              {/* Clean unboxed tasting notes */}
              <div className="story-card-meta">
                <span>مثلج</span>
                <span aria-hidden="true">·</span>
                <span>فوار</span>
                <span aria-hidden="true">·</span>
                <span>كرز طبيعي</span>
              </div>

              <div className="story-card-row">
                <div className="story-card-price">
                  {formatEgp(CHERRY_FLOAT_PRODUCT.priceEgp)}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(CHERRY_FLOAT_PRODUCT)}
                    className="rounded-full border border-[#261616]/18 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#261616] hover:border-[#8f5a54] hover:text-[#612420] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    تخصيص
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(CHERRY_FLOAT_PRODUCT)}
                    className="rounded-full bg-[#8f5a54] px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#612420] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    اطلب الآن
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Full Arabic E-Commerce Storefront & Egyptian Branches */}
      <StorefrontSection
        onQuickAdd={handleQuickAdd}
        onCustomize={(p) => setSelectedProduct(p)}
        onScrollTop={() => controllerRef.current?.scrollToTarget('#s1', 2)}
      />

      {/* Product Customization Modal */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddCartItem}
      />

      {/* Cart & Egyptian Payment Checkout Drawer */}
      <CartCheckoutDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={cartItems}
        orders={orders}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOrderComplete={handleOrderComplete}
      />

      {/* Subtle Add-to-Cart Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-40 flex items-center gap-4 rounded-2xl bg-[#261616] px-5 py-3.5 text-sm text-[#f6f4f4] shadow-xl"
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => {
              setToastMsg(null);
              setDrawerOpen(true);
            }}
            className="font-semibold text-[#f1dcdc] hover:underline whitespace-nowrap cursor-pointer"
          >
            عرض السلة
          </button>
        </div>
      )}
    </div>
  );
}
