# Security review — 1.1.6-security.1

Reviewed desktop baseline: DJTOMATO/nfsu2desktop commit 3489e35069e3b064ad55f11393e4436c745f6590, 2026-12-06. Fork: https://github.com/El3ctro99/nfsu2desktop.

## Changes

* Removed the startup download and execution of mutable GitHub JavaScript. Only the reviewed, bundled nfsu2mod.js is injected, once per loaded game document. Updating this code requires a new desktop release.
* Exact HTTPS origin https://nfsu2.xyz is required: no subdomains, other ports, HTTP, credentials or substring matches. Top-level navigation, frame navigation and redirects are guarded. Child windows and webviews are denied. External HTTPS popup links require a native confirmation; other schemes are rejected. Update links use a constant fork releases URL, never a URL supplied by an API response.
* Both permission handlers default to deny and require the owning window, main frame and game origin. Only fullscreen, pointer lock, gamepad and persistent storage are allowed. Camera/microphone, clipboard read, HID/USB/serial, idle detection, window management and generic filesystem grants are removed. Device grants and display capture are denied. Restricted filesystem directories are no longer automatically approved. Normal browser file pickers remain available; custom radio restricted-folder access and WebHID wheels are intentionally excluded from automatic permissions. Standard Gamepad API controllers remain supported.
* IPC validates WebContents identity, main-frame identity and exact document URL. Launcher IPC works only from the bundled splash and always loads a constant game URL. The game receives only the Discord activity method. Subframes receive no bridge. Discord payloads have bounded, typed text and timestamps; image keys and buttons are fixed, unknown fields are discarded, and accepted updates are rate limited to one per three seconds. The main-process polling fallback also sanitizes activity.
* Node integration remains disabled; sandbox, context isolation and web security remain enabled. Removed unsafe WebGPU and broad experimental web-platform flags. WebGPU works on this machine without them; the targeted WebAssemblyJSPI feature and background multiplayer timers remain enabled.
* The splash has a restrictive CSP and a separate local script. The remote game keeps its own server-delivered policy, allowing its WebAssembly, workers, asset streaming and multiplayer networking to function.
* Updated Electron 45.0.0 to 45.6.1 and electron-builder 26.15.3 to 26.18.0. Direct dependencies are exact versions; package-lock.json is committed. Updated vulnerable cross-spawn/ws dependencies and pinned patched tar 8.1.3 and modern minimatch 11.0.10 overrides.

## Dependency audit

`npm audit --omit=dev`: **0 findings**, including discord-rpc and its runtime dependencies. Full audit: **10 moderate findings**, all in the development packaging dependency tree, rooted in glob and propagated through asar, universal, app-builder-lib, dmg-builder, squirrel-windows, electron-winstaller, rimraf and temp. No high or critical findings remain. No forced downgrade of electron-builder was used. Older glob API consumers cannot safely be globally overridden to glob 15. Build only trusted project paths and inputs; these residual development findings remain open. Audit JSON files are committed for reproducibility; an npm audit is a point-in-time database check, not proof of absence of vulnerabilities.

## Validation and limits

Run `npm ci`, `npm test`, `npm run smoke`, then `npm run build:win`. Ten automated tests exercise real main.js handlers with mocked Electron objects, including forged IPC, child frames, navigation/redirect escapes, permissions, local-only injection, sandbox settings and malformed RPC payloads.

The live Electron smoke run loaded https://nfsu2.xyz, confirmed a usable WebGPU adapter, Gamepad API, fullscreen support, no renderer require(), sandbox/context isolation/web security, the restricted bridge and the bundled mod. See smoke-results.json. This tests browser capabilities and page loading, not a complete race: multiplayer peer connectivity, actual controller input and Discord display with a logged-in client need manual end-to-end testing. No game assets/save were supplied to automate a playable session. The probe emitted a GPU command-buffer diagnostic but obtained an adapter and completed successfully.

The desktop still intentionally executes the remote game's JavaScript and WebAssembly inside Chromium. This change removes the separate mutable remote mod loader; it does not freeze or audit every future version served by nfsu2.xyz. The site and Electron/Chromium remain trust boundaries. Original game source was consulted at https://github.com/th0mk/nfsu2-web (tree 9e0230212776f6c9a4d0db30c1963e9730138553); the radio-folder picker confirms user-selected read-only folder use. This is a desktop-wrapper review, not a complete audit of that game's C/Wasm/network implementation.

Windows x64 NSIS installer and unpack-and-run ZIP are unsigned because no signing certificate was provided. ZIP is portable in the sense that it needs no installation; Chromium profile/save data still lives under the normal per-user Electron userData directory. Keep source and GPL-3.0 license with redistributions. SHA256SUMS.txt accompanies the artifacts.

References: https://www.electronjs.org/docs/latest/tutorial/security and https://www.electronjs.org/docs/latest/api/session.
