"use client";

import { useTranslations } from "next-intl";
import Stack from "@mui/material/Stack";

import type { CoursePricing } from "@/app/Types";
import {
  formatKrw,
  formatUsd,
  getCurrentPrice,
  hasScheduledPriceChange,
  toPaypalAmount,
  type CurrentPrice,
} from "@/app/helpers/coursePricing";
import { useNow } from "@/app/hooks/useNow";
import { DiscountCountdown } from "./DiscountCountdown";
import { PriceTag } from "./PriceTag";
import type { AccentTone } from "./tokens";

/**
 * The live price of a course. Ticks every second only while a discount is
 * scheduled to start or end, so the price switches by itself at that moment.
 */
export function useLiveCoursePrice(pricing: CoursePricing) {
  const now = useNow(hasScheduledPriceChange(pricing) ? 1000 : null);
  return { now, price: getCurrentPrice(pricing, now) };
}

/** What the PayPal Buy Now button should charge right now, or null if unpriced. */
export function paypalItemFor(
  course: CoursePricing & { name: string }
): { itemName: string; amount: string } | null {
  const { usd } = getCurrentPrice(course, Date.now());
  if (usd === null || usd <= 0) return null;
  return { itemName: course.name, amount: toPaypalAmount(usd) };
}

/** True when the course can be bought with the PayPal button. */
export function canBuyWithPaypal(price: CurrentPrice) {
  return price.usd !== null && price.usd > 0;
}

/**
 * Price block for a published course: USD as the main price, KRW beside it,
 * the regular price struck through and a countdown while a discount runs.
 */
export function PublicCoursePrice({
  price,
  now,
  tone,
}: {
  price: CurrentPrice;
  now: number;
  tone: AccentTone;
}) {
  const t = useTranslations("landing.courses.dynamic");

  const main =
    price.usd !== null
      ? formatUsd(price.usd)
      : price.krw !== null
        ? formatKrw(price.krw)
        : null;
  if (main === null) return null;

  const original =
    price.usd !== null
      ? price.originalUsd !== null
        ? formatUsd(price.originalUsd)
        : undefined
      : price.originalKrw !== null
        ? formatKrw(price.originalKrw)
        : undefined;

  // KRW shown next to the USD price for Korean students
  const krwNote =
    price.usd !== null && price.krw !== null ? formatKrw(price.krw) : undefined;

  const saleLabel =
    original && price.discountPercent !== null
      ? t("percentOff", { percent: price.discountPercent })
      : original
        ? t("sale")
        : undefined;

  return (
    <Stack spacing={1}>
      <PriceTag
        price={main}
        originalPrice={original}
        saleLabel={saleLabel}
        note={krwNote}
        tone={tone}
      />
      {price.discountEndsAt && (
        <DiscountCountdown endsAt={price.discountEndsAt} now={now} />
      )}
    </Stack>
  );
}
