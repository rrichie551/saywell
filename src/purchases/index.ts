import { Linking, Platform } from 'react-native';
import Purchases, { INTRO_ELIGIBILITY_STATUS, LOG_LEVEL, PACKAGE_TYPE, type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { orderPlans } from '../core/plans';
import { ENTITLEMENT, FALLBACK_PLANS, type Plan, type PlanKind, type PurchaseResult } from './types';

export * from './types';

// Public SDK keys from RevenueCat (Project settings > API keys). They are meant to ship in the app.
const KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});
// Only UI-test builds simulate purchases. A store build without a key never unlocks Pro.
const SIMULATE = process.env.EXPO_PUBLIC_E2E === '1';

let configured = false;
let simPro = false;
const listeners = new Set<(pro: boolean) => void>();
const emit = (pro: boolean) => listeners.forEach((l) => l(pro));
const isPro = (info: CustomerInfo) => Boolean(info.entitlements.active[ENTITLEMENT]);

export const storeConfigured = () => configured;

export async function initPurchases(): Promise<boolean> {
  if (configured || !KEY) return configured;
  try {
    if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN);
    Purchases.configure({ apiKey: KEY });
    configured = true;
    Purchases.addCustomerInfoUpdateListener((info) => emit(isPro(info)));
  } catch {
    configured = false;
  }
  return configured;
}

export function onProChange(cb: (pro: boolean) => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export async function getIsPro(): Promise<boolean> {
  if (!configured) return SIMULATE && simPro;
  try { return isPro(await Purchases.getCustomerInfo()); } catch { return false; }
}

function kindOf(p: PurchasesPackage): PlanKind | null {
  switch (p.packageType) {
    case PACKAGE_TYPE.MONTHLY: return 'monthly';
    case PACKAGE_TYPE.ANNUAL: return 'annual';
    case PACKAGE_TYPE.LIFETIME: return 'lifetime';
    default: return null;
  }
}

function trialDays(p: PurchasesPackage): number {
  const intro = p.product.introPrice;
  if (!intro || intro.price !== 0) return 0;
  const n = intro.periodNumberOfUnits;
  switch (intro.periodUnit) {
    case 'DAY': return n;
    case 'WEEK': return n * 7;
    case 'MONTH': return n * 30;
    default: return 0;
  }
}

export async function getPlans(): Promise<Plan[]> {
  if (!configured) return FALLBACK_PLANS;
  try {
    const off = await Purchases.getOfferings();
    const pkgs = off.current?.availablePackages ?? [];
    const plans: Plan[] = [];
    for (const p of pkgs) {
      const kind = kindOf(p);
      if (!kind) continue;
      // Apple and Google decide trial eligibility; on iOS RevenueCat tells us if this person already used one.
      let days = trialDays(p);
      if (days && Platform.OS === 'ios') {
        try {
          const elig = await Purchases.checkTrialOrIntroductoryPriceEligibility([p.product.identifier]);
          if (elig[p.product.identifier]?.status === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE) days = 0;
        } catch { /* keep store answer */ }
      }
      plans.push({ kind, price: p.product.priceString, priceValue: p.product.price, currency: p.product.currencyCode, trialDays: days, ref: p });
    }
    return plans.length ? orderPlans(plans) : FALLBACK_PLANS;
  } catch {
    return FALLBACK_PLANS;
  }
}

export async function purchase(plan: Plan): Promise<PurchaseResult> {
  if (!configured || !plan.ref) {
    if (SIMULATE) { simPro = true; emit(true); return 'purchased'; }
    return 'unavailable';
  }
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.ref as PurchasesPackage);
    const pro = isPro(customerInfo);
    emit(pro);
    return pro ? 'purchased' : 'error';
  } catch (e) {
    return (e as { userCancelled?: boolean }).userCancelled ? 'cancelled' : 'error';
  }
}

export async function restore(): Promise<boolean> {
  if (!configured) return SIMULATE && simPro;
  try {
    const pro = isPro(await Purchases.restorePurchases());
    emit(pro);
    return pro;
  } catch {
    return false;
  }
}

/** Opens the place to type an offer code: Apple's sheet on iPhone, Google Play's redeem page on Android. */
export async function redeemCode(): Promise<void> {
  if (Platform.OS === 'ios' && configured) {
    try { await Purchases.presentCodeRedemptionSheet(); return; } catch { /* fall through */ }
  }
  if (Platform.OS === 'android') await Linking.openURL('https://play.google.com/redeem');
}

/** Where people manage or cancel their subscription. */
export async function manageSubscription(): Promise<void> {
  const url = Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions';
  await Linking.openURL(url);
}
