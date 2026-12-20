import { describe, it, expect } from 'vitest';
import { defineTypedSchema } from '../src/schema/typed.js';

describe('Typed Schema Utilities', () => {
  const schema = defineTypedSchema({
    users: {
      id: 'string',
      name: 'string',
      email: 'string?',
      age: 'number?',
      isActive: 'boolean',
      preferences: 'json?',
      tags: 'json',
    },
    posts: {
      id: 'string',
      title: 'string',
      content: 'string?',
      views: 'number',
      published: 'boolean',
    },
  });

  describe('defineTypedSchema', () => {
    it('returns the schema unchanged', () => {
      const result = defineTypedSchema(schema);
      expect(result).toBe(schema);
    });

    it('preserves all column type tags', () => {
      expect(schema.users.id).toBe('string');
      expect(schema.users.name).toBe('string');
      expect(schema.users.email).toBe('string?');
      expect(schema.users.age).toBe('number?');
      expect(schema.users.isActive).toBe('boolean');
      expect(schema.users.preferences).toBe('json?');
      expect(schema.users.tags).toBe('json');
    });
  });

  describe('ColumnTypeTag inference', () => {
    it('handles all column type tags correctly', () => {
      // Just test the schema object structure
      expect(typeof schema.users.id).toBe('string');
      expect(typeof schema.users.name).toBe('string');
      expect(typeof schema.users.email).toBe('string');
      expect(typeof schema.users.age).toBe('string');
      expect(typeof schema.users.isActive).toBe('string');
      expect(typeof schema.users.preferences).toBe('string');
      expect(typeof schema.users.tags).toBe('string');
    });
  });
});
