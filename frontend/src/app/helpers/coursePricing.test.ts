import { describe, it, expect } from "vitest";
import {
  formatKrw,
  formatUsd,
  getCountdownParts,
  getCurrentPrice,
  hasScheduledPriceChange,
  toPaypalAmount,
} from "./coursePricing";
import type { CoursePricing } from "../Types";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "./dateTimeLocal";

const NOW = Date.parse("2027-03-10T12:00:00.000Z");

const base: CoursePricing = {
  price_usd: 100,
  price_krw: 130000,
  discount_price_usd: null,
  discount_price_krw: null,
  discount_starts_at: null,
  discount_ends_at: null,
};

describe("getCurrentPrice", () => {
  it("uses the regular price when there is no discount", () => {
    const price = getCurrentPrice(base, NOW);
    expect(price.usd).toBe(100);
    expect(price.krw).toBe(130000);
    expect(price.discountActive).toBe(false);
    expect(price.originalUsd).toBeNull();
  });

  it("uses the discount price inside the discount window", () => {
    const price = getCurrentPrice(
      {
        ...base,
        discount_price_usd: 75,
        discount_price_krw: 97500,
        discount_starts_at: "2027-03-01T00:00:00.000Z",
        discount_ends_at: "2027-03-20T00:00:00.000Z",
      },
      NOW
    );
    expect(price.usd).toBe(75);
    expect(price.krw).toBe(97500);
    expect(price.originalUsd).toBe(100);
    expect(price.originalKrw).toBe(130000);
    expect(price.discountActive).toBe(true);
    expect(price.discountPercent).toBe(25);
    expect(price.discountEndsAt?.toISOString()).toBe(
      "2027-03-20T00:00:00.000Z"
    );
  });

  it("switches the discount off once it has ended", () => {
    const pricing = {
      ...base,
      discount_price_usd: 75,
      discount_ends_at: "2027-03-10T12:00:00.000Z",
    };
    expect(getCurrentPrice(pricing, NOW - 1).usd).toBe(75);
    const after = getCurrentPrice(pricing, NOW);
    expect(after.usd).toBe(100);
    expect(after.discountActive).toBe(false);
    expect(after.discountEndsAt).toBeNull();
  });

  it("waits for a discount that has not started yet", () => {
    const price = getCurrentPrice(
      {
        ...base,
        discount_price_usd: 75,
        discount_starts_at: "2027-03-11T00:00:00.000Z",
      },
      NOW
    );
    expect(price.usd).toBe(100);
    expect(price.discountActive).toBe(false);
  });

  it("treats a discount with no dates as always on", () => {
    const price = getCurrentPrice({ ...base, discount_price_usd: 80 }, NOW);
    expect(price.usd).toBe(80);
    expect(price.discountEndsAt).toBeNull();
  });

  it("only discounts the currency that has a discount price", () => {
    const price = getCurrentPrice({ ...base, discount_price_krw: 100000 }, NOW);
    expect(price.usd).toBe(100);
    expect(price.originalUsd).toBeNull();
    expect(price.krw).toBe(100000);
    expect(price.discountPercent).toBe(23);
  });

  it("rounds the percent off down, so a paid course never shows 100% off", () => {
    const price = getCurrentPrice(
      { ...base, price_usd: 200, discount_price_usd: 1 },
      NOW
    );
    expect(price.usd).toBe(1);
    expect(price.discountPercent).toBe(99);
  });

  it("shows 100% off only when the discount price is 0", () => {
    const price = getCurrentPrice({ ...base, discount_price_usd: 0 }, NOW);
    expect(price.usd).toBe(0);
    expect(price.discountPercent).toBe(100);
  });

  it("keeps whole percents exact despite float noise", () => {
    const price = getCurrentPrice(
      { ...base, price_usd: 19.99, discount_price_usd: 13.99 },
      NOW
    );
    // 6 / 19.99 = 30.01%
    expect(price.discountPercent).toBe(30);
  });

  it("gives no percent for a discount under 1%", () => {
    const price = getCurrentPrice({ ...base, discount_price_usd: 99.5 }, NOW);
    expect(price.discountActive).toBe(true);
    expect(price.discountPercent).toBeNull();
  });

  it("ignores a discount price that is not lower than the price", () => {
    const price = getCurrentPrice({ ...base, discount_price_usd: 120 }, NOW);
    expect(price.usd).toBe(100);
    expect(price.discountActive).toBe(false);
  });

  it("handles a course without prices", () => {
    const price = getCurrentPrice(
      { ...base, price_usd: null, price_krw: null },
      NOW
    );
    expect(price.usd).toBeNull();
    expect(price.krw).toBeNull();
    expect(price.discountActive).toBe(false);
  });
});

describe("hasScheduledPriceChange", () => {
  it("is true while a discount will start or end later", () => {
    expect(
      hasScheduledPriceChange(
        {
          ...base,
          discount_price_usd: 75,
          discount_ends_at: "2027-03-20T00:00:00.000Z",
        },
        NOW
      )
    ).toBe(true);
  });

  it("is false without a discount or once it is over", () => {
    expect(hasScheduledPriceChange(base, NOW)).toBe(false);
    expect(
      hasScheduledPriceChange(
        {
          ...base,
          discount_price_usd: 75,
          discount_ends_at: "2027-03-01T00:00:00.000Z",
        },
        NOW
      )
    ).toBe(false);
  });
});

describe("formatting", () => {
  it("formats USD without cents for whole amounts", () => {
    expect(formatUsd(100)).toBe("$100");
    expect(formatUsd(99.5)).toBe("$99.50");
    expect(formatUsd(1250)).toBe("$1,250");
  });

  it("formats KRW with a won sign and separators", () => {
    expect(formatKrw(130000)).toBe("₩130,000");
  });

  it("formats the PayPal amount with two decimals", () => {
    expect(toPaypalAmount(75)).toBe("75.00");
    expect(toPaypalAmount(99.5)).toBe("99.50");
  });
});

describe("getCountdownParts", () => {
  it("splits the time left into days, hours, minutes and seconds", () => {
    const end = new Date(NOW + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000);
    expect(getCountdownParts(end, NOW)).toEqual({
      days: 2,
      hours: 3,
      minutes: 4,
      seconds: 5,
    });
  });

  it("never goes below zero", () => {
    expect(getCountdownParts(new Date(NOW - 5000), NOW)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
});

describe("datetime-local conversion", () => {
  it("round-trips a time through the input value", () => {
    const iso = "2027-03-20T15:30:00.000Z";
    expect(fromDateTimeLocalValue(toDateTimeLocalValue(iso))).toBe(iso);
  });

  it("treats empty values as no date", () => {
    expect(toDateTimeLocalValue(null)).toBe("");
    expect(fromDateTimeLocalValue("")).toBeNull();
  });
});
