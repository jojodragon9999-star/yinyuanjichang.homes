import brandsData from '../../../data/brands.json';
import offersData from '../../../data/offers.json';
import couponsData from '../../../data/coupons.json';
import linksData from '../../../data/links.json';
import priceHistoryData from '../../../data/price-history.json';
import clientsData from '../../../data/clients.json';
import protocolsData from '../../../data/protocols.json';
import regionsData from '../../../data/regions.json';
import riskEventsData from '../../../data/risk-events.json';

export const brands = brandsData as any[];
export const offers = offersData as any[];
export const coupons = couponsData as any[];
export const links = linksData as any[];
export const priceHistory = priceHistoryData as any[];
export const clients = clientsData as any[];
export const protocols = protocolsData as any[];
export const regions = regionsData as any[];
export const riskEvents = riskEventsData as any[];

export function getBrandById(brandId: string) {
  return brands.find((b) => b.brand_id === brandId) || null;
}

export function getOffersByBrand(brandId: string) {
  const order = ['monthly', 'quarterly', 'semiannual', 'yearly', 'onetime'];
  return offers
    .filter((o) => o.brand_id === brandId)
    .sort((a, b) => {
      const ia = order.indexOf(a.billing_cycle);
      const ib = order.indexOf(b.billing_cycle);
      if (ia !== ib) return ia - ib;
      return (a.price_cny || 99999) - (b.price_cny || 99999);
    });
}

export function getCouponByBrand(brandId: string) {
  return coupons.find((c) => c.brand_id === brandId) || null;
}

export function getLinkByBrand(brandId: string) {
  return links.find((l) => l.brand_id === brandId) || null;
}

export const CYCLE_ORDER = ['monthly', 'quarterly', 'semiannual', 'yearly', 'onetime'] as const;
export const CYCLE_LABELS: Record<string, string> = {
  monthly: '月付',
  quarterly: '季付',
  semiannual: '半年付',
  yearly: '年付',
  onetime: '一次性'
};
