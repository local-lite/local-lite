import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DefaultNetworkStatusProvider } from '../src/adapters/network/index.js';

describe('DefaultNetworkStatusProvider', () => {
  let provider: DefaultNetworkStatusProvider;

  afterEach(() => {
    provider.destroy();
  });

  it('initializes with default online status', () => {
    provider = new DefaultNetworkStatusProvider();
    expect(provider.isOnline()).toBe(true);
  });

  it('initializes with custom online status', () => {
    provider = new DefaultNetworkStatusProvider(false);
    expect(provider.isOnline()).toBe(false);
  });

  it('allows setting online status manually', () => {
    provider = new DefaultNetworkStatusProvider(true);
    provider.setOnline(false);
    expect(provider.isOnline()).toBe(false);
    provider.setOnline(true);
    expect(provider.isOnline()).toBe(true);
  });

  it('notifies subscribers when status changes', () => {
    provider = new DefaultNetworkStatusProvider(true);
    const callback = vi.fn();
    const unsubscribe = provider.subscribe(callback);

    provider.setOnline(false);
    expect(callback).toHaveBeenCalledWith(false);
    expect(callback).toHaveBeenCalledTimes(1);

    provider.setOnline(true);
    expect(callback).toHaveBeenCalledWith(true);
    expect(callback).toHaveBeenCalledTimes(2);

    // Calling with same value should not notify
    provider.setOnline(true);
    expect(callback).toHaveBeenCalledTimes(2);

    unsubscribe();
    provider.setOnline(false);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('allows multiple subscribers', () => {
    provider = new DefaultNetworkStatusProvider(true);
    const callback1 = vi.fn();
    const callback2 = vi.fn();

    provider.subscribe(callback1);
    provider.subscribe(callback2);

    provider.setOnline(false);
    expect(callback1).toHaveBeenCalledWith(false);
    expect(callback2).toHaveBeenCalledWith(false);
  });

  it('cleanup removes all listeners', () => {
    provider = new DefaultNetworkStatusProvider(true);
    const callback = vi.fn();
    provider.subscribe(callback);

    provider.destroy();
    provider.setOnline(false);
    expect(callback).not.toHaveBeenCalled();
  });

  it('setOnline does nothing when status is unchanged', () => {
    provider = new DefaultNetworkStatusProvider(true);
    const callback = vi.fn();
    provider.subscribe(callback);

    // Set to same value
    provider.setOnline(true);
    expect(callback).not.toHaveBeenCalled();
  });
});
