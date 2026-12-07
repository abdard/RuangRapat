import { describe, it, expect } from "vitest";
import {
  hasTimeOverlap,
  validateBookingWindow,
  canCancelBooking,
} from "./booking-rules";
import type { SessionUser } from "./auth";

// Helper to construct Jakarta (UTC+7) Date unambiguously
function wib(dateStr: string, timeStr: string): Date {
  return new Date(`${dateStr}T${timeStr}:00+07:00`);
}

describe("booking rules", () => {
  describe("hasTimeOverlap", () => {
    it("allows adjacent boundary slots (10:00-11:00 and 11:00-12:00)", () => {
      expect(
        hasTimeOverlap(
          wib("2026-12-10", "10:00"),
          wib("2026-12-10", "11:00"),
          wib("2026-12-10", "11:00"),
          wib("2026-12-10", "12:00")
        )
      ).toBe(false);
    });

    it("detects partial and contained overlaps", () => {
      expect(
        hasTimeOverlap(
          wib("2026-12-10", "10:00"),
          wib("2026-12-10", "11:00"),
          wib("2026-12-10", "10:30"),
          wib("2026-12-10", "11:30")
        )
      ).toBe(true);

      expect(
        hasTimeOverlap(
          wib("2026-12-10", "09:00"),
          wib("2026-12-10", "12:00"),
          wib("2026-12-10", "10:00"),
          wib("2026-12-10", "11:00")
        )
      ).toBe(true);
    });
  });

  describe("validateBookingWindow", () => {
    const fixedNow = wib("2026-12-10", "08:30");

    it("accepts a valid future slot within 08:00-18:00 WIB (30m to 4h)", () => {
      const res = validateBookingWindow(
        wib("2026-12-10", "09:00"),
        wib("2026-12-10", "10:30"),
        fixedNow
      );
      expect(res).toEqual({ ok: true });
    });

    it("rejects out-of-hours slots (before 08:00 or after 18:00 WIB)", () => {
      const early = validateBookingWindow(
        wib("2026-12-11", "07:30"),
        wib("2026-12-11", "08:30"),
        fixedNow
      );
      expect(early.ok).toBe(false);

      const late = validateBookingWindow(
        wib("2026-12-11", "17:30"),
        wib("2026-12-11", "18:30"),
        fixedNow
      );
      expect(late.ok).toBe(false);
    });

    it("rejects past bookings, reversed ranges, and invalid durations", () => {
      expect(
        validateBookingWindow(
          wib("2026-12-10", "08:00"),
          wib("2026-12-10", "09:00"),
          fixedNow
        ).ok
      ).toBe(false);

      expect(
        validateBookingWindow(
          wib("2026-12-11", "11:00"),
          wib("2026-12-11", "10:00"),
          fixedNow
        ).ok
      ).toBe(false);

      // Too short (15 min)
      expect(
        validateBookingWindow(
          wib("2026-12-11", "10:00"),
          wib("2026-12-11", "10:15"),
          fixedNow
        ).ok
      ).toBe(false);

      // Too long (4.5 hours)
      expect(
        validateBookingWindow(
          wib("2026-12-11", "09:00"),
          wib("2026-12-11", "13:30"),
          fixedNow
        ).ok
      ).toBe(false);
    });
  });

  describe("canCancelBooking", () => {
    const employeeA: SessionUser = {
      id: "u1",
      name: "Budi",
      email: "budi@ruangrapat.demo",
      role: "EMPLOYEE",
    };
    const employeeB: SessionUser = {
      id: "u2",
      name: "Sari",
      email: "sari@ruangrapat.demo",
      role: "EMPLOYEE",
    };
    const admin: SessionUser = {
      id: "u0",
      name: "Admin",
      email: "admin@ruangrapat.demo",
      role: "ADMIN",
    };

    it("allows owner or admin to cancel, and forbids other employees", () => {
      expect(canCancelBooking(employeeA, "u1")).toBe(true);
      expect(canCancelBooking(employeeB, "u1")).toBe(false);
      expect(canCancelBooking(admin, "u1")).toBe(true);
    });
  });
});
