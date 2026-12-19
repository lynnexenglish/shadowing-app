import { describe, it, expect } from "vitest";
import { AxiosError, type AxiosAdapter } from "axios";
import api, { VIDEO_UPLOAD_TIMEOUT_MS } from "./axiosFetch";

// An adapter that fails the request the way axios does, without any network
const failWith =
  (message: string, code: string): AxiosAdapter =>
  (config) =>
    Promise.reject(new AxiosError(message, code, config));

async function errorOf(adapter: AxiosAdapter) {
  try {
    await api.get("/anything", { adapter });
  } catch (error) {
    return error as Error;
  }
  throw new Error("request did not fail");
}

describe("api error messages", () => {
  it("reports a timeout as taking too long, not as no internet", async () => {
    const error = await errorOf(
      failWith("timeout of 30000ms exceeded", "ECONNABORTED")
    );
    expect(error.message).toMatch(/taking too long/);
    expect(error.message).not.toMatch(/internet/i);
  });

  it("reports a clarified timeout (ETIMEDOUT) the same way", async () => {
    const error = await errorOf(failWith("timeout exceeded", "ETIMEDOUT"));
    expect(error.message).toMatch(/taking too long/);
  });

  it("still reports a real network failure as no internet", async () => {
    const error = await errorOf(failWith("Network Error", "ERR_NETWORK"));
    expect(error.message).toMatch(/No internet connection/);
  });
});

describe("video upload timeout", () => {
  it("gives video uploads 10 minutes instead of the 30 s default", () => {
    expect(api.defaults.timeout).toBe(30000);
    expect(VIDEO_UPLOAD_TIMEOUT_MS).toBe(10 * 60 * 1000);
  });
});
