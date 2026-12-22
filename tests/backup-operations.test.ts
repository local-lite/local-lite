import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  resolveBackupDatabase,
  backupDatabase,
  restoreDatabase,
  BackupDatabase,
  BackupStorage,
} from '../src/backups/operations.js';

describe('Backup Operations', () => {
  const mockDb = {
    exportDatabase: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
    importDatabase: vi.fn().mockResolvedValue(undefined),
  } satisfies BackupDatabase;

  const mockStorage = {
    save: vi.fn().mockResolvedValue(undefined),
    read: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
    list: vi.fn().mockResolvedValue([]),
    delete: vi.fn().mockResolvedValue(undefined),
  } satisfies BackupStorage;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('resolveBackupDatabase', () => {
    it('returns database when it has exportDatabase and importDatabase', () => {
      const result = resolveBackupDatabase(mockDb);
      expect(result).toBe(mockDb);
    });

    it('returns db property when target wraps a database', () => {
      const wrapped = { db: mockDb };
      const result = resolveBackupDatabase(wrapped);
      expect(result).toBe(mockDb);
    });

    it('throws when target is null', () => {
      expect(() => resolveBackupDatabase(null)).toThrow(
        'A valid database or LocalFirstClient is required for backup.',
      );
    });

    it('throws when target lacks required methods', () => {
      expect(() => resolveBackupDatabase({})).toThrow(
        'Provided target does not implement BackupDatabase.',
      );
    });

    it('throws when target.db lacks required methods', () => {
      expect(() => resolveBackupDatabase({ db: {} })).toThrow(
        'Provided target does not implement BackupDatabase.',
      );
    });
  });

  describe('backupDatabase', () => {
    it('backs up database to storage', async () => {
      const fileName = await backupDatabase(mockDb, mockStorage);
      expect(mockDb.exportDatabase).toHaveBeenCalled();
      expect(mockStorage.save).toHaveBeenCalledWith(
        expect.any(String),
        new Uint8Array([1, 2, 3]),
      );
      expect(fileName).toMatch(/^local-lite-.*\.db$/);
    });

    it('uses custom fileName when provided', async () => {
      const fileName = await backupDatabase(mockDb, mockStorage, {
        fileName: 'custom.db',
      });
      expect(fileName).toBe('custom.db');
    });

    it('throws on empty database', async () => {
      mockDb.exportDatabase.mockResolvedValueOnce(new Uint8Array());
      await expect(backupDatabase(mockDb, mockStorage)).rejects.toThrow(
        'Cannot create a backup from an empty database.',
      );
    });

    it('throws on invalid fileName', async () => {
      await expect(
        backupDatabase(mockDb, mockStorage, { fileName: 'path/to/file.db' }),
      ).rejects.toThrow('Backup file name must be a single file name.');
    });

    it('calls pushLocalChanges when forceSync is true', async () => {
      const clientWithSync = {
        ...mockDb,
        syncWorker: { pushLocalChanges: vi.fn().mockResolvedValue(undefined) },
      };
      await backupDatabase(clientWithSync, mockStorage, { forceSync: true });
      expect(clientWithSync.syncWorker.pushLocalChanges).toHaveBeenCalled();
    });
  });

  describe('restoreDatabase', () => {
    it('restores database from storage', async () => {
      await restoreDatabase(mockDb, mockStorage, 'backup.db');
      expect(mockStorage.read).toHaveBeenCalledWith('backup.db');
      expect(mockDb.importDatabase).toHaveBeenCalledWith(
        new Uint8Array([1, 2, 3]),
      );
    });

    it('throws on invalid fileName', async () => {
      await expect(
        restoreDatabase(mockDb, mockStorage, 'path/to/file.db'),
      ).rejects.toThrow('Backup file name must be a single file name.');
    });

    it('throws on empty backup', async () => {
      mockStorage.read.mockResolvedValueOnce(new Uint8Array());
      await expect(
        restoreDatabase(mockDb, mockStorage, 'backup.db'),
      ).rejects.toThrow('Cannot restore an empty database backup.');
    });
  });
});
