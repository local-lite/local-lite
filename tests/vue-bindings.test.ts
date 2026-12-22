import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  useLiveQuery,
  useSyncStatus,
  type VueCompositionApi,
} from '../src/vue/index.js';
import { LocalFirstClient } from '../src/core/client.js';
import { MockDB } from './helpers/mock-db.js';
import { MemoryDemoRemoteAdapter } from '../src/adapters/remote/demo.js';
import { DefaultNetworkStatusProvider } from '../src/adapters/network/index.js';

describe('Vue bindings', () => {
  let client: LocalFirstClient;
  let vueMock: VueCompositionApi;

  beforeEach(async () => {
    client = new LocalFirstClient({
      local: new MockDB(),
      remote: new MemoryDemoRemoteAdapter(),
      network: new DefaultNetworkStatusProvider(),
      tables: ['items'],
    });
    await client.initialize();

    vueMock = {
      ref: vi.fn((initial) => ({ value: initial })),
      onUnmounted: vi.fn(),
    };
  });

  describe('useLiveQuery', () => {
    it('initializes refs correctly', () => {
      const result = useLiveQuery(client, 'items', {}, vueMock);
      expect(vueMock.ref).toHaveBeenCalledTimes(3);
      expect(result.data.value).toEqual([]);
      expect(result.loading.value).toBe(true);
      expect(result.error.value).toBeNull();
    });

    it('registers onUnmounted cleanup', () => {
      const result = useLiveQuery(client, 'items', {}, vueMock);
      expect(vueMock.onUnmounted).toHaveBeenCalledWith(expect.any(Function));
      result.dispose();
    });
  });

  describe('useSyncStatus', () => {
    it('initializes status ref correctly', () => {
      const result = useSyncStatus(client, vueMock);
      expect(vueMock.ref).toHaveBeenCalledWith(
        expect.objectContaining({
          isOnline: true,
          isPushing: false,
          isPulling: false,
          pendingCount: 0,
        }),
      );
      result.dispose();
    });

    it('registers onUnmounted cleanup', () => {
      const result = useSyncStatus(client, vueMock);
      expect(vueMock.onUnmounted).toHaveBeenCalledWith(expect.any(Function));
      result.dispose();
    });
  });
});
