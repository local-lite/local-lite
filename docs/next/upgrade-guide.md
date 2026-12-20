---
id: upgrade-guide
title: Upgrade Guide
sidebar_label: Upgrade Guide
description: Migrate smoothly from Local Lite v3.x to v4.x across client APIs, storage, backups, adapters, and local-lite-server.
---

# Upgrading from v3 to v4

Local Lite `v4.x` removes legacy shims, duplicate aliases, and insecure fallback modes so every entry point is strict, lean, and tree-shakeable. Follow this checklist when upgrading from `3.x`.

---

## 1. Quick Symbol Replacement Map

| Removed in v4 | Replacement in v4 |
| --- | --- |
| `SyncShape.maxAgeMs` | `SyncShape.maxAge` (`'90d'`, `'12h'`, `'2w'`, `'1y'`, or ms) |
| `uuidv4` (`local-lite/uuid`) | `generateUUID` (or `uuidv5`) |
| `client.getAllTableNames()` | `client.getTables()` |
| `CloudBackupClient.deleteBackup()` | `CloudBackupClient.delete()` |
| `ExpoFileDriver.getUri()` | `ExpoFileDriver.resolveUri()` |
| `SupabaseAdapter` / `SupabaseAdapterOptions` | `SupabaseRemoteAdapter` / `SupabaseRemoteAdapterOptions` |
| `FirestoreAdapter` / `FirestoreAdapterOptions` | `FirestoreRemoteAdapter` / `FirestoreRemoteAdapterOptions` |
| `createDatabaseBackup()` / `performBackup()` | `backupDatabase()` |
| `restoreDatabaseBackup()` / `performRestore()` | `restoreDatabase()` |
| Provider-specific React backup hooks | `useCloudBackup()` (returns `delete()`) |
| `SelfHostedRemoteAdapter.createStorageUploader({ defaultBucket })` | Pass `bucket` (standalone `createSelfHostedStorage()` still accepts `defaultBucket`) |

---

## 2. Backup & Storage Consolidation

- **`backupDatabase()` & `restoreDatabase()`** are the canonical backup functions across `local-lite/backups`.
- **`CloudBackupClient.backup()` and `.restore()`** are required methods on custom backup providers (fallback implementations were removed from `local-lite/react`).
- **`useCloudBackup()`** returns `{ backup, restore, list, delete, ... }` and replaces all provider-specific hook wrappers.
- **Generic storage options** no longer accept arbitrary provider-specific fields or `uploadMutation`; configure a provider uploader explicitly via [`Storage`](./storage.md).
- **`createStorageEndpoint()`** requires metadata records on upload (`allowUntrackedFiles` was removed).

---

## 3. Local SQLite Drivers & Local Auth

- **`ExpoSQLiteAdapter`:** Uses modern async Expo SQLite (`runAsync` / `withExclusiveTransactionAsync` / `closeAsync`). Legacy `closeSync` fallbacks were dropped.
- **`LibSQLAdapter`:** Requires `client.transaction('write')` (dropped raw-SQL `BEGIN IMMEDIATE` fallback).
- **`OpSQLiteAdapter`:** Targets modern `@op-engineering/op-sqlite` (`executeAsync` + `rows: any[]`). Legacy WebSQL `_array` / `item(i)` shims were removed.
- **Local Authentication:** Standardizes on PBKDF2-SHA256. Legacy PBKDF2-SHA512 hashes are not auto-migrated.

---

## 4. `local-lite-server` Updates (`v0.3.x`)

If you also run `local-lite-server`:
- **`createApp(options)`** now accepts a single named options object (`{ settings, executor, schema, rules, commands, lenses, projections, crons, broker, routes, projectDir }`) rather than positional arguments.
- **`src/dashboard.config.ts`** replaces `dashboard.config.json` (and deployment bundles emit `dashboard.config.mjs`).
- **`enableBackupImport`** replaces `allowBackupImport` inside `defineDashboardConfig()`.

---

## 5. What's New in `v4.1`

- **Column projection on `findById()` / `findByIds()`:** Pass `{ select: ['id', 'status'] }` on `LocalFirstClient` or `TransactionalClient` to avoid hydrating wide columns.
- **Zero-overfetch scalar subscriptions:** `subscribeLiveField()` and React `useLiveField()` read only the single target column and use an in-memory fast path when committed payloads contain the updated field.
- **Instant pending queue sync in `useSyncStatus()`:** `pendingRecords` clears immediately when `pendingCount === 0` and refreshes reliably on `sync_outbox` and `sync:push`.

---

## Verification Checklist

1. Run TypeScript typechecking across your app and backend (`npx tsc --noEmit`) to surface any removed v3 aliases immediately.
2. Check your `useCloudBackup()` calls use `.delete()` instead of `.deleteBackup()`.
3. Update `ExpoSQLiteAdapter` / `@op-engineering/op-sqlite` to current Expo SDK 58+ / modern versions.
4. If using `local-lite-server`, migrate `dashboard.config.json` to `src/dashboard.config.ts` and switch `createApp(...)` to a single options object.

---

## Upcoming (`Next`) Breaking Cleanups

The following legacy shims and aliases are removed on the upcoming release branch:

- **Client-side Nodemailer options removed:** `'nodemailer'` and `transport` are removed from client `EmailConfig` / `EmailDeliveryConfig`. Use `createNodemailerHandler` from `local-lite/server` for SMTP delivery.
- **Convex RPC aliases removed from `SelfHostedRemoteAdapter`:** `call()` and `queryRemote()` no longer rewrite legacy Convex function names (`convexBackups:listMyBackups`, `convexBackups:createBackup`, `email:send`, `automations:listMine`, `automations:setEnabled`). Use native paths (`backups/list`, `backups/create`, `email`, `crons`, `crons/toggle`) or high-level methods (`listBackups()`, `listAutomations()`).
- **`getCryptoRandomBytes` removed from `local-lite/auth`:** Use `requireSecureRandomBytes` (or `getRandomBytes` from `local-lite/keys`) directly.
- **`SupabaseConfigOptions.deletedAtColumn` removed:** Dead no-op option removed; use `deletedColumn` and `deletedValue`.
- **`local-lite-server` cleanups:** Undocumented `admin:create` CLI alias (use `admin:reset`), unused `GET /api/endpoints`, `dashboard.config.json` / `allowBackupImport` migration tombstones, and app-specific default table/column exclusions in the dashboard config have been removed.
