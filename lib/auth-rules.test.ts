import { describe, expect, it } from "vitest";
import {
  DEFAULT_AFTER_LOGIN,
  greeting,
  initials,
  normalizeCode,
  normalizeEmail,
  normalizeIndianMobile,
  parseIdentifier,
  passwordProblem,
  safeNextPath,
} from "./auth-rules";

describe("normalizeEmail", () => {
  it("trims and lower-cases", () => expect(normalizeEmail("  Aarav@Example.COM ")).toBe("aarav@example.com"));
  it("rejects non-emails", () => {
    for (const bad of ["", "aarav", "aarav@", "@example.com", "a b@example.com", "aarav@example.c"]) expect(normalizeEmail(bad)).toBeNull();
  });
});

describe("normalizeIndianMobile", () => {
  it("accepts common ways of writing a number", () => {
    for (const ok of ["9876543210", "98765 43210", "+91 98765 43210", "+919876543210", "919876543210", "09876543210", "98765-43210"]) {
      expect(normalizeIndianMobile(ok)).toBe("+919876543210");
    }
  });
  it("rejects landlines, short numbers and other countries", () => {
    for (const bad of ["", "5876543210", "987654321", "98765432101", "+1 415 555 0100", "abcdefghij"]) expect(normalizeIndianMobile(bad)).toBeNull();
  });
});

describe("parseIdentifier", () => {
  it("treats anything with @ as an email", () => {
    expect(parseIdentifier("Aarav@example.com")).toEqual({ kind: "email", email: "aarav@example.com" });
    expect(parseIdentifier("aarav@")).toBeNull();
  });
  it("treats the rest as a mobile number", () => {
    expect(parseIdentifier("98765 43210")).toEqual({ kind: "phone", phone: "+919876543210" });
    expect(parseIdentifier("aarav")).toBeNull();
  });
});

describe("passwordProblem (design 08a: at least 8 characters, with a number or symbol)", () => {
  it("accepts passwords that meet the rule", () => {
    for (const ok of ["runindia1", "sunrise-to-starlight", "Abcdefg!", "12345678a"]) expect(passwordProblem(ok)).toBeNull();
  });
  it("explains what is wrong otherwise", () => {
    for (const bad of ["", "short1", "onlyletters", "ABCDEFGHIJ"]) expect(passwordProblem(bad)).toEqual(expect.any(String));
  });
  it("names the problem to fix", () => {
    expect(passwordProblem("short1")).toMatch(/8 characters/);
    expect(passwordProblem("only letters")).toMatch(/number or symbol/);
    expect(passwordProblem("नमस्तेभारतदौड़")).toMatch(/number or symbol/);
  });
  it("stops at the 72 bytes bcrypt can use", () => {
    expect(passwordProblem("a1".repeat(36))).toBeNull();
    expect(passwordProblem("a1".repeat(36) + "a")).toMatch(/too long/);
  });
});

describe("normalizeCode", () => {
  it("accepts 6 digits, with spaces", () => {
    expect(normalizeCode("123456")).toBe("123456");
    expect(normalizeCode(" 123 456 ")).toBe("123456");
  });
  it("rejects anything else", () => {
    for (const bad of ["12345", "1234567", "12345a", ""]) expect(normalizeCode(bad)).toBeNull();
  });
});

describe("safeNextPath", () => {
  it("keeps paths on this site", () => {
    expect(safeNextPath("/dashboard/runs")).toBe("/dashboard/runs");
    expect(safeNextPath("/events/west?x=1#register")).toBe("/events/west?x=1#register");
  });
  it("refuses other sites and odd values", () => {
    for (const bad of [null, undefined, "", "dashboard", "https://evil.example", "//evil.example", "/\\evil.example", "/a\nb"]) {
      expect(safeNextPath(bad)).toBe(DEFAULT_AFTER_LOGIN);
    }
  });
});

describe("initials and greeting", () => {
  it("uses the first and last name", () => {
    expect(initials("Aarav Sharma")).toBe("AS");
    expect(initials("  priya  ")).toBe("P");
    expect(initials("Mohan Lal Verma")).toBe("MV");
  });
  it("greets by the time in India", () => {
    expect(greeting(new Date("2027-01-21T02:00:00Z"))).toBe("Good morning"); // 7:30 IST
    expect(greeting(new Date("2027-01-21T08:00:00Z"))).toBe("Good afternoon"); // 13:30 IST
    expect(greeting(new Date("2027-01-21T14:00:00Z"))).toBe("Good evening"); // 19:30 IST
  });
});
