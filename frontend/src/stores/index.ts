// src/stores/index.ts
// Zustand global state — auth + wallet.
// Uses zustand/middleware `persist` so the user stays logged in across page refreshes.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi, profileApi, walletApi } from '../services/api';

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  username: string;
  role: 'PLAYER' | 'ADMIN';
  avatar: string | null;
  createdAt?: string;
}

export interface WalletState {
  balance: string;
  totalWon: string;
  totalWagered: string;
  lastDailyBonus: string | null;
}

// ─────────────────────────────────────────────
// AUTH STORE
// Persists user + tokens in localStorage via `persist` middleware.
// Token is automatically attached to requests by the Axios interceptor.
// ─────────────────────────────────────────────

interface AuthStore {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  googleLogin: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const { data } = await authApi.login({ email, password });
          // Backend returns: { success, data: { user, tokens: { accessToken, refreshToken } } }
          const { user, tokens } = data.data as { user: User; tokens: { accessToken: string; refreshToken: string } };
          localStorage.setItem('accessToken', tokens.accessToken);
          localStorage.setItem('refreshToken', tokens.refreshToken);
          set({ user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, isAuthenticated: true });
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (email, username, password) => {
        set({ isLoading: true });
        try {
          const { data } = await authApi.register({ email, username, password });
          const { user, tokens } = data.data as { user: User; tokens: { accessToken: string; refreshToken: string } };
          localStorage.setItem('accessToken', tokens.accessToken);
          localStorage.setItem('refreshToken', tokens.refreshToken);
          set({ user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, isAuthenticated: true });
        } finally {
          set({ isLoading: false });
        }
      },

      googleLogin: async (idToken) => {
        set({ isLoading: true });
        try {
          const { data } = await authApi.googleLogin(idToken);
          const { user, tokens } = data.data as { user: User; tokens: { accessToken: string; refreshToken: string } };
          localStorage.setItem('accessToken', tokens.accessToken);
          localStorage.setItem('refreshToken', tokens.refreshToken);
          set({ user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, isAuthenticated: true });
        } finally {
          set({ isLoading: false });
        }
      },

      logout: async () => {
        const { refreshToken } = get();
        if (refreshToken) {
          await authApi.logout(refreshToken).catch(() => {});
        }
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      // Called on app mount to verify persisted token is still valid
      checkAuth: async () => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
          set({ isLoading: false, isAuthenticated: false });
          return;
        }
        set({ isLoading: true });
        try {
          const { data } = await profileApi.getMe();
          set({ user: data.data as User, isAuthenticated: true });
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
        } finally {
          set({ isLoading: false });
        }
      },

      updateUser: (partial) => {
        const current = get().user;
        if (current) set({ user: { ...current, ...partial } });
      },
    }),
    {
      name: 'casino-auth',
      // Only persist these fields — don't persist isLoading etc.
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// ─────────────────────────────────────────────
// WALLET STORE
// Fetched fresh from the API — not persisted (always up to date).
// ─────────────────────────────────────────────

interface WalletStore extends WalletState {
  isLoading: boolean;
  fetchWallet: () => Promise<void>;
  claimDailyBonus: () => Promise<{ alreadyClaimed: boolean; coinsAwarded?: number }>;
  updateBalance: (newBalance: string) => void;
}

export const useWalletStore = create<WalletStore>()((set) => ({
  balance: '0',
  totalWon: '0',
  totalWagered: '0',
  lastDailyBonus: null,
  isLoading: false,

  fetchWallet: async () => {
    set({ isLoading: true });
    try {
      const { data } = await walletApi.getWallet();
      const w = data.data as WalletState;
      set({
        balance: w.balance,
        totalWon: w.totalWon,
        totalWagered: w.totalWagered,
        lastDailyBonus: w.lastDailyBonus,
      });
    } finally {
      set({ isLoading: false });
    }
  },

  claimDailyBonus: async () => {
    const { data } = await walletApi.claimDailyBonus();
    const result = data.data as { alreadyClaimed: boolean; coinsAwarded?: number; newBalance?: string };
    if (!result.alreadyClaimed && result.newBalance) {
      set({ balance: result.newBalance });
    }
    return result;
  },

  updateBalance: (newBalance) => set({ balance: newBalance }),
}));
