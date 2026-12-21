export type PlanKind = 'monthly' | 'annual' | 'lifetime';

export type Plan = {
  kind: PlanKind;
  price: string; // localized, from the store
  priceValue: number;
  currency: string;
  /** Free trial length in days, only when the store says this person can get one. */
  trialDays: number;
  ref?: unknown;
};

/** Shown before the store answers, and in the web preview. Real prices come from the store. */
export const FALLBACK_PLANS: Plan[] = [
  { kind: 'annual', price: '$39.99', priceValue: 39.99, currency: 'USD', trialDays: 7 },
  { kind: 'lifetime', price: '$79.99', priceValue: 79.99, currency: 'USD', trialDays: 0 },
  { kind: 'monthly', price: '$6.99', priceValue: 6.99, currency: 'USD', trialDays: 0 },
];

export const PLAN_ORDER: PlanKind[] = ['annual', 'lifetime', 'monthly'];

export function orderPlans(plans: Plan[]): Plan[] {
  return [...plans].sort((a, b) => PLAN_ORDER.indexOf(a.kind) - PLAN_ORDER.indexOf(b.kind));
}

export function formatMoney(value: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

/** "$3.33 a month" for a yearly plan. Rounded down so we never overstate the saving. */
export function perMonth(plan: Plan, locale?: string): string | null {
  if (plan.kind !== 'annual') return null;
  return formatMoney(Math.floor((plan.priceValue / 12) * 100) / 100, plan.currency, locale);
}

/** Percent saved by yearly against twelve months of monthly. */
export function yearlySaving(plans: Plan[]): number | null {
  const y = plans.find((p) => p.kind === 'annual');
  const m = plans.find((p) => p.kind === 'monthly');
  if (!y || !m || m.priceValue <= 0) return null;
  const pct = Math.floor((1 - y.priceValue / (m.priceValue * 12)) * 100);
  return pct > 0 ? pct : null;
}

export function priceLine(plan: Plan): string {
  switch (plan.kind) {
    case 'annual': return `${plan.price} a year`;
    case 'monthly': return `${plan.price} a month`;
    case 'lifetime': return `${plan.price} once`;
  }
}

export function ctaLabel(plan: Plan): string {
  if (plan.trialDays > 0) return plan.trialDays === 7 ? 'Start my free week' : `Start my ${plan.trialDays}-day free trial`;
  switch (plan.kind) {
    case 'lifetime': return `Buy once for ${plan.price}`;
    case 'annual': return `Subscribe for ${plan.price} a year`;
    case 'monthly': return `Subscribe for ${plan.price} a month`;
  }
}

/** The plain-words terms under the button. Always says when the first charge happens. */
export function termsLine(plan: Plan, now: number, locale?: string): string {
  if (plan.kind === 'lifetime') return 'One payment. No subscription. Yours to keep.';
  const period = plan.kind === 'annual' ? 'year' : 'month';
  if (plan.trialDays > 0) {
    const end = new Date(now + plan.trialDays * 86_400_000).toLocaleDateString(locale, { month: 'long', day: 'numeric' });
    return `Free until ${end}, then ${plan.price} a ${period}. Cancel before then and you pay nothing.`;
  }
  return `${plan.price} a ${period}. Renews until you cancel. Cancel anytime.`;
}
