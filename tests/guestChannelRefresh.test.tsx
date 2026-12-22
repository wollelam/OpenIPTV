import { act, cleanup } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { mountApp, played, settle, XTREAM_SOURCE, xtreamFetch } from "./support/app";

const house = vi.hoisted(() => ({ id: "1", exit: vi.fn() }));
vi.mock("../src/services/guestChannelLaunch", () => ({
  requestedGuestStream: () => house.id,
  returnToGuestHouse: house.exit,
}));
vi.mock("../src/services/guestMode", async (load) => ({
  ...(await load<typeof import("../src/services/guestMode")>()),
  guestMode: true,
}));

afterEach(() => {
  cleanup();
  house.exit.mockClear();
});

function launch(id: string) {
  house.id = id;
  act(() => { window.dispatchEvent(new Event("appcontrol")); });
}

async function start(id: string, refresh: () => Promise<string[]>) {
  house.id = id;
  const streams = (ids: string[]) => ids.map((stream_id) => ({
    stream_id, name: `Channel ${stream_id}`, category_id: "10", stream_type: "live",
  }));
  let reads = 0;
  await mountApp("", {
    source: XTREAM_SOURCE,
    fetchImplementation: async (input) => {
      const action = new URL(String(input)).searchParams.get("action");
      const ids = action === "get_live_streams" && ++reads > 1 ? await refresh() : ["1"];
      return xtreamFetch([{ category_id: "10", category_name: "Danish" }], streams(ids))(input);
    },
  });
  await settle(500);
  return () => reads;
}

test("a cold House miss refreshes once and tunes the newly available stream", async () => {
  const reads = await start("256", async () => ["1", "256"]);
  expect(reads()).toBe(2);
  expect(played.at(-1)).toContain("/256.m3u8");
  expect(house.exit).not.toHaveBeenCalled();
});

test("a hit skips refresh and a persistent warm miss returns to House once", async () => {
  const reads = await start("1", async () => ["1"]);
  expect(reads()).toBe(1);
  launch("256");
  await settle(500);
  await settle(2500);
  expect(reads()).toBe(2);
  expect(house.exit).toHaveBeenCalledTimes(1);
  expect(played.at(-1)).toContain("/1.m3u8");
});

test("a newer selection wins even if the original refresh finishes late", async () => {
  let finish!: (ids: string[]) => void;
  const reads = await start("256", () => new Promise((resolve) => { finish = resolve; }));
  launch("1");
  await settle();
  finish(["1", "256"]);
  await settle(3000);
  expect(reads()).toBe(2);
  expect(played.at(-1)).toContain("/1.m3u8");
  expect(house.exit).not.toHaveBeenCalled();
});

test("a stalled playlist cannot tune after timeout", async () => {
  let finish!: (ids: string[]) => void;
  const reads = await start("256", () => new Promise((resolve) => { finish = resolve; }));
  await settle(8100);
  await settle(2000);
  finish(["1", "256"]);
  await settle();
  expect(reads()).toBe(2);
  expect(house.exit).toHaveBeenCalledTimes(1);
  expect(played.some((url) => url.endsWith("/256.m3u8"))).toBe(false);
});

test("a failed refresh leaves the previous channel available", async () => {
  const reads = await start("256", async () => { throw new Error("offline"); });
  launch("1");
  await settle(2500);
  expect(reads()).toBe(2);
  expect(played.at(-1)).toContain("/1.m3u8");
  expect(house.exit).not.toHaveBeenCalled();
});

test("two warm misses share the download and tune only the latest ID", async () => {
  let finish!: (ids: string[]) => void;
  const reads = await start("1", () => new Promise((resolve) => { finish = resolve; }));
  launch("256");
  await settle();
  launch("257");
  await settle();
  finish(["1", "256", "257"]);
  await settle(2500);
  expect(reads()).toBe(2);
  expect(played.at(-1)).toContain("/257.m3u8");
  expect(played.some((url) => url.endsWith("/256.m3u8"))).toBe(false);
  expect(house.exit).not.toHaveBeenCalled();
});
