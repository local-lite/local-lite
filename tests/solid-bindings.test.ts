import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createLiveQuery,
  createSyncStatus,
  type SolidApi,
} from '../src/solid/index.js';
import { LocalFirstClient } from '../src/core/client.js';
import { MockDB } from './helpers/mock-db.js';
import { MemoryDemoRemoteAdapter } from '../src/adapters/remote/demo.js';
import { DefaultNetworkStatusProvider } from '../src/adapters/network/index.js';

describe('Solid bindings', () => {
  let client: LocalFirstClient;
  let solidMock: SolidApi;

  beforeEach(async () => {
    client = new LocalFirstClient({
      local: new MockDB(),
      remote: new MemoryDemoRemoteAdapter(),
      network: new DefaultNetworkStatusProvider(),
      tables: ['items'],
    });
    await client.initialize();

    const createSignal = vi.fn(
      <T,>(initial: T): [() => T, (next: T) => void] => {
        let value = initial;
        return [
          () => value,
          (next: T) => {
            value = next;
          },
        ];
      },
    );

    solidMock = {
      createSignal: createSignal as unknown as SolidApi['createSignal'],
      onCleanup: vi.fn(),
    };
  });

  describe('createLiveQuery', () => {
    it('creates signals and registers cleanup', () => {
      const result = createLiveQuery(client, 'items', {}, solidMock);
      expect(solidMock.createSignal).toHaveBeenCalledTimes(3);
      expect(typeof result.data).toBe('function');
      expect(typeof result.loading).toBe('function');
      expect(typeof result.error).toBe('function');
      expect(typeof result.refresh).toBe('function');
      expect(typeof result.dispose).toBe('function');
      expect(solidMock.onCleanup).toHaveBeenCalledWith(expect.any(Function));
      result.dispose();
    });
  });

  describe('createSyncStatus', () => {
    it('creates status signal and registers cleanup', () => {
      const result = createSyncStatus(client, solidMock);
      expect(solidMock.createSignal).toHaveBeenCalledWith(
        expect.objectContaining({
          isOnline: true,
          isPushing: false,
          isPulling: false,
          pendingCount: 0,
        }),
      );
      expect(typeof result.status).toBe('function');
      expect(typeof result.dispose).toBe('function');
      expect(solidMock.onCleanup).toHaveBeenCalledWith(expect.any(Function));
      result.dispose();
    });
  });
});
