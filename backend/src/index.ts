// src/index.ts
// Application bootstrap: wire together all layers via dependency injection

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { config } from './config/app.config';
import { prisma } from './infrastructure/database/prisma.client';

// Infrastructure (Repositories)
import { UserRepository } from './infrastructure/repositories/UserRepository';
import {
  WalletRepository,
  TransactionRepository,
  GameHistoryRepository,
  AdminSettingsRepository,
} from './infrastructure/repositories/repositories';

// Application (Use Cases)
import { AuthUseCases } from './application/usecases/AuthUseCases';
import { WalletUseCases } from './application/usecases/WalletUseCases';
import { GameUseCases } from './application/usecases/GameUseCases';
import { AdminUseCases } from './application/usecases/AdminUseCases';

// Presentation (Routes)
import { createRouter } from './presentation/routes/index';
import { errorHandler } from './presentation/middleware/error.middleware';

// ─────────────────────────────────────────
// DEPENDENCY INJECTION — wire it all together
// Each layer depends only on interfaces from the layer below.
// ─────────────────────────────────────────

// Repositories
const userRepo           = new UserRepository(prisma);
const walletRepo         = new WalletRepository(prisma);
const transactionRepo    = new TransactionRepository(prisma);
const gameHistoryRepo    = new GameHistoryRepository(prisma);
const adminSettingsRepo  = new AdminSettingsRepository(prisma);

// Use Cases
const authUseCases   = new AuthUseCases(userRepo, walletRepo, transactionRepo, prisma);
const walletUseCases = new WalletUseCases(walletRepo, transactionRepo);
const gameUseCases   = new GameUseCases(userRepo, walletRepo, transactionRepo, gameHistoryRepo, adminSettingsRepo);
const adminUseCases  = new AdminUseCases(userRepo, adminSettingsRepo, transactionRepo);

// ─────────────────────────────────────────
// EXPRESS APP SETUP
// ─────────────────────────────────────────

const app = express();

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false, // handled by frontend
}));

// CORS
app.use(cors({
  origin: config.app.frontendUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.security.rateLimitWindowMs,
  max: config.security.rateLimitMaxRequests,
  message: { success: false, error: { code: 'RATE_LIMIT', message: 'Too many requests' } },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Game-specific rate limiting (prevent rapid betting)
const gameLimiter = rateLimit({
  windowMs: 60 * 1000,   // 1 minute
  max: 60,               // 60 bets per minute max
  message: { success: false, error: { code: 'RATE_LIMIT', message: 'Slow down! Max 60 bets per minute.' } },
});
app.use('/api/games/', gameLimiter);

// Body parsing
app.use(express.json({ limit: '10kb' })); // prevent large payload attacks
app.use(express.urlencoded({ extended: false }));

// Logging
app.use(morgan(config.app.nodeEnv === 'production' ? 'combined' : 'dev'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api', createRouter({
  authUseCases,
  walletUseCases,
  gameUseCases,
  adminUseCases,
  userRepo,
}));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

// Error handler (must be last)
app.use(errorHandler);

// ─────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('✅ Database connected');

    app.listen(config.app.port, () => {
      console.log(`🎰 Casino Platform API running on port ${config.app.port}`);
      console.log(`📡 Environment: ${config.app.nodeEnv}`);
      console.log(`🎮 Games: Slot Machine, Dice Roll, Coin Flip, Roulette`);
    });
  } catch (err) {
    console.error('❌ Failed to start:', err);
    process.exit(1);
  }
}

bootstrap();

// Graceful shutdown
process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
