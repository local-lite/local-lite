import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LocalLiteConfig } from '../src/config/types.js';
import { resolveRemoteAdapter } from '../src/config/resolve-remote.js';
import {
  NoopRemoteAdapter,
  MemoryDemoRemoteAdapter,
} from '../src/adapters/remote/demo.js';
import { RemoteDBAdapter } from '../src/adapters/remote/index.js';

describe('resolveRemoteAdapter', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('throws error when no remote adapter is configured', async () => {
    const config: LocalLiteConfig = {
      localOnly: false,
      inMemoryRemote: false,
    };

    await expect(resolveRemoteAdapter(config)).rejects.toThrow(
      'No remote adapter configured',
    );
  });

  it('returns NoopRemoteAdapter for localOnly mode', async () => {
    const config: LocalLiteConfig = {
      localOnly: true,
      tables: ['test'],
    };

    const adapter = await resolveRemoteAdapter(config);
    expect(adapter).toBeInstanceOf(NoopRemoteAdapter);
  });

  it('returns MemoryDemoRemoteAdapter for inMemoryRemote mode', async () => {
    const config: LocalLiteConfig = {
      inMemoryRemote: true,
      tables: ['test'],
    };

    const adapter = await resolveRemoteAdapter(config);
    expect(adapter).toBeInstanceOf(MemoryDemoRemoteAdapter);
  });

  it('returns explicit custom remote adapter when provided', async () => {
    const customAdapter = {} as RemoteDBAdapter;
    const config: LocalLiteConfig = {
      remote: customAdapter,
      tables: ['test'],
    };

    const adapter = await resolveRemoteAdapter(config);
    expect(adapter).toBe(customAdapter);
  });

  it('returns NoopRemoteAdapter when localOnly takes precedence over inMemoryRemote', async () => {
    const config: LocalLiteConfig = {
      localOnly: true,
      inMemoryRemote: true,
      tables: ['test'],
    };

    const adapter = await resolveRemoteAdapter(config);
    expect(adapter).toBeInstanceOf(NoopRemoteAdapter);
  });

  it('throws error when both localOnly and inMemoryRemote are false and no other config', async () => {
    const config: LocalLiteConfig = {
      localOnly: false,
      inMemoryRemote: false,
      tables: ['test'],
    };

    await expect(resolveRemoteAdapter(config)).rejects.toThrow(
      'No remote adapter configured',
    );
  });
});
