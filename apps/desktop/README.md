# apps/desktop — Tauri 2 desktop app

The same web client wrapped in a native window for Linux, Windows and macOS.
The web build is loaded from `../web/dist`; data stays in the app's local
SQLite store, so it works with no server running.

## Build

```sh
pnpm install
cd apps/desktop
pnpm tauri build
```

Outputs under `src-tauri/target/release/bundle/`: `appimage/`, `deb/` on Linux,
`nsis/` + `msi/` on Windows, `dmg/` on macOS. CI builds all of them
(`.github/workflows/release.yml`); the v0.1.0 release carries the binaries.

## Limits

- No code signing yet: Windows SmartScreen warns, macOS needs right-click → Open.
- The API/PostgreSQL server is **not** bundled. To share one ledger between a
  PC and a phone, the server must run separately; the QR pairing flow is
  designed but not implemented (`docs/LOCAL_SYNC_DESIGN.md`).
