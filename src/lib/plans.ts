export type PlanId = 'yearly' | 'monthly';
export type Plan = { id: PlanId; name: string; price: string; sub: string; badge?: string };
export type PurchaseOutcome = 'success' | 'cancelled' | 'error';

/** Mağazadan fiyat alınamazsa gösterilen fiyatlar. */
export const PLANS: Plan[] = [
  { id: 'yearly', name: 'Yıllık', price: '$150 / yıl', sub: 'Aylık $12,50 · %37 tasarruf', badge: 'EN AVANTAJLI' },
  { id: 'monthly', name: 'Aylık', price: '$20 / ay', sub: 'Esnek, her ay yenilenir' },
];
