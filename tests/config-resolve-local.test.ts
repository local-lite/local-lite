import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { resolveLocalAdapter } from '../src/config/resolve-local.js';
import { LocalDBAdapter } from '../src/adapters/local/index.js';
import { LibSQLAdapter } from '../src/adapters/local/libsql.js';
import { SqlJsAdapter } from '../src/adapters/local/sql-js.js';
import { ExpoSQLiteAdapter } from '../src/adapters/local/expo-sqlite.js';
import { OpSQLiteAdapter } from '../src/adapters/local/op-sqlite.js';
import { BetterSQLite3Adapter } from '../src/adapters/local/better-sqlite3.js';

describe('resolveLocalAdapter', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('throws error when no local adapter is provided', async () => {
    await expect(resolveLocalAdapter({})).rejects.toThrow(
      'No database provided in sync config',
    );
  });

  it('returns custom LocalDBAdapter implementation', async () => {
    const mockAdapter = {
      execute: async () => [],
      close: async () => {},
      transaction: async (fn: (tx: any) => Promise<any>) => fn(mockAdapter),
    } as LocalDBAdapter;

    const config = { database: mockAdapter };
    const adapter = await resolveLocalAdapter(config);
    expect(adapter).toBe(mockAdapter);
  });

  it('works with any valid LocalDBAdapter implementation', async () => {
    const mockAdapter = {
      execute: async () => [{ id: '1' }],
      close: async () => {},
      transaction: async (fn: (tx: any) => Promise<any>) => fn(mockAdapter),
      supportsSqlPushdown: true,
    } as LocalDBAdapter;

    const config = { database: mockAdapter };
    const adapter = await resolveLocalAdapter(config);
    expect(adapter).toBe(mockAdapter);
    expect(adapter.supportsSqlPushdown).toBe(true);
  });

  it('detects LibSQL adapter by batch and execute methods', async () => {
    const libsqlDb = {
      batch: async () => [],
      execute: async () => [],
    };

    const config = { database: libsqlDb };
    const adapter = await resolveLocalAdapter(config);
    expect(adapter).toBeInstanceOf(LibSQLAdapter);
  });

  it('detects sql.js adapter by export and exec methods', async () => {
    const sqlJsDb = {
      export: () => new Uint8Array(),
      exec: () => [],
    };

    const config = { database: sqlJsDb };
    const adapter = await resolveLocalAdapter(config);
    expect(adapter).toBeInstanceOf(SqlJsAdapter);
  });

  it('detects Expo SQLite by getAllAsync method', async () => {
    const expoDb = {
      getAllAsync: async () => [],
    };

    const config = { database: expoDb };
    const adapter = await resolveLocalAdapter(config);
    expect(adapter).toBeInstanceOf(ExpoSQLiteAdapter);
  });

  it('detects OP-SQLite by executeAsync method', async () => {
    const opSqliteDb = {
      executeAsync: async () => [],
    };

    const config = { database: opSqliteDb };
    const adapter = await resolveLocalAdapter(config);
    expect(adapter).toBeInstanceOf(OpSQLiteAdapter);
  });

  it('detects better-sqlite3 by prepare and pragma methods', async () => {
    const betterSqlite3Db = {
      prepare: () => ({ run: () => {}, all: () => [] }),
      pragma: () => {},
    };

    const config = { database: betterSqlite3Db };
    const adapter = await resolveLocalAdapter(config);
    expect(adapter).toBeInstanceOf(BetterSQLite3Adapter);
  });

  it('throws error when database name is provided but expo-sqlite not available', async () => {
    const config = { databaseName: 'test.db' };
    await expect(resolveLocalAdapter(config)).rejects.toThrow(
      'Failed to auto-open SQLite database',
    );
  });
});
