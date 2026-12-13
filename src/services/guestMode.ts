/** Build-time switch for the deliberately restricted Samsung guest edition. */
export const guestMode = import.meta.env.VITE_OPENIPTV_GUEST === "1";

export const GUEST_PACKAGE_ID = "5mzc7dQsGQ";
export const GUEST_APPLICATION_ID = `${GUEST_PACKAGE_ID}.OpenIPTVGuest`;
export const GUEST_WIDGET_URL = "http://openiptv.local/OpenIPTVGuest";

export function isValidGuestProfileUrl(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

/** The guest edition keeps only the live branch, regardless of owner visibility preferences. */
export function guestContentVisibility(
  buildGuest: boolean,
  visibility: { showLive: boolean; showMovies: boolean; showSeries: boolean },
) {
  return buildGuest
    ? { showLive: true, showMovies: false, showSeries: false }
    : visibility;
}

/** Samsung ChannelUp/ChannelDown retain their ordinary live-TV direction in guest mode. */
export function guestChannelDelta(code: number): 1 | -1 | null {
  if (code === 427) return 1;
  if (code === 428) return -1;
  return null;
}

/**
 * An owner-controlled profile endpoint may provision the first playlist. It is intentionally
 * an endpoint URL rather than a playlist or Xtream credential in the bundle: the local/private
 * build supplies this value out of band and the endpoint remains responsible for access control.
 */
const configuredProfileUrl = import.meta.env.VITE_OPENIPTV_GUEST_PROFILE_URL?.trim() ?? "";
export const guestProfileUrl = isValidGuestProfileUrl(configuredProfileUrl)
  ? configuredProfileUrl
  : "";
