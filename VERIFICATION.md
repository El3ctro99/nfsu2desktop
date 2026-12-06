# Final verification — 2026-12-06

Version: 1.1.6-security.1, Windows x64, Electron 45.6.1.

* `npm test`: **11/11 pass**. An additional real-handler Discord IPC test was added after the initial ten-test review recorded in SECURITY-CHANGES.md; it verifies sender rejection, schema validation, fixed URLs/image keys and rate limiting.
* `node --check main.js`, `node --check preload.js`, `node --check smoke.cjs`, `git diff --check`: pass.
* `npm audit --omit=dev`: zero findings. Full dependency audit: ten moderate development-tool findings; no high or critical findings. See audit-runtime.json and audit.json.
* Source smoke: pass. Packaged app.asar smoke: pass using a separate test profile. Both obtained a WebGPU adapter and confirmed Gamepad API, fullscreen support and isolation. Actual fullscreen toggle also passed. See smoke-results.json and smoke-packaged-results.json.
* `npm run build:win`: pass, NSIS installer and ZIP generated.
* `node verify-artifacts.cjs`: ZIP CRC/archive test passes, embedded installer payload test passes, game executable is AMD64 and every reviewed bundled source/security/license file exactly matches its local source. The installer container produces a 7-Zip trailing-data notice because the compressed payload is embedded in an executable; payload validation reports no errors. This is not a full install/uninstall test.

Artifacts:

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Underground 2 Revived-1.1.6-security.1-win-x64.zip | 154045517 | db10804fb93c28e3f541c00fd7f875d0a3456f6d0100ea5cda3c00efdddc4f99 |
| Underground 2 Revived-Setup-1.1.6-security.1-x64.exe | 122043522 | a13f3447420ddcbdca7efe470e85737df5651192d96879bc10849843afc9577d |

The installer and ZIP are unsigned. No automatic download/execution of mutable mod code remains; the remote game itself still loads from nfsu2.xyz. Multiplayer races, physical controller input, live Discord presence and complete gameplay remain manual validation items; API availability and mocked RPC behavior do not prove those end-to-end flows.
