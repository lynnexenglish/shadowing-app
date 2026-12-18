import createError from "http-errors";
import {
  CourseContentType,
  CoursePackageType,
  CourseSettingsInput,
  CourseVisibility,
} from "../types.js";

const CONTENT_TYPES: CourseContentType[] = ["one_on_one", "self_paced"];
const PACKAGE_TYPES: CoursePackageType[] = ["course", "module"];
const VISIBILITIES: CourseVisibility[] = ["published", "private"];

const MAX_USD = 100_000;
const MAX_KRW = 1_000_000_000;

function badRequest(message: string): never {
  throw createError(400, message);
}

function parseEnum<T extends string>(
  value: unknown,
  allowed: T[],
  field: string
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    badRequest(`${field} must be one of: ${allowed.join(", ")}`);
  }
  return value as T;
}

/** Empty string or null clears a price; otherwise it must be a number in range. */
function parsePrice(
  value: unknown,
  field: string,
  currency: "usd" | "krw"
): number | null {
  if (value === null || value === "") return null;
  const num = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof num !== "number" || !Number.isFinite(num) || num < 0) {
    badRequest(`${field} must be a number of 0 or more`);
  }
  if (currency === "krw") {
    if (!Number.isInteger(num)) badRequest(`${field} must be a whole number`);
    if (num > MAX_KRW) badRequest(`${field} is too large`);
    return num;
  }
  if (num > MAX_USD) badRequest(`${field} is too large`);
  return Math.round(num * 100) / 100;
}

function parseDate(value: unknown, field: string): Date | null {
  if (value === null || value === "") return null;
  if (typeof value !== "string") badRequest(`${field} must be a date`);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) badRequest(`${field} must be a valid date`);
  return date;
}

function parseCoverUrl(value: unknown): string | null {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 2000) {
    badRequest("cover_image_url must be a link");
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    badRequest("cover_image_url must be a link");
  }
  if (url.protocol !== "https:") badRequest("cover_image_url must use https");
  return value;
}

/**
 * Read the course settings out of a request body.
 * Fields that are not sent stay undefined, so an update only changes what was sent.
 */
export function parseCourseSettings(
  body: Record<string, unknown>,
  options: { requireName: boolean }
): CourseSettingsInput {
  const settings: CourseSettingsInput = {};

  if (body.name !== undefined || options.requireName) {
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      badRequest("Course name is required");
    }
    if (body.name.trim().length > 255) badRequest("Course name is too long");
    settings.name = body.name.trim();
  }

  if (body.description !== undefined) {
    if (body.description !== null && typeof body.description !== "string") {
      badRequest("description must be text");
    }
    const text = (body.description as string | null)?.trim() ?? "";
    if (text.length > 5000) badRequest("description is too long");
    settings.description = text.length > 0 ? text : null;
  }

  if (body.content_type !== undefined) {
    settings.content_type = parseEnum(
      body.content_type,
      CONTENT_TYPES,
      "content_type"
    );
  }
  if (body.package_type !== undefined) {
    settings.package_type = parseEnum(
      body.package_type,
      PACKAGE_TYPES,
      "package_type"
    );
  }
  if (body.visibility !== undefined) {
    settings.visibility = parseEnum(body.visibility, VISIBILITIES, "visibility");
  }
  if (body.cover_image_url !== undefined) {
    settings.cover_image_url = parseCoverUrl(body.cover_image_url);
  }
  if (body.price_usd !== undefined) {
    settings.price_usd = parsePrice(body.price_usd, "price_usd", "usd");
  }
  if (body.price_krw !== undefined) {
    settings.price_krw = parsePrice(body.price_krw, "price_krw", "krw");
  }
  if (body.discount_price_usd !== undefined) {
    settings.discount_price_usd = parsePrice(
      body.discount_price_usd,
      "discount_price_usd",
      "usd"
    );
  }
  if (body.discount_price_krw !== undefined) {
    settings.discount_price_krw = parsePrice(
      body.discount_price_krw,
      "discount_price_krw",
      "krw"
    );
  }
  if (body.discount_starts_at !== undefined) {
    settings.discount_starts_at = parseDate(
      body.discount_starts_at,
      "discount_starts_at"
    );
  }
  if (body.discount_ends_at !== undefined) {
    settings.discount_ends_at = parseDate(
      body.discount_ends_at,
      "discount_ends_at"
    );
  }

  return settings;
}

type PriceState = {
  price_usd: number | null;
  price_krw: number | null;
  discount_price_usd: number | null;
  discount_price_krw: number | null;
  discount_starts_at: Date | null;
  discount_ends_at: Date | null;
};

/** Rules that depend on more than one field, checked on the saved result. */
export function validatePriceState(state: PriceState) {
  if (state.discount_price_usd !== null) {
    if (state.price_usd === null) {
      badRequest("Set a USD price before adding a USD discount price");
    }
    if (state.discount_price_usd >= state.price_usd) {
      badRequest("The USD discount price must be lower than the USD price");
    }
  }
  if (state.discount_price_krw !== null) {
    if (state.price_krw === null) {
      badRequest("Set a KRW price before adding a KRW discount price");
    }
    if (state.discount_price_krw >= state.price_krw) {
      badRequest("The KRW discount price must be lower than the KRW price");
    }
  }
  if (
    state.discount_starts_at &&
    state.discount_ends_at &&
    state.discount_ends_at.getTime() <= state.discount_starts_at.getTime()
  ) {
    badRequest("The discount must end after it starts");
  }
}
