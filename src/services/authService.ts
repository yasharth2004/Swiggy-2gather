import { ASSETS } from '@/assets';
import { apiClient, shouldUseMockServices } from './apiClient';
import type { AuthBackendStatus, AuthService, AuthSession } from './contracts';
import type { User, UserRole } from '@/types';

const TOKEN_STORAGE_KEY = 'gather.auth.token.v1';
const USER_STORAGE_KEY = 'gather.auth.user.v1';
const DEFAULT_DEMO_TOKEN = 'demo-mock-token-aarav';

const AVATAR_BY_USER_ID: Record<string, string> = {
  'u-aarav': ASSETS.avatars.aarav,
  'u-ananya': ASSETS.avatars.ananya,
  'u-rahul': ASSETS.avatars.rahul,
  'u-kabir': ASSETS.avatars.kabir,
  'u-sneha': ASSETS.avatars.sneha,
};

const DEMO_USERS: User[] = [
  {
    id: 'u-aarav',
    name: 'Aarav Sharma',
    email: 'aarav.demo@gather.local',
    avatar: ASSETS.avatars.aarav,
    avatarUrl: ASSETS.avatars.aarav,
    label: 'Aarav — Admin (Host)',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    vibes: ['Live music', 'Affordable dining', 'Stand-up comedy', 'Rooftops'],
    role: 'admin',
  },
  {
    id: 'u-ananya',
    name: 'Ananya Rao',
    email: 'ananya.demo@gather.local',
    avatar: ASSETS.avatars.ananya,
    avatarUrl: ASSETS.avatars.ananya,
    label: 'Ananya — Member',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    vibes: ['Dinner', 'Cocktails', 'Acoustic sets'],
    role: 'customer',
  },
  {
    id: 'u-rahul',
    name: 'Rahul Verma',
    email: 'rahul.demo@gather.local',
    avatar: ASSETS.avatars.rahul,
    avatarUrl: ASSETS.avatars.rahul,
    label: 'Rahul — Member',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    vibes: ['Live indie', 'Craft beer', 'Rooftops'],
    role: 'customer',
  },
  {
    id: 'u-kabir',
    name: 'Kabir Mehta',
    email: 'kabir.demo@gather.local',
    avatar: ASSETS.avatars.kabir,
    avatarUrl: ASSETS.avatars.kabir,
    label: 'Kabir — Member',
    neighborhood: 'Koramangala',
    city: 'Bengaluru',
    vibes: ['Comedy', 'Brewpubs', 'Late-night eats'],
    role: 'customer',
  },
  {
    id: 'u-sneha',
    name: 'Sneha Nair',
    email: 'sneha.demo@gather.local',
    avatar: ASSETS.avatars.sneha,
    avatarUrl: ASSETS.avatars.sneha,
    label: 'Sneha — Member',
    neighborhood: 'HSR Layout',
    city: 'Bengaluru',
    vibes: ['Stand-up comedy', 'Acoustic sets', 'Tapas'],
    role: 'customer',
  },
];

function getFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function normalizeUser(raw: User): User {
  const localAvatar = AVATAR_BY_USER_ID[raw.id];
  const avatarUrl = raw.avatarUrl || raw.avatar || localAvatar || ASSETS.avatars.aarav;
  const label =
    raw.label ||
    `${getFirstName(raw.name)} — ${raw.role === 'admin' ? 'Admin (Host)' : 'Member'}`;

  return {
    ...raw,
    avatar: raw.avatar || avatarUrl,
    avatarUrl: localAvatar ?? avatarUrl,
    label,
    vibes: Array.isArray(raw.vibes) ? raw.vibes : [],
  };
}

function getStorage(kind: 'session' | 'local'): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return kind === 'session' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Persist the active session in sessionStorage so each browser tab can
 * stay logged in as a different demo persona for live WebSocket testing.
 */
function saveSessionToStorage(session: AuthSession | null): void {
  const sessionStore = getStorage('session');
  if (!sessionStore) return;
  try {
    if (!session) {
      sessionStore.removeItem(TOKEN_STORAGE_KEY);
      sessionStore.removeItem(USER_STORAGE_KEY);
    } else {
      sessionStore.setItem(TOKEN_STORAGE_KEY, session.accessToken);
      sessionStore.setItem(USER_STORAGE_KEY, JSON.stringify(session.user));
    }
  } catch {
    // Ignore storage quota issues
  }
}

function readSessionFromStore(store: Storage | null): AuthSession | null {
  if (!store) return null;
  try {
    const savedToken = store.getItem(TOKEN_STORAGE_KEY);
    const savedUserRaw = store.getItem(USER_STORAGE_KEY);
    if (savedToken && savedUserRaw) {
      const parsedUser = JSON.parse(savedUserRaw) as User;
      if (parsedUser?.id && parsedUser?.role) {
        return {
          user: normalizeUser(parsedUser),
          accessToken: savedToken,
          simulated: shouldUseMockServices(),
        };
      }
    }
    if (savedToken && !shouldUseMockServices()) {
      return {
        user: DEMO_USERS[0],
        accessToken: savedToken,
        simulated: false,
      };
    }
  } catch {
    // Fall through on malformed storage entry
  }
  return null;
}

/**
 * Load the initial session from sessionStorage first (per-tab isolation),
 * falling back to localStorage if sessionStorage is empty.
 */
function loadInitialSession(): AuthSession {
  const fromSession = readSessionFromStore(getStorage('session'));
  if (fromSession) return fromSession;

  const fromLocal = readSessionFromStore(getStorage('local'));
  if (fromLocal) return fromLocal;

  return {
    user: DEMO_USERS[0],
    accessToken: DEFAULT_DEMO_TOKEN,
    simulated: shouldUseMockServices(),
  };
}

let cachedDemoUsers: User[] = DEMO_USERS;
let currentSession: AuthSession | null = loadInitialSession();
let backendStatus: AuthBackendStatus = shouldUseMockServices() ? 'mock' : 'offline';
let pendingSessionPromise: Promise<unknown> | null = null;

const sessionListeners = new Set<(session: AuthSession | null) => void>();
const statusListeners = new Set<(status: AuthBackendStatus) => void>();

export function waitForPendingAuth(): Promise<unknown> {
  return pendingSessionPromise ?? Promise.resolve();
}

function setBackendStatus(next: AuthBackendStatus): void {
  if (backendStatus === next) return;
  backendStatus = next;
  statusListeners.forEach((listener) => listener(next));
}

function notifyListeners(next: AuthSession | null): void {
  currentSession = next;
  saveSessionToStorage(next);
  sessionListeners.forEach((listener) => listener(next));
}

apiClient.configureAuth({
  getAuthToken: () => currentSession?.accessToken ?? null,
  onUnauthorized: (error) => {
    // Clear stored token/session only on 401 (403 is valid auth lacking RBAC role)
    if (error.status === 401) {
      notifyListeners(null);
    }
  },
});

export function subscribeAuthSession(listener: (session: AuthSession | null) => void): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export function subscribeBackendStatus(listener: (status: AuthBackendStatus) => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

/**
 * Fetch the 5 seeded demo users from GET /api/v1/auth/demo-users.
 * Falls back to local mock users when VITE_USE_MOCK_SERVICES=true or unreachable.
 */
export async function getDemoUsers(): Promise<User[]> {
  if (shouldUseMockServices()) {
    setBackendStatus('mock');
    return cachedDemoUsers;
  }

  try {
    const users = await apiClient.get<User[]>('/auth/demo-users');
    if (Array.isArray(users) && users.length > 0) {
      cachedDemoUsers = users.map(normalizeUser);
      setBackendStatus('live');
      return cachedDemoUsers;
    }
  } catch {
    setBackendStatus('offline');
  }

  return cachedDemoUsers;
}

/**
 * Start a passwordless demo session via POST /api/v1/auth/session with { userId }.
 * Stores the active session in sessionStorage and notifies subscribers immediately.
 */
export async function loginAsDemoUser(userId: string): Promise<AuthSession> {
  const matched =
    cachedDemoUsers.find((item) => item.id === userId) ??
    DEMO_USERS.find((item) => item.id === userId) ??
    cachedDemoUsers[0];

  if (shouldUseMockServices()) {
    setBackendStatus('mock');
    const mockSession: AuthSession = {
      user: matched,
      accessToken: `demo-mock-token-${matched.id}`,
      simulated: true,
    };
    notifyListeners(mockSession);
    return mockSession;
  }

  const req = apiClient
    .post<{ token: string; user: User }>('/auth/session', { userId: matched.id })
    .then(async (response) => {
      setBackendStatus('live');
      const created: AuthSession = {
        user: normalizeUser(response.user),
        accessToken: response.token,
        simulated: false,
      };
      notifyListeners(created);

      // Reload /users/me with the new Bearer token to confirm live session wiring
      try {
        const verifiedUser = await apiClient.get<User>('/users/me');
        const verifiedSession: AuthSession = {
          user: normalizeUser(verifiedUser),
          accessToken: response.token,
          simulated: false,
        };
        notifyListeners(verifiedSession);
        return verifiedSession;
      } catch {
        return created;
      }
    });

  pendingSessionPromise = req;
  try {
    return await req;
  } catch (error) {
    setBackendStatus('offline');
    throw error;
  } finally {
    if (pendingSessionPromise === req) pendingSessionPromise = null;
  }
}

/**
 * AuthService supporting both mock demo mode and live backend REST API.
 */
export const authService: AuthService = {
  getCurrentSession(): AuthSession | null {
    return currentSession;
  },

  getCachedDemoUsers(): User[] {
    return cachedDemoUsers;
  },

  getDemoUsers,

  getBackendStatus(): AuthBackendStatus {
    return backendStatus;
  },

  loginAsDemoUser,

  async restoreSession(): Promise<AuthSession | null> {
    if (shouldUseMockServices()) {
      setBackendStatus('mock');
      return currentSession;
    }

    const existingToken = currentSession?.accessToken;
    const isMockToken = Boolean(existingToken?.startsWith('demo-mock-token-'));

    if (existingToken && !isMockToken) {
      try {
        const user = await apiClient.get<User>('/auth/me');
        setBackendStatus('live');
        const verified: AuthSession = {
          user: normalizeUser(user),
          accessToken: existingToken,
          simulated: false,
        };
        notifyListeners(verified);
        return verified;
      } catch {
        // Token invalid/expired; fall through to create a fresh demo session
      }
    }

    const targetUserId = currentSession?.user?.id ?? DEMO_USERS[0].id;
    try {
      return await loginAsDemoUser(targetUserId);
    } catch {
      const fallback: AuthSession = {
        user: currentSession?.user ?? DEMO_USERS[0],
        accessToken: currentSession?.accessToken ?? DEFAULT_DEMO_TOKEN,
        simulated: false,
      };
      notifyListeners(fallback);
      return fallback;
    }
  },

  switchDemoUser(userId: string): AuthSession {
    const user =
      cachedDemoUsers.find((item) => item.id === userId) ??
      DEMO_USERS.find((item) => item.id === userId) ??
      cachedDemoUsers[0];

    const optimistic: AuthSession = {
      user,
      accessToken: shouldUseMockServices()
        ? `demo-mock-token-${user.id}`
        : currentSession?.accessToken ?? `demo-mock-token-${user.id}`,
      simulated: shouldUseMockServices(),
    };
    notifyListeners(optimistic);

    if (!shouldUseMockServices()) {
      void loginAsDemoUser(user.id).catch(() => {
        // Keep optimistic local session if live backend is temporarily unreachable
      });
    }

    return optimistic;
  },

  switchRole(role: UserRole): AuthSession {
    if (!shouldUseMockServices()) {
      const matchingUser =
        cachedDemoUsers.find((item) => item.role === role) ??
        DEMO_USERS.find((item) => item.role === role) ??
        DEMO_USERS[0];
      return this.switchDemoUser(matchingUser.id);
    }

    const base = currentSession?.user ?? DEMO_USERS[0];
    const next: AuthSession = {
      user: { ...base, role },
      accessToken: currentSession?.accessToken ?? `demo-mock-token-${base.id}-${role}`,
      simulated: true,
    };
    notifyListeners(next);
    return next;
  },

  signOut(): void {
    const token = currentSession?.accessToken;
    notifyListeners(null);

    if (!shouldUseMockServices() && token && !token.startsWith('demo-mock-token-')) {
      void apiClient.post('/auth/logout').catch(() => {
        // Ignore logout errors during teardown
      });
    }
  },
};
