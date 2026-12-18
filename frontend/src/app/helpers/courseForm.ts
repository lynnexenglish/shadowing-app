import type {
  CourseContentType,
  CoursePackageType,
  CourseSettingsPayload,
  CourseVisibility,
  List,
} from "../Types";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "./dateTimeLocal";

/** Every course form field as text, the way the inputs hold it. */
export type CourseFormFields = {
  name: string;
  description: string;
  package_type: CoursePackageType;
  content_type: CourseContentType;
  visibility: CourseVisibility;
  cover_image_url: string;
  price_usd: string;
  price_krw: string;
  discount_price_usd: string;
  discount_price_krw: string;
  discount_starts_at: string;
  discount_ends_at: string;
};

export type CourseFormError =
  | "nameRequired"
  | "invalidPrice"
  | "krwWholeNumber"
  | "discountNeedsAmount"
  | "discountNeedsPrice"
  | "discountNotLower"
  | "discountEndBeforeStart";

export function emptyCourseForm(): CourseFormFields {
  return {
    name: "",
    description: "",
    package_type: "course",
    content_type: "one_on_one",
    visibility: "private",
    cover_image_url: "",
    price_usd: "",
    price_krw: "",
    discount_price_usd: "",
    discount_price_krw: "",
    discount_starts_at: "",
    discount_ends_at: "",
  };
}

const numberText = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

export function courseToForm(list: List): CourseFormFields {
  return {
    name: list.name,
    description: list.description ?? "",
    package_type: list.package_type ?? "course",
    content_type: list.content_type ?? "one_on_one",
    visibility: list.visibility ?? "private",
    cover_image_url: list.cover_image_url ?? "",
    price_usd: numberText(list.price_usd),
    price_krw: numberText(list.price_krw),
    discount_price_usd: numberText(list.discount_price_usd),
    discount_price_krw: numberText(list.discount_price_krw),
    discount_starts_at: toDateTimeLocalValue(list.discount_starts_at),
    discount_ends_at: toDateTimeLocalValue(list.discount_ends_at),
  };
}

/** True when the course already has a discount set up. */
export function hasDiscount(fields: CourseFormFields) {
  return (
    fields.discount_price_usd.trim() !== "" ||
    fields.discount_price_krw.trim() !== ""
  );
}

type ParsedPrice = { ok: true; value: number | null } | { ok: false };

function parsePrice(text: string): ParsedPrice {
  const trimmed = text.trim();
  if (trimmed === "") return { ok: true, value: null };
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) return { ok: false };
  return { ok: true, value };
}

export type BuildCoursePayloadResult =
  | { ok: true; payload: CourseSettingsPayload }
  | { ok: false; error: CourseFormError };

/**
 * Check the form and turn it into what the server expects.
 * With the discount switched off, every discount field is cleared.
 */
export function buildCoursePayload(
  fields: CourseFormFields,
  discountEnabled: boolean
): BuildCoursePayloadResult {
  const name = fields.name.trim();
  if (!name) return { ok: false, error: "nameRequired" };

  const usd = parsePrice(fields.price_usd);
  const krw = parsePrice(fields.price_krw);
  if (!usd.ok || !krw.ok) return { ok: false, error: "invalidPrice" };
  if (krw.value !== null && !Number.isInteger(krw.value)) {
    return { ok: false, error: "krwWholeNumber" };
  }

  let discountUsd: number | null = null;
  let discountKrw: number | null = null;
  let startsAt: string | null = null;
  let endsAt: string | null = null;

  if (discountEnabled) {
    const dUsd = parsePrice(fields.discount_price_usd);
    const dKrw = parsePrice(fields.discount_price_krw);
    if (!dUsd.ok || !dKrw.ok) return { ok: false, error: "invalidPrice" };
    if (dKrw.value !== null && !Number.isInteger(dKrw.value)) {
      return { ok: false, error: "krwWholeNumber" };
    }
    if (dUsd.value === null && dKrw.value === null) {
      return { ok: false, error: "discountNeedsAmount" };
    }
    if (
      (dUsd.value !== null && usd.value === null) ||
      (dKrw.value !== null && krw.value === null)
    ) {
      return { ok: false, error: "discountNeedsPrice" };
    }
    if (
      (dUsd.value !== null && usd.value !== null && dUsd.value >= usd.value) ||
      (dKrw.value !== null && krw.value !== null && dKrw.value >= krw.value)
    ) {
      return { ok: false, error: "discountNotLower" };
    }

    startsAt = fromDateTimeLocalValue(fields.discount_starts_at);
    endsAt = fromDateTimeLocalValue(fields.discount_ends_at);
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
      return { ok: false, error: "discountEndBeforeStart" };
    }
    discountUsd = dUsd.value;
    discountKrw = dKrw.value;
  }

  return {
    ok: true,
    payload: {
      name,
      description: fields.description.trim(),
      package_type: fields.package_type,
      content_type: fields.content_type,
      visibility: fields.visibility,
      cover_image_url: fields.cover_image_url.trim() || null,
      price_usd: usd.value,
      price_krw: krw.value,
      discount_price_usd: discountUsd,
      discount_price_krw: discountKrw,
      discount_starts_at: startsAt,
      discount_ends_at: endsAt,
    },
  };
}

export const COVER_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const COVER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export type CoverImageError = "coverType" | "coverSize";

export function checkCoverImage(file: File): CoverImageError | null {
  if (!COVER_IMAGE_TYPES.includes(file.type)) return "coverType";
  if (file.size > COVER_IMAGE_MAX_BYTES) return "coverSize";
  return null;
}
