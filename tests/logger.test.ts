import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  SyncLogger,
  defaultLogger,
  createSyncLogger,
  formatSupabaseError,
  formatFirestoreError,
  formatConvexError,
} from '../src/utils/logger.js';

describe('SyncLogger', () => {
  let consoleSpy: any;

  beforeEach(() => {
    consoleSpy = {
      debug: vi.spyOn(console, 'debug').mockImplementation(() => {}),
      info: vi.spyOn(console, 'info').mockImplementation(() => {}),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(console, 'error').mockImplementation(() => {}),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('creates logger with default config', () => {
      const logger = new SyncLogger();
      expect(logger).toBeDefined();
    });

    it('creates logger with boolean config', () => {
      const logger = new SyncLogger(false);
      expect(logger).toBeDefined();
    });

    it('creates logger with config object', () => {
      const logger = new SyncLogger({ level: 'debug', enabled: true });
      expect(logger).toBeDefined();
    });

    it('creates logger with custom logger', () => {
      const customLogger = {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
      };
      const logger = new SyncLogger({ customLogger });
      expect(logger).toBeDefined();
    });
  });

  describe('setLevel', () => {
    it('sets log level', () => {
      const logger = new SyncLogger();
      logger.setLevel('debug');
      // Should now log debug messages
      logger.debug('test');
      expect(consoleSpy.debug).toHaveBeenCalledWith('[local-lite] test');
    });

    it('respects silent level', () => {
      const logger = new SyncLogger();
      logger.setLevel('silent');
      logger.debug('test');
      logger.info('test');
      logger.warn('test');
      logger.error('test');
      expect(consoleSpy.debug).not.toHaveBeenCalled();
      expect(consoleSpy.info).not.toHaveBeenCalled();
      expect(consoleSpy.warn).not.toHaveBeenCalled();
      expect(consoleSpy.error).not.toHaveBeenCalled();
    });
  });

  describe('setEnabled', () => {
    it('disables logging when set to false', () => {
      const logger = new SyncLogger({ enabled: true });
      logger.setEnabled(false);
      logger.info('test');
      expect(consoleSpy.info).not.toHaveBeenCalled();
    });

    it('enables logging when set to true', () => {
      const logger = new SyncLogger({ enabled: false });
      logger.setEnabled(true);
      logger.info('test');
      expect(consoleSpy.info).toHaveBeenCalledWith('[local-lite] test');
    });
  });

  describe('setCustomLogger', () => {
    it('uses custom logger methods', () => {
      const customLogger = {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
      };
      const logger = new SyncLogger();
      logger.setCustomLogger(customLogger);
      logger.info('test');
      expect(customLogger.info).toHaveBeenCalledWith('test');
      expect(consoleSpy.info).not.toHaveBeenCalled();
    });
  });

  describe('log levels', () => {
    it('logs debug at debug level', () => {
      const logger = new SyncLogger({ level: 'debug' });
      logger.debug('debug message');
      expect(consoleSpy.debug).toHaveBeenCalledWith(
        '[local-lite] debug message',
      );
    });

    it('does not log debug at info level', () => {
      const logger = new SyncLogger({ level: 'info' });
      logger.debug('debug message');
      expect(consoleSpy.debug).not.toHaveBeenCalled();
    });

    it('logs info at info level', () => {
      const logger = new SyncLogger({ level: 'info' });
      logger.info('info message');
      expect(consoleSpy.info).toHaveBeenCalledWith('[local-lite] info message');
    });

    it('logs warn at warn level', () => {
      const logger = new SyncLogger({ level: 'warn' });
      logger.warn('warn message');
      expect(consoleSpy.warn).toHaveBeenCalledWith('[local-lite] warn message');
    });

    it('logs error at error level', () => {
      const logger = new SyncLogger({ level: 'error' });
      logger.error('error message');
      expect(consoleSpy.error).toHaveBeenCalledWith(
        '[local-lite] error message',
      );
    });

    it('logs with additional arguments', () => {
      const logger = new SyncLogger({ level: 'debug' });
      logger.debug('message', { foo: 'bar' }, 123);
      expect(consoleSpy.debug).toHaveBeenCalledWith(
        '[local-lite] message',
        { foo: 'bar' },
        123,
      );
    });
  });

  describe('network error handling', () => {
    it('downgrades network errors to warn', () => {
      const logger = new SyncLogger({ level: 'warn' });
      logger.error('Network Offline: connection failed');
      expect(consoleSpy.warn).toHaveBeenCalledWith(
        '[local-lite] Network Offline: connection failed',
      );
      expect(consoleSpy.error).not.toHaveBeenCalled();
    });

    it('downgrades failed to reach errors to warn', () => {
      const logger = new SyncLogger({ level: 'warn' });
      logger.error('Failed to reach server');
      expect(consoleSpy.warn).toHaveBeenCalledWith(
        '[local-lite] Failed to reach server',
      );
      expect(consoleSpy.error).not.toHaveBeenCalled();
    });
  });
});

describe('createSyncLogger', () => {
  it('returns same instance if SyncLogger provided', () => {
    const logger = new SyncLogger();
    const result = createSyncLogger(logger);
    expect(result).toBe(logger);
  });

  it('creates new logger with boolean config', () => {
    const result = createSyncLogger(true, 'debug');
    expect(result).toBeInstanceOf(SyncLogger);
  });

  it('creates new logger with custom logger config', () => {
    const customLogger = { info: vi.fn() };
    const result = createSyncLogger(customLogger, 'info');
    expect(result).toBeInstanceOf(SyncLogger);
  });

  it('returns default logger when no args', () => {
    const result = createSyncLogger();
    expect(result).toBe(defaultLogger);
  });

  it('returns new logger with logLevel when no logger', () => {
    const result = createSyncLogger(undefined, 'debug');
    expect(result).toBeInstanceOf(SyncLogger);
    expect(result).not.toBe(defaultLogger);
  });
});

describe('formatSupabaseError', () => {
  it('handles RLS permission denied', () => {
    const error = { code: '42501', message: 'row-level security policy' };
    const result = formatSupabaseError(error, {
      table: 'users',
      operation: 'insert',
    });
    expect(result).toContain('RLS Permission Denied');
    expect(result).toContain('users');
  });

  it('handles not null violation', () => {
    const error = { code: '23502', details: 'column "email" is null' };
    const result = formatSupabaseError(error, {
      table: 'users',
      operation: 'insert',
    });
    expect(result).toContain('Missing Required Column');
    expect(result).toContain('email');
  });

  it('handles unique violation', () => {
    const error = { code: '23505', details: 'duplicate key' };
    const result = formatSupabaseError(error, {
      table: 'users',
      operation: 'insert',
    });
    expect(result).toContain('Duplicate Key');
  });

  it('handles foreign key violation', () => {
    const error = { code: '23503', details: 'foreign key violation' };
    const result = formatSupabaseError(error, {
      table: 'orders',
      operation: 'insert',
    });
    expect(result).toContain('Foreign Key Missing');
  });

  it('handles JWT expired', () => {
    const error = { code: 'PGRST301', message: 'JWT expired' };
    const result = formatSupabaseError(error, { table: 'users' });
    expect(result).toContain('Session Expired');
  });

  it('handles network errors', () => {
    const error = { message: 'fetch failed' };
    const result = formatSupabaseError(error, { table: 'users' });
    expect(result).toContain('Network Offline');
  });

  it('handles unknown errors', () => {
    const error = { code: 'XXXX', message: 'unknown error' };
    const result = formatSupabaseError(error, {
      table: 'users',
      operation: 'select',
    });
    expect(result).toContain('Supabase error');
    expect(result).toContain('XXXX');
  });

  it('handles null error', () => {
    const result = formatSupabaseError(null);
    expect(result).toBe('Unknown Supabase error');
  });
});

describe('formatFirestoreError', () => {
  it('handles permission denied', () => {
    const error = {
      code: 'permission-denied',
      message: 'insufficient permissions',
    };
    const result = formatFirestoreError(error, {
      collection: 'users',
      operation: 'read',
    });
    expect(result).toContain('Permission Denied');
    expect(result).toContain('users');
  });

  it('handles unauthenticated', () => {
    const error = { code: 'unauthenticated' };
    const result = formatFirestoreError(error, { collection: 'users' });
    expect(result).toContain('Unauthenticated');
  });

  it('handles unavailable/network', () => {
    const error = { code: 'unavailable', message: 'network error' };
    const result = formatFirestoreError(error, { collection: 'users' });
    expect(result).toContain('Firestore Offline');
  });

  it('handles unknown errors', () => {
    const error = { code: 'unknown', message: 'unknown error' };
    const result = formatFirestoreError(error, {
      collection: 'users',
      operation: 'write',
    });
    expect(result).toContain('Firestore error');
  });

  it('handles null error', () => {
    const result = formatFirestoreError(null);
    expect(result).toBe('Unknown Firestore error');
  });
});

describe('formatConvexError', () => {
  it('handles unauthorized', () => {
    const error = { message: 'unauthorized request' };
    const result = formatConvexError(error, {
      table: 'users',
      operation: 'read',
    });
    expect(result).toContain('Convex Permission Denied');
  });

  it('handles unauthenticated', () => {
    const error = { message: 'unauthenticated' };
    const result = formatConvexError(error, { table: 'users' });
    expect(result).toContain('Convex Permission Denied');
  });

  it('handles network errors', () => {
    const error = { message: 'failed to fetch' };
    const result = formatConvexError(error, { table: 'users' });
    expect(result).toContain('Convex Offline');
  });

  it('handles unknown errors', () => {
    const error = { message: 'unknown error' };
    const result = formatConvexError(error, {
      table: 'users',
      operation: 'write',
    });
    expect(result).toContain('Convex error');
  });

  it('handles null error', () => {
    const result = formatConvexError(null);
    expect(result).toBe('Unknown Convex error');
  });
});
