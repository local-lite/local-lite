import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock React hooks like in react-hooks-coverage.test.ts
const hookState = vi.hoisted(() => ({
  states: [] as unknown[],
  refs: [] as Array<{ current: unknown }>,
  cleanups: [] as Array<() => void>,
  cursor: { state: 0, ref: 0 },
}));

vi.mock('react', () => ({
  useState<T>(init: T | (() => T)) {
    const idx = hookState.cursor.state++;
    if (!(idx in hookState.states)) {
      hookState.states[idx] =
        typeof init === 'function' ? (init as () => T)() : init;
    }
    const setState = (next: T | ((prev: T) => T)) => {
      hookState.states[idx] =
        typeof next === 'function'
          ? (next as (prev: T) => T)(hookState.states[idx] as T)
          : next;
    };
    return [hookState.states[idx] as T, setState];
  },
  useRef<T>(init: T) {
    const idx = hookState.cursor.ref++;
    if (!(idx in hookState.refs)) {
      hookState.refs[idx] = { current: init };
    }
    return hookState.refs[idx] as { current: T };
  },
  useEffect(effect: () => void | (() => void)) {
    const cleanup = effect();
    if (typeof cleanup === 'function') {
      hookState.cleanups.push(cleanup);
    }
  },
  useCallback<T extends (...args: never[]) => unknown>(fn: T) {
    return fn;
  },
  useMemo<T>(fn: () => T) {
    return fn();
  },
}));

vi.resetModules();
const {
  useGoogleAuth,
  useMicrosoftAuth,
  useGitHubAuth,
  useAppleAuth,
  useLocalAuth,
} = await import('../src/react/auth.js');
import type { GoogleAuthClient } from '../src/auth/google.js';
import type { MicrosoftAuthClient } from '../src/auth/microsoft.js';
import type { GitHubAuthClient } from '../src/auth/github.js';
import type { AppleAuthClient } from '../src/auth/apple.js';
import type { LocalAuthEngine } from '../src/auth/local.js';

describe('React Auth Hooks', () => {
  const mockOAuthClient = {
    getUser: vi.fn().mockResolvedValue(null),
    onAuthStateChange: vi.fn(() => () => {}),
    signIn: vi.fn().mockResolvedValue(null),
    signOut: vi.fn().mockResolvedValue(undefined),
  };

  const mockSessionManager = {
    getActiveSession: vi.fn().mockResolvedValue(null),
  };

  const mockLocalAuthEngine = {
    getSessionManager: vi.fn(() => mockSessionManager),
    getCurrentUser: vi.fn().mockResolvedValue(null),
    signIn: vi.fn().mockResolvedValue({ user: null, session: null }),
    signUp: vi.fn().mockResolvedValue({ user: null, session: null }),
    signOut: vi.fn().mockResolvedValue(undefined),
    onAuthStateChange: vi.fn(() => () => {}),
  };

  function resetHooks() {
    for (const cleanup of hookState.cleanups.splice(0)) {
      cleanup();
    }
    hookState.states.length = 0;
    hookState.refs.length = 0;
    hookState.cursor.state = 0;
    hookState.cursor.ref = 0;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock implementations
    mockOAuthClient.getUser.mockResolvedValue(null);
    mockOAuthClient.onAuthStateChange.mockImplementation(() => () => {});
    mockOAuthClient.signIn.mockResolvedValue(null);
    mockOAuthClient.signOut.mockResolvedValue(undefined);

    mockSessionManager.getActiveSession.mockResolvedValue(null);
    mockLocalAuthEngine.getSessionManager.mockReturnValue(mockSessionManager);
    mockLocalAuthEngine.getCurrentUser.mockResolvedValue(null);
    mockLocalAuthEngine.signIn.mockResolvedValue({ user: null, session: null });
    mockLocalAuthEngine.signUp.mockResolvedValue({ user: null, session: null });
    mockLocalAuthEngine.signOut.mockResolvedValue(undefined);
    mockLocalAuthEngine.onAuthStateChange.mockImplementation(() => () => {});

    resetHooks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('useGoogleAuth', () => {
    it('returns initial state with null user', () => {
      const result = useGoogleAuth(null);
      expect(result.user).toBe(null);
      expect(result.isSignedIn).toBe(false);
      expect(result.loading).toBe(true);
      expect(result.error).toBeNull();
    });

    it('returns hook methods', () => {
      const result = useGoogleAuth(
        mockOAuthClient as unknown as GoogleAuthClient,
      );
      expect(typeof result.signIn).toBe('function');
      expect(typeof result.signOut).toBe('function');
      expect(typeof result.refetchUser).toBe('function');
    });
  });

  describe('useMicrosoftAuth', () => {
    it('returns initial state with null user', () => {
      const result = useMicrosoftAuth(null);
      expect(result.user).toBe(null);
      expect(result.isSignedIn).toBe(false);
      expect(result.loading).toBe(true);
      expect(result.error).toBeNull();
    });

    it('returns hook methods', () => {
      const result = useMicrosoftAuth(
        mockOAuthClient as unknown as MicrosoftAuthClient,
      );
      expect(typeof result.signIn).toBe('function');
      expect(typeof result.signOut).toBe('function');
      expect(typeof result.refetchUser).toBe('function');
    });
  });

  describe('useGitHubAuth', () => {
    it('returns initial state with null user', () => {
      const result = useGitHubAuth(null);
      expect(result.user).toBe(null);
      expect(result.isSignedIn).toBe(false);
      expect(result.loading).toBe(true);
      expect(result.error).toBeNull();
    });

    it('returns hook methods', () => {
      const result = useGitHubAuth(
        mockOAuthClient as unknown as GitHubAuthClient,
      );
      expect(typeof result.signIn).toBe('function');
      expect(typeof result.signOut).toBe('function');
      expect(typeof result.refetchUser).toBe('function');
    });
  });

  describe('useAppleAuth', () => {
    it('returns initial state with null user', () => {
      const result = useAppleAuth(null);
      expect(result.user).toBe(null);
      expect(result.isSignedIn).toBe(false);
      expect(result.loading).toBe(true);
      expect(result.error).toBeNull();
    });

    it('returns hook methods', () => {
      const result = useAppleAuth(
        mockOAuthClient as unknown as AppleAuthClient,
      );
      expect(typeof result.signIn).toBe('function');
      expect(typeof result.signOut).toBe('function');
      expect(typeof result.refetchUser).toBe('function');
    });
  });

  describe('useLocalAuth', () => {
    it('returns initial state with null user', () => {
      const result = useLocalAuth(null);
      expect(result.user).toBe(null);
      expect(result.session).toBeNull();
      expect(result.isSignedIn).toBe(false);
      expect(result.loading).toBe(true);
      expect(result.error).toBeNull();
    });

    it('returns hook methods', () => {
      const result = useLocalAuth(
        mockLocalAuthEngine as unknown as LocalAuthEngine,
      );
      expect(typeof result.signIn).toBe('function');
      expect(typeof result.signUp).toBe('function');
      expect(typeof result.signOut).toBe('function');
      expect(typeof result.refetchUser).toBe('function');
    });
  });
});
