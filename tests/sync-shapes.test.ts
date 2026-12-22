import { describe, it, expect } from 'vitest';
import {
  parseDurationMs,
  matchesSyncShape,
  SyncShapeManager,
  type SyncShape,
} from '../src/core/sync-shapes.js';
import type { DeltaChanges } from '../src/core/types.js';

type DurationInput = Parameters<typeof parseDurationMs>[0];

describe('Sync Shapes', () => {
  describe('parseDurationMs', () => {
    it('parses milliseconds', () => {
      expect(parseDurationMs(100)).toBe(100);
      expect(parseDurationMs(0)).toBe(0);
    });

    it('parses seconds', () => {
      expect(parseDurationMs('30s')).toBe(30_000);
      expect(parseDurationMs('1s')).toBe(1000);
    });

    it('parses minutes', () => {
      expect(parseDurationMs('5m')).toBe(5 * 60_000);
      expect(parseDurationMs('1m')).toBe(60_000);
    });

    it('parses hours', () => {
      expect(parseDurationMs('2h')).toBe(2 * 3_600_000);
      expect(parseDurationMs('1h')).toBe(3_600_000);
    });

    it('parses days', () => {
      expect(parseDurationMs('7d')).toBe(7 * 86_400_000);
      expect(parseDurationMs('1d')).toBe(86_400_000);
    });

    it('parses weeks', () => {
      expect(parseDurationMs('2w')).toBe(2 * 7 * 86_400_000);
      expect(parseDurationMs('1w')).toBe(7 * 86_400_000);
    });

    it('parses years', () => {
      expect(parseDurationMs('1y')).toBe(365 * 86_400_000);
    });

    it('handles whitespace and case insensitivity', () => {
      expect(parseDurationMs('  30S  ' as DurationInput)).toBe(30_000);
      expect(parseDurationMs('2H' as DurationInput)).toBe(2 * 3_600_000);
    });

    it('throws on invalid format', () => {
      expect(() => parseDurationMs('invalid' as DurationInput)).toThrow(
        'Invalid duration',
      );
      expect(() => parseDurationMs('-5m')).toThrow('Invalid duration');
    });

    it('throws on negative numbers', () => {
      expect(() => parseDurationMs(-100)).toThrow('Invalid duration');
    });
  });

  describe('matchesSyncShape', () => {
    const shape: SyncShape = {
      table: 'items',
      maxAge: '1h',
      timestampColumn: 'updated_at',
      where: { active: true },
    };

    const now = 1_000_000_000_000;

    it('returns true for matching row within maxAge', () => {
      const row = {
        id: '1',
        updated_at: now - 30 * 60 * 1000, // 30 minutes ago
        active: true,
      };
      expect(matchesSyncShape(shape, row, now)).toBe(true);
    });

    it('returns false for row older than maxAge', () => {
      const row = {
        id: '1',
        updated_at: now - 2 * 60 * 60 * 1000, // 2 hours ago
        active: true,
      };
      expect(matchesSyncShape(shape, row, now)).toBe(false);
    });

    it('returns false when where filter does not match', () => {
      const row = {
        id: '1',
        updated_at: now - 30 * 60 * 1000,
        active: false,
      };
      expect(matchesSyncShape(shape, row, now)).toBe(false);
    });

    it('returns false for null/undefined row', () => {
      expect(matchesSyncShape(shape, null, now)).toBe(false);
      expect(matchesSyncShape(shape, undefined, now)).toBe(false);
    });

    it('works without maxAge', () => {
      const shapeNoAge: SyncShape = {
        table: 'items',
        where: { active: true },
      };
      const row = { id: '1', active: true };
      expect(matchesSyncShape(shapeNoAge, row, now)).toBe(true);
    });

    it('works without where filter', () => {
      const shapeNoWhere: SyncShape = {
        table: 'items',
        maxAge: '1h',
      };
      const row = { id: '1', updated_at: now - 30 * 60 * 1000 };
      expect(matchesSyncShape(shapeNoWhere, row, now)).toBe(true);
    });

    it('handles string timestamps', () => {
      const row = {
        id: '1',
        updated_at: new Date(now - 30 * 60 * 1000).toISOString(),
        active: true,
      };
      expect(matchesSyncShape(shape, row, now)).toBe(true);
    });
  });

  describe('SyncShapeManager', () => {
    it('creates manager with initial shapes', () => {
      const shapes: SyncShape[] = [
        { table: 'items', maxAge: '1h' },
        { table: 'notes', where: { active: true } },
      ];
      const manager = new SyncShapeManager(shapes);
      expect(manager.listShapes()).toHaveLength(2);
    });

    it('defines a new shape', () => {
      const manager = new SyncShapeManager();
      manager.defineShape({ table: 'tasks', maxAge: '1d' });
      expect(manager.getShape('tasks')).toEqual({
        table: 'tasks',
        maxAge: 86_400_000,
      });
    });

    it('throws on empty table name', () => {
      const manager = new SyncShapeManager();
      expect(() => manager.defineShape({ table: '', maxAge: '1h' })).toThrow(
        'SyncShape.table must be a non-empty string',
      );
    });

    it('removes a shape', () => {
      const manager = new SyncShapeManager([{ table: 'items', maxAge: '1h' }]);
      manager.removeShape('items');
      expect(manager.getShape('items')).toBeUndefined();
    });

    it('gets a shape by table name', () => {
      const manager = new SyncShapeManager([{ table: 'items', maxAge: '1h' }]);
      const shape = manager.getShape('items');
      expect(shape).toBeDefined();
      expect(shape?.table).toBe('items');
    });

    it('lists all shapes', () => {
      const shapes: SyncShape[] = [
        { table: 'items', maxAge: '1h' },
        { table: 'notes', maxAge: '2h' },
      ];
      const manager = new SyncShapeManager(shapes);
      const list = manager.listShapes();
      expect(list).toHaveLength(2);
      expect(list.map((s) => s.table).sort()).toEqual(['items', 'notes']);
    });

    describe('filterDeltas', () => {
      it('passes through deltas when no shapes defined', () => {
        const manager = new SyncShapeManager();
        const deltas: DeltaChanges = {
          timestamp: Date.now(),
          changes: [
            {
              tableName: 'items',
              rowId: '1',
              operation: 'INSERT',
              payload: { id: '1', name: 'test' },
            },
          ],
        };
        const filtered = manager.filterDeltas(deltas);
        expect(filtered.changes).toHaveLength(1);
        expect(filtered.changes[0].operation).toBe('INSERT');
      });

      it('always passes through DELETE operations', () => {
        const manager = new SyncShapeManager([
          { table: 'items', where: { active: true } },
        ]);
        const deltas: DeltaChanges = {
          timestamp: Date.now(),
          changes: [
            {
              tableName: 'items',
              rowId: '1',
              operation: 'DELETE',
              payload: null,
            },
          ],
        };
        const filtered = manager.filterDeltas(deltas);
        expect(filtered.changes[0].operation).toBe('DELETE');
      });

      it('filters out INSERT outside shape', () => {
        const manager = new SyncShapeManager([
          { table: 'items', where: { active: true } },
        ]);
        const deltas: DeltaChanges = {
          timestamp: Date.now(),
          changes: [
            {
              tableName: 'items',
              rowId: '1',
              operation: 'INSERT',
              payload: { id: '1', active: false },
            },
          ],
        };
        const filtered = manager.filterDeltas(deltas);
        expect(filtered.changes[0].operation).toBe('DELETE');
        expect(filtered.changes[0].payload).toBeNull();
      });

      it('passes INSERT inside shape', () => {
        const manager = new SyncShapeManager([
          { table: 'items', where: { active: true } },
        ]);
        const deltas: DeltaChanges = {
          timestamp: Date.now(),
          changes: [
            {
              tableName: 'items',
              rowId: '1',
              operation: 'INSERT',
              payload: { id: '1', active: true },
            },
          ],
        };
        const filtered = manager.filterDeltas(deltas);
        expect(filtered.changes[0].operation).toBe('INSERT');
      });

      it('filters out UPDATE outside shape', () => {
        const manager = new SyncShapeManager([
          { table: 'items', where: { active: true } },
        ]);
        const deltas: DeltaChanges = {
          timestamp: Date.now(),
          changes: [
            {
              tableName: 'items',
              rowId: '1',
              operation: 'UPDATE',
              payload: { id: '1', active: false },
            },
          ],
        };
        const filtered = manager.filterDeltas(deltas);
        expect(filtered.changes[0].operation).toBe('DELETE');
      });
    });
  });
});
