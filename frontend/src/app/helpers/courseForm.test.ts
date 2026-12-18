import { describe, it, expect } from "vitest";
import {
  buildCoursePayload,
  checkCoverImage,
  courseToForm,
  emptyCourseForm,
  hasDiscount,
  type CourseFormFields,
} from "./courseForm";
import type { List } from "../Types";

const form = (overrides: Partial<CourseFormFields>): CourseFormFields => ({
  ...emptyCourseForm(),
  name: "Phrasal Verbs",
  ...overrides,
});

describe("buildCoursePayload", () => {
  it("needs a course name", () => {
    expect(buildCoursePayload(form({ name: "  " }), false)).toEqual({
      ok: false,
      error: "nameRequired",
    });
  });

  it("builds a private 1-on-1 course without prices by default", () => {
    const result = buildCoursePayload(form({}), false);
    expect(result).toEqual({
      ok: true,
      payload: {
        name: "Phrasal Verbs",
        description: "",
        package_type: "course",
        content_type: "one_on_one",
        visibility: "private",
        cover_image_url: null,
        price_usd: null,
        price_krw: null,
        discount_price_usd: null,
        discount_price_krw: null,
        discount_starts_at: null,
        discount_ends_at: null,
      },
    });
  });

  it("reads prices and rejects bad ones", () => {
    const ok = buildCoursePayload(
      form({ price_usd: "100", price_krw: "130000" }),
      false
    );
    expect(ok.ok && ok.payload.price_usd).toBe(100);
    expect(ok.ok && ok.payload.price_krw).toBe(130000);

    expect(buildCoursePayload(form({ price_usd: "-5" }), false)).toEqual({
      ok: false,
      error: "invalidPrice",
    });
    expect(buildCoursePayload(form({ price_krw: "1000.5" }), false)).toEqual({
      ok: false,
      error: "krwWholeNumber",
    });
  });

  it("clears every discount field when the discount is off", () => {
    const result = buildCoursePayload(
      form({
        price_usd: "100",
        discount_price_usd: "75",
        discount_ends_at: "2027-01-31T21:00",
      }),
      false
    );
    expect(result.ok && result.payload.discount_price_usd).toBeNull();
    expect(result.ok && result.payload.discount_ends_at).toBeNull();
  });

  it("checks the discount against the regular price", () => {
    expect(buildCoursePayload(form({ price_usd: "100" }), true)).toEqual({
      ok: false,
      error: "discountNeedsAmount",
    });
    expect(
      buildCoursePayload(form({ discount_price_usd: "50" }), true)
    ).toEqual({ ok: false, error: "discountNeedsPrice" });
    expect(
      buildCoursePayload(
        form({ price_usd: "100", discount_price_usd: "100" }),
        true
      )
    ).toEqual({ ok: false, error: "discountNotLower" });
  });

  it("needs the discount to end after it starts", () => {
    expect(
      buildCoursePayload(
        form({
          price_usd: "100",
          discount_price_usd: "75",
          discount_starts_at: "2027-02-01T10:00",
          discount_ends_at: "2027-02-01T09:00",
        }),
        true
      )
    ).toEqual({ ok: false, error: "discountEndBeforeStart" });
  });

  it("sends discount times as ISO dates", () => {
    const result = buildCoursePayload(
      form({
        price_usd: "100",
        discount_price_usd: "75",
        discount_ends_at: "2027-02-01T09:00",
      }),
      true
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.discount_price_usd).toBe(75);
      expect(result.payload.discount_ends_at).toBe(
        new Date("2027-02-01T09:00").toISOString()
      );
      expect(result.payload.discount_starts_at).toBeNull();
    }
  });
});

describe("courseToForm", () => {
  it("fills the form from a saved course", () => {
    const list = {
      id: "1",
      name: "Shadowing",
      description: null,
      content_type: "self_paced",
      package_type: "module",
      visibility: "published",
      cover_image_url: "https://x.blob.core.windows.net/images/c.jpg",
      price_usd: 300,
      price_krw: 400000,
      discount_price_usd: 250,
      discount_price_krw: null,
      discount_starts_at: null,
      discount_ends_at: null,
      lesson_count: 1,
      created_at: "",
      updated_at: "",
    } satisfies List;
    const fields = courseToForm(list);
    expect(fields.price_usd).toBe("300");
    expect(fields.discount_price_krw).toBe("");
    expect(fields.visibility).toBe("published");
    expect(hasDiscount(fields)).toBe(true);
  });
});

describe("checkCoverImage", () => {
  it("accepts JPG, PNG and WebP under 5 MB", () => {
    const ok = new File(["x"], "cover.png", { type: "image/png" });
    expect(checkCoverImage(ok)).toBeNull();
  });

  it("rejects other file types and large files", () => {
    const gif = new File(["x"], "cover.gif", { type: "image/gif" });
    expect(checkCoverImage(gif)).toBe("coverType");
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.jpg", {
      type: "image/jpeg",
    });
    expect(checkCoverImage(big)).toBe("coverSize");
  });
});
