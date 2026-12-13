import { useSettings, type Playlist } from "../stores/settings";
import { guestMode, guestProfileUrl } from "./guestMode";
import { validatePlaylistSource, type PlaylistSource } from "./playlistUrl";

export type GuestProvisioningResult =
  | "not-guest"
  | "already-configured"
  | "provisioned"
  | "unavailable";

interface GuestProfile {
  name?: unknown;
  source?: unknown;
}

export function parseGuestProfileSource(value: unknown): PlaylistSource | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.kind === "m3u" && typeof candidate.url === "string") {
    return validatePlaylistSource({ kind: "m3u", url: candidate.url }).source;
  }
  if (
    candidate.kind === "xtream" &&
    typeof candidate.server === "string" &&
    typeof candidate.username === "string" &&
    typeof candidate.password === "string" &&
    (candidate.output === "m3u8" || candidate.output === "ts")
  ) {
    return validatePlaylistSource({
      kind: "xtream",
      server: candidate.server,
      username: candidate.username,
      password: candidate.password,
      output: candidate.output,
    }).source;
  }
  return null;
}

/** Load one owner-supplied playlist without putting its address or credentials in the widget. */
export async function provisionGuestPlaylist(): Promise<GuestProvisioningResult> {
  if (!guestMode) return "not-guest";
  if (useSettings.getState().playlists.length) return "already-configured";
  if (!guestProfileUrl) return "unavailable";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(guestProfileUrl, {
      cache: "no-store",
      credentials: "omit",
      signal: controller.signal,
    });
    if (!response.ok) return "unavailable";
    const profile = (await response.json()) as GuestProfile;
    const source = parseGuestProfileSource(profile.source);
    if (!source || useSettings.getState().playlists.length) return "unavailable";
    const playlist: Playlist = {
      id: "guest-owner-profile",
      name:
        typeof profile.name === "string" && profile.name.trim() ? profile.name.trim() : "Guest TV",
      source,
      sourceVersion: 1,
    };
    useSettings.getState().replacePlaylists([playlist], playlist.id);
    return "provisioned";
  } catch {
    // Do not expose endpoint details or playlist credentials on a guest-facing screen.
    return "unavailable";
  } finally {
    clearTimeout(timeout);
  }
}
