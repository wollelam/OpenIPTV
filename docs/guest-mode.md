# Samsung guest edition

This checkout's `guest-mode-2.1.2` branch starts at the verified OpenIPTV `2.1.2`
tag (`54884a2f4b83cae5920582352cbcc640225ecfb9`). It is a separate local build
for a Samsung Tizen pilot. The ordinary `master` branch and
the original application identity remain unchanged.

The guest widget uses package `5mzc7dQsGQ` and application ID
`5mzc7dQsGQ.OpenIPTVGuest`, so it installs beside the owner's
`5mzc7dQsGK.OpenIPTV`. It is not an update of the installed
owner app and therefore does not inherit its local storage.

## Guest scope (source intent; hardware verification pending)

- The source preserves Live TV, channel list/search, programme-guide paths,
  channel rocker handling, playback, audio-track selection and subtitles.
- The source removes Movies, Series, favourites, playlist switching, lineup
  hiding/editing, settings, first-run editing and phone/remote pairing.
- Red, green and yellow remote keys are consumed without making owner changes;
  long-press Enter cannot toggle playback diagnostics.
- A failed playlist load offers retry and exit only. It never exposes the
  playlist-management screen.

This is an application-level restriction. Samsung system menus, Smart Hub,
external HDMI sources and any TV-level parental controls are outside its scope.

## Owner-only playlist provisioning

The guest build does not contain a playlist address or credentials. At first
launch, `scripts/package-guest.sh` can bake an owner-controlled profile endpoint
URL into the private build. The URL must be HTTP(S) without URL userinfo,
credentials, query or fragment:

```sh
GUEST_PROFILE_URL='https://owner.example.invalid/guest-profile.json' \
  npm run package:guest
```

The endpoint returns one JSON profile, for example:

```json
{
  "name": "Guest TV",
  "source": { "kind": "m3u", "url": "https://owner.example.invalid/guest.m3u" }
}
```

The profile endpoint is an owner deployment concern: keep it private with an
unguessable path/network ACL and serve only the intended playlist source. An
Xtream response may use `kind: "xtream"` with `server`, `username`, `password`
and `output` (`m3u8` or `ts`), but those values are fetched at launch and then
stored in the TV's app data; they must never be committed or placed in the
package command, repository, or public documentation. Do not publish a guest
widget containing a house-specific endpoint.

If the endpoint is absent or unavailable, the guest app shows a non-editable
owner-provisioning message. It retries provisioning on the next launch. The
script produces an unsigned `build/OpenIPTV-Guest.wgt` (and its staging root
in `dist`); signing and installation require the owner-controlled Samsung
certificate profile and are deliberately not automated here.

## Verification record

On 2026-12-13, a private scratch copy completed `npm run build` and
`npm run package:guest`; the latter created and manifest-checked an unsigned
`OpenIPTV-Guest.wgt` with Python's standard `zipfile` module. The focused guest,
navigation, key-law and playback tests passed (436 tests), changed-file lint
completed with the repository's existing warnings, and `npm run tv:gap` passed
(3,909 child boxes across 33 screens). `npm run tv:engines` passed on the
pinned Chromium 69 and 120 engines after extracting their missing Linux
runtime libraries into scratch only. A guest build browser smoke provisioned a
one-channel local fixture and reached one Live row with only the Live
navigation item; settings and VOD were absent. The guest widget still needs installation and playback checks on a TV.

Before any owner installation, sign the private build, install it beside the
original app, and manually verify cold start, reboot persistence, channel-up /
channel-down, guide, audio/subtitle selection, playback recovery and the
absence of the settings/phone/favorites/VOD paths. These checks are not implied
by source tests. Roll back by removing only
`OpenIPTV Guest`; the original OpenIPTV app remains available.
