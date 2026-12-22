import { describe, it, expect, beforeEach, vi } from 'vitest';
import { liveQuery, syncStatusStore } from '../src/svelte/index.js';
import { LocalFirstClient } from '../src/core/client.js';
import { MockDB } from './helpers/mock-db.js';
import { MemoryDemoRemoteAdapter } from '../src/adapters/remote/demo.js';
import { DefaultNetworkStatusProvider } from '../src/adapters/network/index.js';

describe('Svelte bindings', () => {
  let client: LocalFirstClient;

  beforeEach(async () => {
    client = new LocalFirstClient({
      local: new MockDB(),
      remote: new MemoryDemoRemoteAdapter(),
      network: new DefaultNetworkStatusProvider(),
      tables: ['items'],
    });
    await client.initialize();
  });

  describe('liveQuery', () => {
    it('creates readable store with initial loading state', () => {
      const store = liveQuery(client, 'items');
      const subscriber = vi.fn();
      const unsubscribe = store.subscribe(subscriber);

      expect(subscriber).toHaveBeenCalledWith({
        data: [],
        loading: true,
        error: null,
      });

      unsubscribe();
    });
  });

  describe('syncStatusStore', () => {
    it('creates status readable store', () => {
      const store = syncStatusStore(client);
      const subscriber = vi.fn();
      const unsubscribe = store.subscribe(subscriber);

      expect(subscriber).toHaveBeenCalledWith(
        expect.objectContaining({
          isOnline: true,
          isPushing: false,
          isPulling: false,
          pendingCount: 0,
        }),
      );

      unsubscribe();
    });
  });
});
