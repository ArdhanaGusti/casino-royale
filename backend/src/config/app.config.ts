// src/config/app.config.ts
// Central configuration — reads from environment variables
// All game settings can be overridden by AdminSettings in database

import dotenv from 'dotenv';
dotenv.config();

function requireEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const config = {
  app: {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: parseInt(process.env.PORT ?? '3001'),
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  },

  database: {
    url: requireEnv('DATABASE_URL'),
  },

  jwt: {
    secret: requireEnv('JWT_SECRET', 'change-me-in-production'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI ?? 'http://localhost:3001/api/auth/google/callback',
  },

  coins: {
    registrationBonus: parseInt(process.env.REGISTRATION_BONUS_COINS ?? '1000'),
    dailyBonus: parseInt(process.env.DAILY_BONUS_COINS ?? '100'),
    minBet: parseInt(process.env.MIN_BET_AMOUNT ?? '10'),
    maxBet: parseInt(process.env.MAX_BET_AMOUNT ?? '10000'),
  },

  // ─────────────────────────────────────────
  // DEFAULT GAME SETTINGS
  // These are used when database overrides are not configured.
  // Admin panel writes to AdminSettings table which takes priority.
  // ─────────────────────────────────────────
  games: {
    slotMachine: {
      // RTP = Return To Player (portion of wagered coins returned over time)
      // 0.92 means for every 100 coins bet, 92 are returned on average
      rtp: parseFloat(process.env.SLOT_RTP ?? '0.92'),
      // WIN_RATE = chance of winning any given spin (0.0–1.0)
      // 0.30 = 30% chance of winning each spin
      winRate: parseFloat(process.env.SLOT_WIN_RATE ?? '0.30'),
    },
    diceRoll: {
      rtp: parseFloat(process.env.DICE_RTP ?? '0.95'),
      // 0.48 = 48% chance of rolling your number
      winRate: parseFloat(process.env.DICE_WIN_RATE ?? '0.48'),
    },
    coinFlip: {
      rtp: parseFloat(process.env.COINFLIP_RTP ?? '0.97'),
      // 0.47 = slightly below 50% to maintain house edge
      winRate: parseFloat(process.env.COINFLIP_WIN_RATE ?? '0.47'),
    },
    roulette: {
      rtp: parseFloat(process.env.ROULETTE_RTP ?? '0.973'),
    },
  },

  security: {
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '12'),
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '900000'),
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS ?? '100'),
  },
} as const;
