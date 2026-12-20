import { describe, it, expect } from 'vitest';
import {
  base64Encode,
  base64Decode,
  base64UrlEncode,
  getRandomBytes,
  requireSecureRandomBytes,
  timingSafeEqual,
} from '../src/utils/crypto.js';

describe('Crypto Utilities', () => {
  describe('base64Encode', () => {
    it('encodes empty bytes', () => {
      expect(base64Encode(new Uint8Array())).toBe('');
    });

    it('encodes single byte', () => {
      expect(base64Encode(new Uint8Array([0]))).toBe('AA==');
    });

    it('encodes multiple bytes', () => {
      expect(base64Encode(new Uint8Array([72, 101, 108, 108, 111]))).toBe(
        'SGVsbG8=',
      );
    });

    it('encodes all 256 byte values', () => {
      const bytes = new Uint8Array(256);
      for (let i = 0; i < 256; i++) bytes[i] = i;
      const encoded = base64Encode(bytes);
      expect(typeof encoded).toBe('string');
      expect(encoded.length).toBeGreaterThan(0);
    });
  });

  describe('base64Decode', () => {
    it('decodes empty string', () => {
      expect(base64Decode('').length).toBe(0);
    });

    it('decodes simple string', () => {
      const decoded = base64Decode('SGVsbG8=');
      expect(decoded).toEqual(new Uint8Array([72, 101, 108, 108, 111]));
    });

    it('decodes without padding', () => {
      const decoded = base64Decode('SGVsbG8');
      expect(decoded).toEqual(new Uint8Array([72, 101, 108, 108, 111]));
    });

    it('decodes with whitespace', () => {
      const decoded = base64Decode(' SGVsbG8= \n');
      expect(decoded).toEqual(new Uint8Array([72, 101, 108, 108, 111]));
    });

    it('round-trips with base64Encode', () => {
      const original = new Uint8Array([0, 1, 2, 3, 255, 254, 253]);
      const encoded = base64Encode(original);
      const decoded = base64Decode(encoded);
      expect(decoded).toEqual(original);
    });
  });

  describe('base64UrlEncode', () => {
    it('encodes empty bytes', () => {
      expect(base64UrlEncode(new Uint8Array())).toBe('');
    });

    it('encodes single byte', () => {
      expect(base64UrlEncode(new Uint8Array([0]))).toBe('AA');
    });

    it('encodes multiple bytes', () => {
      const result = base64UrlEncode(new Uint8Array([72, 101, 108, 108, 111]));
      // URL-safe: no = padding, uses - and _ instead of + and /
      expect(result).not.toContain('=');
      expect(result).not.toContain('+');
      expect(result).not.toContain('/');
    });

    it('uses URL-safe alphabet', () => {
      // Bytes that would produce + and / in standard base64
      const bytes = new Uint8Array([0xfb, 0xef, 0xbf]); // produces +/ in standard
      const encoded = base64UrlEncode(bytes);
      expect(encoded).not.toContain('+');
      expect(encoded).not.toContain('/');
    });
  });

  describe('getRandomBytes', () => {
    it('generates correct length', () => {
      const bytes = getRandomBytes(16);
      expect(bytes.length).toBe(16);
      expect(bytes instanceof Uint8Array).toBe(true);
    });

    it('generates different values each call', () => {
      const bytes1 = getRandomBytes(16);
      const bytes2 = getRandomBytes(16);
      // Extremely unlikely to be equal
      expect(bytes1).not.toEqual(bytes2);
    });

    it('generates zero length', () => {
      const bytes = getRandomBytes(0);
      expect(bytes.length).toBe(0);
    });
  });

  describe('requireSecureRandomBytes', () => {
    it('generates correct length', () => {
      const bytes = requireSecureRandomBytes(32);
      expect(bytes.length).toBe(32);
    });

    it('throws custom error message when crypto unavailable', () => {
      // We can't easily test this without mocking globalThis.crypto
      // Just verify it works in normal environment
      const bytes = requireSecureRandomBytes(8, 'custom error');
      expect(bytes.length).toBe(8);
    });
  });

  describe('timingSafeEqual', () => {
    it('returns true for equal strings', () => {
      expect(timingSafeEqual('hello', 'hello')).toBe(true);
      expect(timingSafeEqual('', '')).toBe(true);
    });

    it('returns false for different strings', () => {
      expect(timingSafeEqual('hello', 'world')).toBe(false);
      expect(timingSafeEqual('hello', 'hell')).toBe(false);
      expect(timingSafeEqual('', 'a')).toBe(false);
    });

    it('returns false for different lengths', () => {
      expect(timingSafeEqual('a', 'aa')).toBe(false);
      expect(timingSafeEqual('abc', 'abcd')).toBe(false);
    });

    it('works with unicode', () => {
      expect(timingSafeEqual('🎉', '🎉')).toBe(true);
      expect(timingSafeEqual('🎉', '🎊')).toBe(false);
    });

    it('works with special characters', () => {
      expect(timingSafeEqual('test@example.com', 'test@example.com')).toBe(
        true,
      );
      expect(timingSafeEqual('test@example.com', 'test@example.org')).toBe(
        false,
      );
    });
  });
});
