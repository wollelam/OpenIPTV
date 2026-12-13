import { describe, expect, test } from "vitest";
import {
  guestChannelDelta,
  guestContentVisibility,
  isValidGuestProfileUrl,
} from "../src/services/guestMode";

describe("Samsung guest policy", () => {
  test("keeps only live content in guest builds", () => {
    expect(
      guestContentVisibility(true, { showLive: false, showMovies: true, showSeries: true }),
    ).toEqual({ showLive: true, showMovies: false, showSeries: false });
  });

  test("preserves ordinary visibility outside guest builds", () => {
    const visibility = { showLive: false, showMovies: true, showSeries: false };
    expect(guestContentVisibility(false, visibility)).toBe(visibility);
  });

  test("maps Samsung rocker keys to the live channel direction", () => {
    expect(guestChannelDelta(427)).toBe(1);
    expect(guestChannelDelta(428)).toBe(-1);
    expect(guestChannelDelta(405)).toBeNull();
  });

  test("rejects profile endpoint credentials and query strings", () => {
    expect(isValidGuestProfileUrl("https://owner.example/profile.json")).toBe(true);
    expect(isValidGuestProfileUrl("https://user:pass@owner.example/profile.json")).toBe(false);
    expect(isValidGuestProfileUrl("https://owner.example/profile.json?token=secret")).toBe(false);
    expect(isValidGuestProfileUrl("https://owner.example/profile.json#secret")).toBe(false);
  });
});
