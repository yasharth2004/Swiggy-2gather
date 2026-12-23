import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  authService,
  subscribeAuthSession,
  subscribeBackendStatus,
} from '@/services/authService';
import type { AuthBackendStatus, AuthSession } from '@/services/contracts';
import type { User, UserRole } from '@/types';

export type DemoRole = UserRole;

interface DemoRoleContextValue {
  role: DemoRole;
  user: User;
  demoUsers: User[];
  isAdmin: boolean;
  backendStatus: AuthBackendStatus;
  isSwitching: boolean;
  setRole: (role: DemoRole) => void;
  switchUser: (userId: string) => void;
  loginAsDemoUser: (userId: string) => Promise<AuthSession>;
  refreshDemoUsers: () => Promise<User[]>;
  toggleRole: () => void;
}

const DemoRoleContext = createContext<DemoRoleContextValue | null>(null);

/**
 * Auth & role context backed by authService (REST session in live mode, demo users in mock mode).
 * Real authorization RBAC is enforced server-side by the backend API.
 */
export function DemoRoleProvider({ children }: { children: ReactNode }) {
  const initialSession = authService.getCurrentSession();
  const [demoUsers, setDemoUsers] = useState<User[]>(() => authService.getCachedDemoUsers());
  const [user, setUser] = useState<User>(initialSession?.user ?? demoUsers[0]);
  const [backendStatus, setBackendStatus] = useState<AuthBackendStatus>(() =>
    authService.getBackendStatus()
  );
  const [isSwitching, setIsSwitching] = useState(false);

  const refreshDemoUsers = useCallback(async () => {
    const users = await authService.getDemoUsers();
    setDemoUsers(users);
    setBackendStatus(authService.getBackendStatus());
    return users;
  }, []);

  useEffect(() => {
    const unsubscribeSession = subscribeAuthSession((session) => {
      if (session?.user) {
        setUser(session.user);
      }
    });
    const unsubscribeStatus = subscribeBackendStatus((status) => {
      setBackendStatus(status);
    });

    void refreshDemoUsers();
    void authService.restoreSession().then((session) => {
      if (session?.user) {
        setUser(session.user);
      }
      setBackendStatus(authService.getBackendStatus());
    });

    return () => {
      unsubscribeSession();
      unsubscribeStatus();
    };
  }, [refreshDemoUsers]);

  const handleLoginAsDemoUser = useCallback(async (userId: string): Promise<AuthSession> => {
    setIsSwitching(true);
    try {
      const session = await authService.loginAsDemoUser(userId);
      setUser(session.user);
      setBackendStatus(authService.getBackendStatus());
      return session;
    } finally {
      setIsSwitching(false);
    }
  }, []);

  const value = useMemo<DemoRoleContextValue>(
    () => ({
      role: user.role,
      user,
      demoUsers,
      isAdmin: user.role === 'admin',
      backendStatus,
      isSwitching,
      setRole: (role: DemoRole) => {
        const next = authService.switchRole(role);
        setUser(next.user);
      },
      switchUser: (userId: string) => {
        const next = authService.switchDemoUser(userId);
        setUser(next.user);
      },
      loginAsDemoUser: handleLoginAsDemoUser,
      refreshDemoUsers,
      toggleRole: () => {
        const nextRole: DemoRole = user.role === 'admin' ? 'customer' : 'admin';
        const next = authService.switchRole(nextRole);
        setUser(next.user);
      },
    }),
    [user, demoUsers, backendStatus, isSwitching, handleLoginAsDemoUser, refreshDemoUsers]
  );

  return <DemoRoleContext.Provider value={value}>{children}</DemoRoleContext.Provider>;
}

export function useDemoRole(): DemoRoleContextValue {
  const context = useContext(DemoRoleContext);
  if (!context) {
    throw new Error('useDemoRole must be used within a DemoRoleProvider');
  }
  return context;
}
