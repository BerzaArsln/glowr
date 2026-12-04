// Web önizlemesi: ödeme SAHTE. "Satın al" Pro'yu açar, para alınmaz.
// Gerçek ödeme mobil uygulamada RevenueCat ile yapılır (purchases.ts).
import { PLANS, type Plan, type PlanId, type PurchaseOutcome } from './plans';

export { PLANS, type Plan, type PlanId, type PurchaseOutcome } from './plans';

export const purchasesLive = false;

export async function loadPlans(): Promise<Plan[]> {
  return PLANS;
}

export async function purchase(_plan: PlanId): Promise<PurchaseOutcome> {
  await new Promise((r) => setTimeout(r, 800));
  return 'success';
}

export async function restore(): Promise<boolean | null> {
  return null;
}

export async function checkPro(): Promise<boolean | null> {
  return null;
}

export async function identify(_userId: string | null): Promise<void> {}

export async function manageSubscriptions(): Promise<void> {}
