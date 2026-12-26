'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, api } from '../api/client';
import type { PermissionState, RenterOtpRequestedResponse, UserResponse } from '../api/types';

type Status = 'loading' | 'anonymous' | 'authenticated';

type AuthContextValue = {
  status: Status;
  user: UserResponse | null;
  permissions: ReadonlySet<string>;
  has: (code: string) => boolean;
  login: (email: string, password: string) => Promise<void>;
  requestRenterOtp: (email: string) => Promise<RenterOtpRequestedResponse>;
  loginWithOtp: (email: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const EMPTY_PERMISSIONS: ReadonlySet<string> = new Set<string>();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<UserResponse | null>(null);
  const [permissions, setPermissions] = useState<ReadonlySet<string>>(EMPTY_PERMISSIONS);

  const reset = useCallback(() => {
    setUser(null);
    setPermissions(EMPTY_PERMISSIONS);
    setStatus('anonymous');
  }, []);

  const loadSession = useCallback(async () => {
    const [me, permissionStates] = await Promise.all([
      api<UserResponse>('/api/auth/me'),
      api<PermissionState[]>('/api/auth/me/permissions'),
    ]);

    setUser(me);
    setPermissions(
      new Set(permissionStates.filter((state) => state.hasPermission).map((state) => state.name)),
    );
    setStatus('authenticated');
  }, []);

  useEffect(() => {
    // Dọn token cũ từ thời còn lưu localStorage; từ giờ token nằm trong cookie HttpOnly.
    window.localStorage.removeItem('kasio.access');
    window.localStorage.removeItem('kasio.refresh');

    const restore = async () => {
      try {
        await loadSession();
      } catch (error) {
        // Chỉ đăng xuất khi phiên thực sự hết hiệu lực (401). Lỗi mạng/API tạm thời
        // khi quay lại bằng nút Back được thử lại một lần trước khi kết luận.
        if (error instanceof ApiError && error.status === 401) {
          reset();
          return;
        }

        const delay = Promise.withResolvers<void>();
        window.setTimeout(delay.resolve, 700);
        await delay.promise;

        try {
          await loadSession();
        } catch {
          reset();
        }
      }
    };

    void restore();
  }, [loadSession, reset]);

  useEffect(() => {
    const onExpired = () => reset();

    window.addEventListener('kasio:session-expired', onExpired);
    return () => window.removeEventListener('kasio:session-expired', onExpired);
  }, [reset]);

  const login = useCallback(
    async (email: string, password: string) => {
      await api<void>(
        '/api/auth/login',
        { method: 'POST', body: JSON.stringify({ email, password }) },
        { auth: false },
      );
      await loadSession();
    },
    [loadSession],
  );

  const requestRenterOtp = useCallback(
    (email: string) =>
      api<RenterOtpRequestedResponse>(
        '/api/auth/renter/otp/request',
        { method: 'POST', body: JSON.stringify({ email }) },
        { auth: false },
      ),
    [],
  );

  const loginWithOtp = useCallback(
    async (email: string, code: string) => {
      await api<void>(
        '/api/auth/renter/otp/verify',
        { method: 'POST', body: JSON.stringify({ email, code }) },
        { auth: false },
      );
      await loadSession();
    },
    [loadSession],
  );

  const logout = useCallback(async () => {
    try {
      await api<void>('/api/auth/logout', { method: 'POST' }, { auth: false });
    } catch {
      // Phiên đã hỏng thì vẫn phải đưa UI về trạng thái chưa đăng nhập.
    }

    reset();
  }, [reset]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      permissions,
      has: (code: string) => permissions.has(code),
      login,
      requestRenterOtp,
      loginWithOtp,
      logout,
    }),
    [status, user, permissions, login, requestRenterOtp, loginWithOtp, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth phải nằm trong AuthProvider.');
  }

  return context;
}

export function homePathFor(user: UserResponse | null): string {
  if (user?.roleName === 'admin') {
    return '/admin/tenants';
  }

  if (user?.roleName === 'renter') {
    return '/renter/leases';
  }

  return '/owner';
}
