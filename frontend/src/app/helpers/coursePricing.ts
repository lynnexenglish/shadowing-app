import type { CoursePricing } from "../Types";

export interface CurrentPrice {
  /** Price to charge right now (the discount price while a discount runs) */
  usd: number | null;
  krw: number | null;
  /** The regular price, only set while that currency is discounted */
  originalUsd: number | null;
  originalKrw: number | null;
  discountActive: boolean;
  /** When the running discount ends, if it has an end date */
  discountEndsAt: Date | null;
  /** Rounded percentage off, for a "25% off" badge */
  discountPercent: number | null;
}

function toTime(value: string | null): number | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

/**
 * Whole percentage off. Rounds down, so a course that still costs something
 * never shows "100% off" ($200 to $1 is 99%). Null below 1%, where the badge
 * falls back to a plain "Sale" label.
 */
function percentOff(regular: number, discounted: number) {
  if (regular <= 0) return null;
  // The tiny epsilon keeps float noise (24.999999...) from dropping a point
  const percent = Math.floor(((regular - discounted) / regular) * 100 + 1e-9);
  return percent >= 1 ? percent : null;
}

/** True while now is inside the discount window (open-ended on either side). */
export function isDiscountWindowOpen(pricing: CoursePricing, now: number) {
  const start = toTime(pricing.discount_starts_at);
  const end = toTime(pricing.discount_ends_at);
  if (start !== null && now < start) return false;
  if (end !== null && now >= end) return false;
  return true;
}

/**
 * The price a student pays at a given moment. A discount only counts for a
 * currency that has both a regular and a lower discount price.
 */
export function getCurrentPrice(
  pricing: CoursePricing,
  now: number = Date.now()
): CurrentPrice {
  const windowOpen = isDiscountWindowOpen(pricing, now);
  const { price_usd, price_krw, discount_price_usd, discount_price_krw } =
    pricing;

  const usdDiscounted =
    windowOpen &&
    price_usd !== null &&
    discount_price_usd !== null &&
    discount_price_usd < price_usd;
  const krwDiscounted =
    windowOpen &&
    price_krw !== null &&
    discount_price_krw !== null &&
    discount_price_krw < price_krw;
  const discountActive = usdDiscounted || krwDiscounted;
  const endsAt = toTime(pricing.discount_ends_at);

  let discountPercent: number | null = null;
  if (usdDiscounted) {
    discountPercent = percentOff(price_usd, discount_price_usd);
  } else if (krwDiscounted) {
    discountPercent = percentOff(price_krw, discount_price_krw);
  }

  return {
    usd: usdDiscounted ? discount_price_usd : price_usd,
    krw: krwDiscounted ? discount_price_krw : price_krw,
    originalUsd: usdDiscounted ? price_usd : null,
    originalKrw: krwDiscounted ? price_krw : null,
    discountActive,
    discountEndsAt: discountActive && endsAt !== null ? new Date(endsAt) : null,
    discountPercent,
  };
}

/** True when the price can change on its own later (a discount starts or ends). */
export function hasScheduledPriceChange(
  pricing: CoursePricing,
  now: number = Date.now()
) {
  if (
    pricing.discount_price_usd === null &&
    pricing.discount_price_krw === null
  ) {
    return false;
  }
  const start = toTime(pricing.discount_starts_at);
  const end = toTime(pricing.discount_ends_at);
  return (start !== null && start > now) || (end !== null && end > now);
}

/** "$100" for whole dollars, "$99.50" otherwise. */
export function formatUsd(amount: number) {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "₩130,000" */
export function formatKrw(amount: number) {
  return `₩${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

/** The amount PayPal expects, e.g. "75.00". */
export function toPaypalAmount(usd: number) {
  return usd.toFixed(2);
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Time left until `end`, never negative. */
export function getCountdownParts(end: Date, now: number): CountdownParts {
  const totalSeconds = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}
