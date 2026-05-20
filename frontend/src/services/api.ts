// src/services/api.ts
// Centralised Axios instance — all HTTP calls go through here.
// The interceptor automatically attaches the access token and
// silently refreshes it when a 401 is returned.

import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

// ─────────────────────────────────────────────
// AXIOS INSTANCE
// baseURL points at the backend (proxied by Vite in dev)
// ─────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
});

// ── Request interceptor: attach Bearer token ──
api.interceptors.request.use((cfg: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('accessToken');
  if (token && cfg.headers) {
    cfg.headers.Authorization = `Bearer ${token}`;
  }
  return cfg;
});

// ── Response interceptor: silent token refresh on 401 ──
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken });
          const { accessToken, refreshToken: newRefresh } = data.data;

          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefresh);

          if (original.headers) {
            original.headers.Authorization = `Bearer ${accessToken}`;
          }
          return api(original);
        } catch {
          // Refresh failed — clear tokens and redirect to login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      } else {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────
// TYPED API MODULES
// Each module maps to one backend route group.
// ─────────────────────────────────────────────

// ── Auth ──────────────────────────────────────
export const authApi = {
  register: (body: { email: string; username: string; password: string }) =>
    api.post('/auth/register', body),

  login: (body: { email: string; password: string }) =>
    api.post('/auth/login', body),

  googleLogin: (idToken: string) =>
    api.post('/auth/google', { idToken }),

  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),
};

// ── Profile ───────────────────────────────────
export const profileApi = {
  getMe: () =>
    api.get('/profile/me'),

  updateMe: (body: { username?: string; avatar?: string }) =>
    api.put('/profile/me', body),
};

// ── Wallet ────────────────────────────────────
export const walletApi = {
  getWallet: () =>
    api.get('/wallet'),

  claimDailyBonus: () =>
    api.post('/wallet/daily-bonus'),

  getTransactions: (page = 1, limit = 20) =>
    api.get('/wallet/transactions', { params: { page, limit } }),
};

// ── Games ─────────────────────────────────────
export const gameApi = {
  /** Slot machine — body: { betAmount: number } */
  playSlot: (betAmount: number) =>
    api.post('/games/slot', { betAmount }),

  /** Dice roll — body: { betAmount, playerChoice: 1–6 } */
  playDice: (betAmount: number, playerChoice: number) =>
    api.post('/games/dice', { betAmount, playerChoice }),

  /** Coin flip — body: { betAmount, playerChoice: "HEADS"|"TAILS" } */
  playCoinFlip: (betAmount: number, playerChoice: 'HEADS' | 'TAILS') =>
    api.post('/games/coinflip', { betAmount, playerChoice }),

  /**
   * Roulette — body: { betAmount, betType, betValue }
   * betType: "STRAIGHT"|"COLOR"|"PARITY"|"DOZEN"|"HALF"
   * betValue examples: "17", "RED", "ODD", "FIRST", "LOW"
   */
  playRoulette: (betAmount: number, betType: string, betValue: string) =>
    api.post('/games/roulette', { betAmount, betType, betValue }),

  getHistory: (page = 1, limit = 20) =>
    api.get('/games/history', { params: { page, limit } }),
};

// ── Admin ─────────────────────────────────────
export const adminApi = {
  getUsers: (page = 1, limit = 20) =>
    api.get('/admin/users', { params: { page, limit } }),

  banUser: (id: string, reason: string) =>
    api.post(`/admin/users/${id}/ban`, { reason }),

  unbanUser: (id: string) =>
    api.post(`/admin/users/${id}/unban`),

  adjustBalance: (id: string, amount: number, reason: string) =>
    api.post(`/admin/users/${id}/adjust-balance`, { amount, reason }),

  getSettings: () =>
    api.get('/admin/settings'),

  updateSetting: (key: string, value: string) =>
    api.put('/admin/settings', { key, value }),

  getTransactions: (page = 1, limit = 20) =>
    api.get('/admin/transactions', { params: { page, limit } }),
};

export default api;
