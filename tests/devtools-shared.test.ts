import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getRN,
  getRNSafeArea,
  devtoolsBaseRNStyles,
} from '../src/devtools/shared.js';

describe('devtools shared utilities', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getRN', () => {
    it('returns undefined when react-native is not available', async () => {
      // Since we're in Node.js, react-native should not be available
      const rn = getRN();
      expect(rn).toBeUndefined();
    });

    it('caches the result', async () => {
      const rn1 = getRN();
      const rn2 = getRN();
      expect(rn1).toBe(rn2);
    });
  });

  describe('getRNSafeArea', () => {
    it('returns undefined when react-native-safe-area-context is not available', async () => {
      const safeArea = getRNSafeArea();
      expect(safeArea).toBeUndefined();
    });

    it('caches the result', async () => {
      const safeArea1 = getRNSafeArea();
      const safeArea2 = getRNSafeArea();
      expect(safeArea1).toBe(safeArea2);
    });
  });

  describe('devtoolsBaseRNStyles', () => {
    it('exports base RN styles object', () => {
      expect(devtoolsBaseRNStyles).toBeDefined();
      expect(typeof devtoolsBaseRNStyles).toBe('object');
    });

    it('has fullScreenSafe style', () => {
      expect(devtoolsBaseRNStyles.fullScreenSafe).toEqual({
        flex: 1,
        height: '100%',
      });
    });

    it('has topBar style', () => {
      expect(devtoolsBaseRNStyles.topBar).toEqual({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderBottomWidth: 1,
      });
    });

    it('has topBarTitle style', () => {
      expect(devtoolsBaseRNStyles.topBarTitle).toEqual({
        fontSize: 17,
        fontWeight: '700',
      });
    });

    it('has topBarSub style', () => {
      expect(devtoolsBaseRNStyles.topBarSub).toEqual({
        fontSize: 11,
        marginTop: 2,
      });
    });
  });
});
