import { describe, expect, it } from "vitest";
import { parseExtraOrigins } from "./corsOrigins.js";

describe("parseExtraOrigins", () => {
  it("returns nothing when the setting is missing or empty", () => {
    expect(parseExtraOrigins(undefined)).toEqual({ origins: [], invalid: [] });
    expect(parseExtraOrigins("")).toEqual({ origins: [], invalid: [] });
    expect(parseExtraOrigins(" , ,")).toEqual({ origins: [], invalid: [] });
  });

  it("reads a comma-separated list and trims spaces", () => {
    expect(
      parseExtraOrigins(
        " https://staging.example.com , https://shadowing-app-git-milestone-1.vercel.app",
      ).origins,
    ).toEqual([
      "https://staging.example.com",
      "https://shadowing-app-git-milestone-1.vercel.app",
    ]);
  });

  it("removes a trailing slash so the browser origin matches", () => {
    expect(parseExtraOrigins("https://staging.example.com/").origins).toEqual([
      "https://staging.example.com",
    ]);
  });

  it("keeps ports and lowercases the host", () => {
    expect(
      parseExtraOrigins("http://localhost:4000,https://Staging.Example.com")
        .origins,
    ).toEqual(["http://localhost:4000", "https://staging.example.com"]);
  });

  it("drops duplicates", () => {
    expect(
      parseExtraOrigins("https://a.example.com,https://a.example.com/")
        .origins,
    ).toEqual(["https://a.example.com"]);
  });

  it("reports entries that are not a website origin", () => {
    const result = parseExtraOrigins(
      "staging.example.com,https://a.example.com/path,ftp://a.example.com,*,https://ok.example.com",
    );
    expect(result.origins).toEqual(["https://ok.example.com"]);
    expect(result.invalid).toEqual([
      "staging.example.com",
      "https://a.example.com/path",
      "ftp://a.example.com",
      "*",
    ]);
  });
});
