import { describe, it, expect } from "vitest";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  type SessionUser,
} from "./auth";

describe("auth utilities", () => {
  const sampleUser: SessionUser = {
    id: "usr_123",
    name: "Daffa Admin",
    email: "admin@ruangrapat.demo",
    role: "ADMIN",
  };

  it("hashes and verifies matching passwords, rejecting wrong passwords", async () => {
    const hash = await hashPassword("demo1234");
    expect(hash).not.toBe("demo1234");
    expect(await verifyPassword("demo1234", hash)).toBe(true);
    expect(await verifyPassword("wrongpass", hash)).toBe(false);
  });

  it("signs and verifies a session JWT round-trip", async () => {
    const token = await signSessionToken(sampleUser);
    const decoded = await verifySessionToken(token);
    expect(decoded).toEqual(sampleUser);
  });

  it("returns null for tampered or invalid JWT tokens", async () => {
    const token = await signSessionToken(sampleUser);
    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken("not-a-jwt")).toBeNull();
  });
});
