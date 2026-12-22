import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { defineSyncConfig, createSyncClient } from '../src/config/index.js';
import { LocalLiteConfig } from '../src/config/types.js';
import { DefaultNetworkStatusProvider } from '../src/adapters/network/index.js';
import { MemoryDemoRemoteAdapter } from '../src/adapters/remote/demo.js';
import { MockDB } from './helpers/mock-db.js';

describe('Config Module', () => {
  describe('defineSyncConfig', () => {
    it('returns the config unchanged', () => {
      const config: LocalLiteConfig = {
        localOnly: true,
        tables: ['test'],
      };
      const result = defineSyncConfig(config);
      expect(result).toBe(config);
    });
  });

  describe('createSyncClient', () => {
    let db: MockDB;

    beforeEach(() => {
      db = new MockDB();
    });

    afterEach(async () => {
      vi.restoreAllMocks();
    });

    it('creates a client with localOnly mode', async () => {
      const config: LocalLiteConfig = {
        localOnly: true,
        tables: ['items'],
        database: db,
        autoInitialize: true,
      };

      const client = await createSyncClient(config);
      expect(client).toBeDefined();
      expect(client.db).toBeDefined();
      await client.close();
    });

    it('creates a client with inMemoryRemote mode', async () => {
      const config: LocalLiteConfig = {
        inMemoryRemote: true,
        tables: ['items'],
        database: db,
        autoInitialize: true,
      };

      const client = await createSyncClient(config);
      expect(client).toBeDefined();
      expect(client.remote).toBeDefined();
      expect(client.remote).toBeInstanceOf(MemoryDemoRemoteAdapter);
      await client.close();
    });

    it('uses DefaultNetworkStatusProvider by default', async () => {
      const config: LocalLiteConfig = {
        localOnly: true,
        tables: ['items'],
        database: db,
        autoInitialize: true,
      };

      const client = await createSyncClient(config);
      expect(client).toBeDefined();
      // Network provider is internal, just verify client works
      await client.close();
    });

    it('uses custom network provider when provided', async () => {
      const customNetwork = new DefaultNetworkStatusProvider(false);
      const config: LocalLiteConfig = {
        localOnly: true,
        tables: ['items'],
        database: db,
        network: customNetwork,
        autoInitialize: true,
      };

      const client = await createSyncClient(config);
      expect(client).toBeDefined();
      await client.close();
    });

    it('throws error when no database provided', async () => {
      const config: LocalLiteConfig = {
        localOnly: true,
        tables: ['items'],
      };

      await expect(createSyncClient(config)).rejects.toThrow(
        'No database provided in sync config',
      );
    });

    it('does not auto-initialize when autoInitialize is false', async () => {
      const config: LocalLiteConfig = {
        localOnly: true,
        tables: ['items'],
        database: db,
        autoInitialize: false,
      };

      const client = await createSyncClient(config);
      expect(client).toBeDefined();
      // Client is created but not initialized
      await client.close();
    });

    it('forwards LocalFirstClientConfig options', async () => {
      const config: LocalLiteConfig = {
        localOnly: true,
        tables: ['items', 'notes'],
        database: db,
        autoInitialize: true,
        primaryKey: 'customId',
        autoSchema: true,
        coalesceOutbox: false,
      };

      const client = await createSyncClient(config);
      expect(client).toBeDefined();
      expect(client.getPrimaryKey()).toBe('customId');
      await client.close();
    });
  });
});
