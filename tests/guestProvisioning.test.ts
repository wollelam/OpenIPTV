import { describe, expect, test } from "vitest";
import { parseGuestProfileSource } from "../src/services/guestProvisioning";

describe("guest profile validation", () => {
  test("accepts a validated M3U source", () => {
    expect(
      parseGuestProfileSource({ kind: "m3u", url: "https://owner.example/guest.m3u" }),
    ).toEqual({ kind: "m3u", url: "https://owner.example/guest.m3u" });
  });

  test("accepts a complete Xtream source", () => {
    expect(
      parseGuestProfileSource({
        kind: "xtream",
        server: "https://provider.example:8080",
        username: "guest",
        password: "owner-supplied",
        output: "ts",
      }),
    ).toEqual({
      kind: "xtream",
      server: "https://provider.example:8080",
      username: "guest",
      password: "owner-supplied",
      output: "ts",
    });
  });

  test("rejects malformed or incomplete profile sources", () => {
    expect(parseGuestProfileSource(null)).toBeNull();
    expect(parseGuestProfileSource({ kind: "m3u", url: "not-a-url" })).toBeNull();
    expect(
      parseGuestProfileSource({
        kind: "xtream",
        server: "https://provider.example",
        username: "guest",
        password: "",
        output: "m3u8",
      }),
    ).toBeNull();
  });
});
