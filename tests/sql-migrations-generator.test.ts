import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  mapFieldTypeToSql,
  buildSqlTargetSchema,
  generateSqlMigration,
  loadSqlSchemaFromMigrations,
  type SchemaDictionary,
} from '../src/schema/sqlMigrations.js';

describe('SQL Schema Migrations Generator', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'local-lite-migrations-'));
  });

  afterEach(() => {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  });

  describe('mapFieldTypeToSql', () => {
    it('maps id column correctly across dialects', () => {
      expect(mapFieldTypeToSql('id', 'string', { dialect: 'sqlite' })).toEqual({
        sqlType: 'TEXT',
        nullable: false,
        defaultSql: null,
        primaryKey: true,
      });
      expect(
        mapFieldTypeToSql('id', 'string', { dialect: 'postgres' }),
      ).toEqual({
        sqlType: 'VARCHAR(128)',
        nullable: false,
        defaultSql: null,
        primaryKey: true,
      });
      expect(mapFieldTypeToSql('id', 'string', { dialect: 'mysql' })).toEqual({
        sqlType: 'VARCHAR(128)',
        nullable: false,
        defaultSql: null,
        primaryKey: true,
      });
    });

    it('maps deleted and updated_at correctly', () => {
      expect(
        mapFieldTypeToSql('deleted', 'boolean | null', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'INTEGER',
        nullable: false,
        defaultSql: '0',
      });
      expect(
        mapFieldTypeToSql('updated_at', 'number', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'INTEGER',
        nullable: false,
        defaultSql: '0',
      });
    });

    it('maps json and string[] columns correctly', () => {
      expect(
        mapFieldTypeToSql('tags', 'string[] | null', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'TEXT',
        nullable: true,
        defaultSql: null,
      });
      expect(
        mapFieldTypeToSql('meta', 'json', { dialect: 'postgres' }),
      ).toEqual({
        sqlType: 'JSONB',
        nullable: true,
        defaultSql: null,
      });
      expect(mapFieldTypeToSql('meta', 'json', { dialect: 'mysql' })).toEqual({
        sqlType: 'JSON',
        nullable: true,
        defaultSql: null,
      });
    });

    it('maps boolean columns correctly', () => {
      expect(
        mapFieldTypeToSql('active', 'boolean', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'INTEGER',
        nullable: false,
        defaultSql: '0',
      });
      expect(
        mapFieldTypeToSql('active', 'boolean | null', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'INTEGER',
        nullable: true,
        defaultSql: 'NULL',
      });
      expect(
        mapFieldTypeToSql('active', 'boolean', { dialect: 'postgres' }),
      ).toEqual({
        sqlType: 'BOOLEAN',
        nullable: false,
        defaultSql: 'FALSE',
      });
      expect(
        mapFieldTypeToSql('active', 'boolean', { dialect: 'mysql' }),
      ).toEqual({
        sqlType: 'TINYINT(1)',
        nullable: false,
        defaultSql: '0',
      });
    });

    it('maps number columns correctly', () => {
      expect(
        mapFieldTypeToSql('score', 'number', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'REAL',
        nullable: false,
        defaultSql: null,
      });
      expect(
        mapFieldTypeToSql('timestamp', 'number', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'INTEGER',
        nullable: false,
        defaultSql: null,
      });
      expect(
        mapFieldTypeToSql('score', 'number | null', { dialect: 'postgres' }),
      ).toEqual({
        sqlType: 'DOUBLE PRECISION',
        nullable: true,
        defaultSql: 'NULL',
      });
    });

    it('maps string and long text columns correctly', () => {
      expect(
        mapFieldTypeToSql('title', 'string', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'TEXT',
        nullable: false,
        defaultSql: null,
      });
      expect(
        mapFieldTypeToSql('content', 'string', { dialect: 'sqlite' }),
      ).toEqual({
        sqlType: 'TEXT',
        nullable: true,
        defaultSql: 'NULL',
      });
      expect(
        mapFieldTypeToSql('category_id', 'string', { dialect: 'mysql' }),
      ).toEqual({
        sqlType: 'VARCHAR(128)',
        nullable: false,
        defaultSql: null,
      });
    });
  });

  describe('buildSqlTargetSchema', () => {
    it('builds target schema state from dictionary', () => {
      const dictionary: SchemaDictionary = {
        todos: {
          id: 'string',
          title: 'string',
          completed: 'boolean',
        },
      };
      const state = buildSqlTargetSchema(dictionary, [], { dialect: 'sqlite' });
      expect(state.version).toBe(1);
      expect(state.tables['todos']).toBeDefined();
      expect(state.tables['todos'].columns['title']).toBeDefined();
      expect(state.tables['todos'].columns['updated_at']).toBeDefined();
      expect(state.tables['todos'].columns['deleted']).toBeDefined();
    });
  });

  describe('generateSqlMigration', () => {
    it('generates migration files and detects schema changes', () => {
      const dictionary: SchemaDictionary = {
        users: {
          id: 'string',
          name: 'string',
        },
      };

      const result = generateSqlMigration({
        dictionary,
        migrationsDir: tmpDir,
        dialect: 'sqlite',
        name: 'init_users',
      });

      expect(result.up.length).toBeGreaterThan(0);
      expect(result.migrationPath).toBeDefined();
      expect(fs.existsSync(result.migrationPath!)).toBe(true);

      // Load back schema from migrations
      const loaded = loadSqlSchemaFromMigrations(tmpDir);
      expect(loaded).not.toBeNull();
      expect(loaded?.tables['users']).toBeDefined();
    });

    it('supports dryRun without writing files', () => {
      const dictionary: SchemaDictionary = {
        items: {
          id: 'string',
          name: 'string',
        },
      };

      const result = generateSqlMigration({
        dictionary,
        migrationsDir: tmpDir,
        dialect: 'sqlite',
        dryRun: true,
      });

      expect(result.up.length).toBeGreaterThan(0);
      expect(result.migrationPath).toBeUndefined();
      const files = fs.readdirSync(tmpDir);
      expect(files).toHaveLength(0);
    });
  });
});
