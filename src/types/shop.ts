import type { IceLevelId, SodaProduct } from '../data/products';

export type CupSize = 'regular' | 'large';

export interface CartItem {
  key: string;
  productId: string;
  nameAr: string;
  image: string;
  size: CupSize;
  iceLevel: IceLevelId;
  addonIds: string[];
  addonLabels: string[];
  unitPriceEgp: number;
  quantity: number;
  note?: string;
}

export type PaymentMethodId = 'instapay' | 'wallet' | 'card' | 'fawry' | 'cod';

export type WalletProviderId = 'vodafone' | 'orange' | 'etisalat' | 'we';

export interface SavedOrder {
  orderNumber: string;
  createdAtIso: string;
  items: CartItem[];
  subtotalEgp: number;
  discountEgp: number;
  deliveryFeeEgp: number;
  totalEgp: number;
  paymentMethod: PaymentMethodId;
  paymentSummaryAr: string;
  fawryCode?: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  address: string;
  etaAr: string;
}

export function buildCartItemKey(
  productId: string,
  size: CupSize,
  iceLevel: IceLevelId,
  addonIds: string[]
): string {
  return `${productId}|${size}|${iceLevel}|${[...addonIds].sort().join(',')}`;
}

export function createQuickCartItem(product: SodaProduct): CartItem {
  return {
    key: buildCartItemKey(product.id, 'regular', 'regular', []),
    productId: product.id,
    nameAr: product.nameAr,
    image: product.image,
    size: 'regular',
    iceLevel: 'regular',
    addonIds: [],
    addonLabels: [],
    unitPriceEgp: product.priceEgp,
    quantity: 1,
  };
}
