# Stokku on every platform

Owner: Deployment. The honest, current state of "runs on Windows, Linux,
Android and Apple products", and what each platform needs.

## Today (shipped)

| Platform | How | Notes |
|---|---|---|
| **Linux** (x86_64) | **Installer:** `Stokku_0.1.0_amd64.AppImage` or `.deb` from the release. Or API `make build` + any browser. | The AppImage from the v0.1.0 release was launched here; the window opens. |
| **Windows** (10/11) | **Installer:** `Stokku_0.1.0_x64-setup.exe` from the release. Or **any browser** → the web app. | Built by CI on a Windows runner. Unsigned: SmartScreen warns, "More info → Run anyway". |
| **macOS** (Apple Silicon) | **Installer:** `Stokku_0.1.0_aarch64.dmg` from the release. Or **any browser** → the web app. | Built by CI on a macOS runner. Unsigned: right-click → Open. Intel Macs use the browser. |
| **Android** (phones/tablets) | **Installer:** `app-debug.apk` from the release. Or **any browser** → the web app. | APK is debug-signed; allow "install unknown apps". Browser/PWA install needs HTTPS or `localhost`. |
| **iPhone / iPad** | **Any browser** (Safari) → the web app, same offline-first storage. | No native build: needs a Mac and an Apple developer account. PWA install needs HTTPS or `localhost`. |

The one architecture decision that makes this possible: **the client is the
web app** (React + Vite, local SQLite + outbox), and the server is **one Rust
binary + PostgreSQL**. Any device with a browser is a first-class client; the
same web build is wrapped by Tauri (desktop) and Capacitor (Android).

## What a real deployment looks like

- **Server (any cloud or a box in the shop)**: PostgreSQL 16+ and the
  `stokku-api` binary (or `docker compose up`). See [DEPLOY.md](DEPLOY.md).
- **Every device**: open the web app URL, sign in, use it — online or offline.
- **Options**: free-tier hosting (Render + Neon, Singapore) is documented in
  [infra/deploy/README.md](../infra/deploy/README.md).

## Native installers (built by CI, unsigned)

`.github/workflows/release.yml` builds one web bundle per platform on GitHub's
runners and attaches them to the release:

| Shell | Tech | Produces | Still needs |
|---|---|---|---|
| `apps/desktop` | Tauri 2 | `.AppImage`, `.deb`, `.exe`, `.dmg` | code-signing identities |
| `apps/mobile` | Capacitor | `app-debug.apk` | a release keystore, Play Console account |
| iOS | Capacitor | — | a Mac, Xcode, Apple developer account |

Nothing is published to a store. A phone can still "install" the PWA from the
browser: open the URL → add to home screen. That needs HTTPS (or `localhost`);
over plain `http://` the app runs but has no offline cache.

Phone-to-PC sharing is **not built**: the QR pairing flow and a desktop-hosted
API are designed in [LOCAL_SYNC_DESIGN.md](LOCAL_SYNC_DESIGN.md), but the
desktop app does not yet run the server, so a phone cannot read the desktop's
local data.
