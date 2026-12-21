# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

OutOfStock is a multi-store inventory / sales / finance app built with **Ionic 8 + Vue 3 (Composition API, `<script setup>`) + TypeScript + Pinia**, packaged as a PWA (`vite-plugin-pwa`) and for mobile via Capacitor (`webDir: dist`). Backend today is AWS Amplify Gen 1 (Cognito auth, Pinpoint analytics, DynamoDB tables `Stores` and `Products`), but **the decision (2026-12-20) is to migrate to Supabase** (Postgres + Auth + RLS) — follow the migration plan in `docs/ARQUITECTURA.md` and don't add new Amplify code. Code comments, UI text, and commit messages are in Spanish — keep that convention.

**Read `docs/` before planning work:** [VISION.md](docs/VISION.md) (purpose, MVP scope, what is frozen, decisions), [ARQUITECTURA.md](docs/ARQUITECTURA.md) (current state, known design problems, target offline-first ledger architecture and data model), [ROADMAP.md](docs/ROADMAP.md) (phases with checkboxes — tick them as work lands), [BITACORA.md](docs/BITACORA.md) (change log: add an entry for every step — what changed, why, decisions). Work style the owner asked for: discuss decisions with them before acting, explain every step clearly in Spanish, one commit per roadmap step, on a branch per phase. The real user is a small beer shop (owner + 1–3 sellers, counter sales, phones with unstable internet); prefer simple, offline-safe solutions over "big store" features. Keep these docs updated when decisions change.

## Commands

```powershell
npm run dev          # Vite dev server on port 5173 (host: true, reachable from LAN)
npm run build        # vue-tsc type-check, then vite build -> dist/
npm run preview      # serve the production build
npm run lint         # eslint .
npm test             # vitest run, once (all of tests/unit/**/*.spec.ts)
npm run test:unit    # vitest in watch mode; single file: npx vitest run tests/unit/models/sale.spec.ts
npm run test:e2e     # cypress run (expects dev server at http://localhost:5173)
npx cap sync         # copy dist/ into native platforms after a build
```

Notes:
- Vitest has its own `vitest.config.ts` (jsdom, `@` alias, no PWA plugin) — don't add a `test` block to `vite.config.ts`. Unit tests live in `tests/unit/**`, currently covering the pure functions in `src/models/`.
- Path alias `@` → `src/`.

## Architecture

**Layers:** `views/` (pages) → `stores/` (Pinia, setup-style `defineStore('x', () => {...})`) → `services/` (AWS calls + IndexedDB cache) with types/factories in `models/`.

**Data is mostly mock right now.** The Pinia stores generate mock data (e.g. `fetchProducts` in `src/stores/products.ts`, `getAllStores` in `src/services/stores.services.ts`) with TODOs to replace with real DynamoDB/AppSync calls. `services/api.ts`, `auth.service.ts`, `inventory.service.ts` and `stores/inventory.ts` are empty placeholders. Only auth (`src/stores/auth.ts`, using `aws-amplify/auth` v6 functions) talks to AWS for real.

**Caching pattern (recent work):** `src/services/cache.service.ts` wraps IndexedDB (`InventoryAppCache`, `DB_VERSION` — bump it when adding object stores/indexes). Stores follow: check `isCacheValid(key, minutes)` → read via `getItemsByStore`/`getItemsByOwner` → otherwise load fresh data → `saveItems(STORES.X, items, storeId)` + `saveLastSync(key)`. `saveItems` with a `storeId` replaces all cached rows for that store, so always pass the full per-store list, not a delta. Items are passed through `toRaw` + JSON clone before writing (Vue proxies can't be structured-cloned). Cache failures are swallowed so the app keeps working offline.

**Multi-store context:** `useStoresStore().currentStoreId` (persisted in `localStorage`) scopes products, sales, notifications, staff, etc. Most entities carry a `storeId`. `staff` persists to `localStorage` rather than IndexedDB. `clients` and `financials` are derived from `sales` and hold no persisted data of their own.

**Feature flags:** `src/config/features.ts` (`multiStore`, `staffInvites`, both `false`) hides "big store" UI without deleting code. Templates check `features.x`; routes declare `meta.feature` and the router guard redirects to Dashboard when the flag is off. Gate any new multi-store/invite UI behind these flags.

**Cross-store side effects:** stores call each other directly (e.g. `sales` updates stock via `products`; `products`/`sales` emit alerts via `notifications`).

**Routing & roles** (`src/router/index.ts`): main app lives under `/tabs/*` (`TabsLayout.vue` with dashboard / inventory / sales / financials / more). Routes use `meta.requiresAuth` and `meta.roles` (`owner | admin | seller`); the global `beforeEach` guard calls `authStore.checkSession()` once, redirects unauthenticated users to `/login?redirect=…`, sends unauthorized roles to `Dashboard`, and bounces logged-in users away from public auth pages. Role is currently hard-coded to `owner` at sign-in.

**Amplify config:** `src/main.ts` imports `src/aws-exports.d.js` (auto-generated by Amplify; don't edit by hand). `amplify/` is managed by the Amplify CLI.

**Build:** `vite.config.ts` defines manual chunks (vue-core, pinia, charts, aws, date-utils) and Workbox runtime caching (CacheFirst for static assets, NetworkFirst for `*.amazonaws.com`).
