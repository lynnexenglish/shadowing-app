import { describe, it, expect } from "vitest";
import {
  parseCourseSettings,
  validatePriceState,
} from "./courseValidation.js";

const noDiscount = {
  price_usd: null,
  price_krw: null,
  discount_price_usd: null,
  discount_price_krw: null,
  discount_starts_at: null,
  discount_ends_at: null,
};

describe("parseCourseSettings", () => {
  it("requires a name when creating", () => {
    expect(() => parseCourseSettings({}, { requireName: true })).toThrow(
      "Course name is required"
    );
    expect(() =>
      parseCourseSettings({ name: "   " }, { requireName: true })
    ).toThrow("Course name is required");
  });

  it("leaves fields that were not sent undefined", () => {
    const settings = parseCourseSettings(
      { visibility: "published" },
      { requireName: false }
    );
    expect(settings).toEqual({ visibility: "published" });
  });

  it("trims text and clears an empty description", () => {
    const settings = parseCourseSettings(
      { name: "  Phrasal Verbs ", description: "   " },
      { requireName: true }
    );
    expect(settings.name).toBe("Phrasal Verbs");
    expect(settings.description).toBeNull();
  });

  it("rejects unknown content types, packages and visibility", () => {
    expect(() =>
      parseCourseSettings({ content_type: "group" }, { requireName: false })
    ).toThrow("content_type");
    expect(() =>
      parseCourseSettings({ package_type: "bundle" }, { requireName: false })
    ).toThrow("package_type");
    expect(() =>
      parseCourseSettings({ visibility: "public" }, { requireName: false })
    ).toThrow("visibility");
  });

  it("parses prices from numbers or text and clears empty prices", () => {
    const settings = parseCourseSettings(
      { price_usd: "99.999", price_krw: 130000, discount_price_usd: "" },
      { requireName: false }
    );
    expect(settings.price_usd).toBe(100);
    expect(settings.price_krw).toBe(130000);
    expect(settings.discount_price_usd).toBeNull();
  });

  it("rejects negative, non-numeric and fractional KRW prices", () => {
    expect(() =>
      parseCourseSettings({ price_usd: -1 }, { requireName: false })
    ).toThrow("price_usd");
    expect(() =>
      parseCourseSettings({ price_usd: "abc" }, { requireName: false })
    ).toThrow("price_usd");
    expect(() =>
      parseCourseSettings({ price_krw: 1000.5 }, { requireName: false })
    ).toThrow("whole number");
  });

  it("parses discount dates and rejects bad ones", () => {
    const settings = parseCourseSettings(
      { discount_ends_at: "2027-01-01T00:00:00.000Z", discount_starts_at: null },
      { requireName: false }
    );
    expect(settings.discount_ends_at).toEqual(
      new Date("2027-01-01T00:00:00.000Z")
    );
    expect(settings.discount_starts_at).toBeNull();
    expect(() =>
      parseCourseSettings(
        { discount_ends_at: "not a date" },
        { requireName: false }
      )
    ).toThrow("valid date");
  });

  it("only accepts https cover image links", () => {
    expect(
      parseCourseSettings(
        { cover_image_url: "https://example.blob.core.windows.net/images/a.jpg" },
        { requireName: false }
      ).cover_image_url
    ).toBe("https://example.blob.core.windows.net/images/a.jpg");
    expect(() =>
      parseCourseSettings(
        { cover_image_url: "javascript:alert(1)" },
        { requireName: false }
      )
    ).toThrow("https");
    expect(
      parseCourseSettings({ cover_image_url: "" }, { requireName: false })
        .cover_image_url
    ).toBeNull();
  });
});

describe("validatePriceState", () => {
  it("accepts a course without prices", () => {
    expect(() => validatePriceState(noDiscount)).not.toThrow();
  });

  it("needs a regular price before a discount price", () => {
    expect(() =>
      validatePriceState({ ...noDiscount, discount_price_usd: 50 })
    ).toThrow("Set a USD price");
    expect(() =>
      validatePriceState({ ...noDiscount, discount_price_krw: 50000 })
    ).toThrow("Set a KRW price");
  });

  it("needs the discount price to be lower than the price", () => {
    expect(() =>
      validatePriceState({
        ...noDiscount,
        price_usd: 100,
        discount_price_usd: 100,
      })
    ).toThrow("lower than the USD price");
    expect(() =>
      validatePriceState({
        ...noDiscount,
        price_usd: 100,
        discount_price_usd: 75,
      })
    ).not.toThrow();
  });

  it("needs the discount to end after it starts", () => {
    expect(() =>
      validatePriceState({
        ...noDiscount,
        discount_starts_at: new Date("2027-01-02"),
        discount_ends_at: new Date("2027-01-01"),
      })
    ).toThrow("end after it starts");
  });
});
