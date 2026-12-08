import { describe, expect, it } from "vitest";

import {
  authCallbackNextPath,
  isValidEmail,
  isValidNewPassword,
  normalizeEmail,
  safeNextPath,
} from "./validation";

describe("authentication input validation", () => {
  it("normalizes and validates email addresses", () => {
    expect(normalizeEmail("  Person@Example.com ")).toBe("person@example.com");
    expect(isValidEmail("person@example.com")).toBe(true);
    expect(isValidEmail("person@invalid")).toBe(false);
  });

  it("enforces the configured password requirements", () => {
    expect(isValidNewPassword("SecurePassword42")).toBe(true);
    expect(isValidNewPassword("short1A")).toBe(false);
    expect(isValidNewPassword("alllowercase123")).toBe(false);
  });

  it("rejects external and non-workspace return URLs", () => {
    expect(safeNextPath("https://attacker.example")).toBe("/app");
    expect(safeNextPath("//attacker.example/app")).toBe("/app");
    expect(safeNextPath("/login")).toBe("/app");
    expect(safeNextPath("/app/projects?tab=active")).toBe("/app/projects?tab=active");
  });

  it("only allows the recovery callback to target the reset route", () => {
    expect(authCallbackNextPath("/reset-password")).toBe("/reset-password");
    expect(authCallbackNextPath("https://attacker.example")).toBe("/app");
  });
});
