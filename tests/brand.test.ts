import { describe, it, expect } from "vitest";
import { APP_NAME, TAGLINE, getPageTitle } from "../lib/brand";

describe("Brand Configuration", () => {
  it("has the correct APP_NAME", () => {
    expect(APP_NAME).toBe("Lexo");
  });

  it("has the correct TAGLINE", () => {
    expect(TAGLINE).toBe("Write and speak English with confidence.");
  });

  it("getPageTitle formats titles correctly", () => {
    expect(getPageTitle("Home")).toBe("Home | Lexo");
    expect(getPageTitle("")).toBe("Lexo");
  });
});
