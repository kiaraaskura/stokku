# Stokku — Inventaris UMKM

Bookkeeping for Indonesian micro and small shops: stock in, money in, one honest **laba rugi** out.

Bahasa Indonesia first · IDR rupiah · offline-first · works in any modern browser · QRIS at checkout.

- **Stok** — items, barcodes, units, 3-tap stock-in, running average cost
- **Kas** — cash book, expenses, payables/receivables
- **Penjualan** — cart, credit sales, void, receipts
- **Laba rugi** — revenue, HPP, gross, opex, net — every number drills down
- **Multi-perangkat** — local SQLite + outbox, sync when online; staff roles with server-side capability checks

## Quick start

You need: [Node.js 22+](https://nodejs.org) with [pnpm](https://pnpm.io), [Rust](https://rustup.rs), and [PostgreSQL 16+](https://www.postgresql.org).

```sh
git clone https://github.com/kiaraaskura/stokku.git && cd stokku
cp .env.example .env        # then edit: DATABASE_URL, JWT_SECRET, APP_BASE_URL
make migrate                # create schema (from zero)
make seed                   # optional: demo tenant "Warung Bu Sri"

# terminal 1 — API on the port the web client expects
(cd services/api && PORT=8099 cargo run)

# terminal 2 — web
(cd apps/web && pnpm dev)   # open http://localhost:5173
```

Demo login (after `make seed`): `owner@demo.test` / `Demo1234!`

`make dev` starts both processes but puts the API on 8080, while the web client's default is `http://localhost:8099`. Until that is wired, use the two terminals above, or start the web app with `VITE_API_URL=http://localhost:8080`.

Other commands: `make test` (web tests, API tests + clippy, migration check) · `make build` · `make up` / `make down` (Docker: postgres + api + web) · `make release` (one-command release bundle) · `make backup` (pg_dump with 7-day retention).

Env vars and the migration step: [docs/DEPLOY.md](docs/DEPLOY.md). Which platform runs what: [docs/PLATFORMS.md](docs/PLATFORMS.md).

## Download

Installers are built by GitHub Actions and attached to the
[v0.1.0 release](https://github.com/kiaraaskura/stokku/releases/tag/v0.1.0):

| File | Platform |
|---|---|
| `Stokku_0.1.0_x64-setup.exe` | Windows 10/11 (unsigned — SmartScreen warns; choose "More info → Run anyway") |
| `Stokku_0.1.0_amd64.AppImage` | Linux — `chmod +x` then run |
| `Stokku_0.1.0_amd64.deb` | Debian/Ubuntu |
| `Stokku_0.1.0_aarch64.dmg` | macOS (Apple Silicon; unsigned — right-click → Open) |
| `app-debug.apk` | Android (debug-signed; allow "install unknown apps") |
| `stokku-v0.1.0-web-pwa.zip` | The web/PWA build, for any browser |

The desktop apps hold their data locally (the app's own SQLite store). The API
and PostgreSQL are optional — needed only when several devices must share one
ledger, which today means running the server yourself.

## Known gaps

- **Docker:** `make up` is included, but the web image is built without `VITE_API_URL`, so it calls `http://localhost:8099` while compose publishes the API on 8080. The page loads; login cannot reach the API until that build argument is wired.
- **Signing:** no installer is code-signed yet, and the APK is debug-only. A Windows certificate, an Android keystore and an Apple developer account are purchases/accounts, not code.
- **Phone-to-PC pairing (QR):** designed in [docs/LOCAL_SYNC_DESIGN.md](docs/LOCAL_SYNC_DESIGN.md) but **not implemented**. A phone can point at a server with `?api=<url>`; the desktop app does not yet run that server, so phone↔PC sync is not functional.
- **PWA offline:** the service worker registers only on HTTPS or `localhost`. Opening the build over a plain `http://` LAN address gives you the app, but not the install/offline cache.

## Platforms

| Platform | Status |
|---|---|
| Linux, Windows, macOS — **any browser** | ✓ works today (web app + API) |
| Linux — AppImage / `.deb` | ✓ built and launched |
| Windows — `.exe` installer | ✓ built by CI (unsigned) |
| macOS — `.dmg` | ✓ built by CI (unsigned, Apple Silicon) |
| Android — `.apk` | ✓ built by CI (debug-signed) |
| iPhone / iPad — browser / PWA | ✓ works today, over HTTPS or localhost |
| iPhone / iPad — native app | — needs a Mac and an Apple account |

Details and limits: [docs/PLATFORMS.md](docs/PLATFORMS.md).

## Layout

```
apps/web            React + Vite app (the client — offline-first, local SQLite)
apps/desktop        Tauri 2 desktop shell (Linux/Windows/macOS installers)
apps/mobile         Capacitor Android shell
services/api        Rust axum API + sqlx migrations
packages/shared     DTOs shared by web and API
infra               deploy, Dockerfiles, compose, backup, release
docs                specs: PRD, API contract, data model, acceptance
```

## Conventions

- Money: integer rupiah, no floats. Qty: `NUMERIC(14,3)`. IDs: UUIDv7.
- UTC storage, rendered in the outlet timezone.
- Every tenant's data is isolated by **forced row-level security** — the API always connects as a non-superuser role.
- User-visible strings via i18n (Indonesian default, English secondary).

## Docs

[PRD](docs/PRD.md) · [tasks](docs/TASKS.md) · [API contract](docs/API_CONTRACT.md) · [data model](docs/DATA_MODEL.md) · [decisions](docs/DECISIONS.md) · [acceptance](docs/ACCEPTANCE.md) · [deploy](docs/DEPLOY.md)

## Status

MVP core complete and green: acceptance, API, web and two-device sync suites all pass (`make test` runs them). Native app shells and store listings are the remaining roadmap. License: [MIT](LICENSE).

Progress log: [PROGRESS.md](PROGRESS.md) · version history: [CHANGELOG.md](CHANGELOG.md).
