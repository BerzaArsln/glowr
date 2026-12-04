// Abonelikler: RevenueCat (App Store + Google Play).
//
// Kurulum:
//  1. App Store Connect ve Google Play Console'da iki abonelik oluştur:
//       glowr_pro_yearly  -> 150 USD / yıl
//       glowr_pro_monthly -> 20 USD / ay
//  2. RevenueCat'te ürünleri "pro" entitlement'ına bağla, "default" offering'e
//     Annual ve Monthly paketleri olarak ekle.
//  3. .env içine EXPO_PUBLIC_REVENUECAT_IOS_KEY ve EXPO_PUBLIC_REVENUECAT_ANDROID_KEY yaz.
//  4. Development build al (Expo Go'da yerel ödeme modülü çalışmaz): npx expo run:ios
//
// Anahtar yoksa geliştirme sırasında sahte satın alma çalışır; yayın sürümünde satın alma kapalıdır.
import { Linking, Platform } from 'react-native';
import Purchases, { PACKAGE_TYPE, PURCHASES_ERROR_CODE, type PurchasesError } from 'react-native-purchases';
import { PLANS, type Plan, type PlanId, type PurchaseOutcome } from './plans';

export { PLANS, type Plan, type PlanId, type PurchaseOutcome } from './plans';

const ENTITLEMENT = 'pro';
const API_KEY = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

export const purchasesLive = !!API_KEY;

let configured = false;
function setup(): boolean {
  if (!API_KEY) return false;
  if (!configured) {
    Purchases.configure({ apiKey: API_KEY });
    configured = true;
  }
  return true;
}

async function packages() {
  const offerings = await Purchases.getOfferings();
  const list = offerings.current?.availablePackages ?? [];
  return {
    yearly: list.find((p) => p.packageType === PACKAGE_TYPE.ANNUAL),
    monthly: list.find((p) => p.packageType === PACKAGE_TYPE.MONTHLY),
  };
}

/** Mağazadaki yerel fiyatlarla planlar (ör. Türkiye'de TL). */
export async function loadPlans(): Promise<Plan[]> {
  if (!setup()) return PLANS;
  try {
    const pk = await packages();
    return PLANS.map((plan) => {
      const pkg = pk[plan.id];
      if (!pkg) return plan;
      const { priceString, pricePerMonthString } = pkg.product;
      return plan.id === 'yearly'
        ? { ...plan, price: `${priceString} / yıl`, sub: pricePerMonthString ? `Aylık ${pricePerMonthString}` : plan.sub }
        : { ...plan, price: `${priceString} / ay` };
    });
  } catch {
    return PLANS;
  }
}

export async function purchase(plan: PlanId): Promise<PurchaseOutcome> {
  if (!setup()) {
    if (!__DEV__) return 'error';
    await new Promise((r) => setTimeout(r, 800));
    return 'success';
  }
  try {
    const pkg = (await packages())[plan];
    if (!pkg) return 'error';
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return customerInfo.entitlements.active[ENTITLEMENT] ? 'success' : 'error';
  } catch (e) {
    const err = e as PurchasesError;
    return err?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR || err?.userCancelled ? 'cancelled' : 'error';
  }
}

/** true: Pro bulundu · false: aktif abonelik yok · null: kontrol edilemedi */
export async function restore(): Promise<boolean | null> {
  if (!setup()) return null;
  try {
    const info = await Purchases.restorePurchases();
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return null;
  }
}

/** Uygulama açılışında abonelik durumunu doğrular. */
export async function checkPro(): Promise<boolean | null> {
  if (!setup()) return null;
  try {
    const info = await Purchases.getCustomerInfo();
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return null;
  }
}

/** Hesaba giriş yapılınca abonelik o hesaba bağlanır (başka cihazda da geçerli olur). */
export async function identify(userId: string | null): Promise<void> {
  if (!setup()) return;
  try {
    if (userId) await Purchases.logIn(userId);
    else if (!(await Purchases.isAnonymous())) await Purchases.logOut();
  } catch {
    // yok say
  }
}

export async function manageSubscriptions(): Promise<void> {
  const url = Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions';
  await Linking.openURL(url).catch(() => {});
}
