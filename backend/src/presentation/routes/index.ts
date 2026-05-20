// src/presentation/routes/index.ts
// Registers all route groups

import { Router } from 'express';
import { createAuthRoutes } from './auth.routes';
import { createWalletRoutes } from './wallet.routes';
import { createGameRoutes } from './game.routes';
import { createAdminRoutes } from './admin.routes';
import { createProfileRoutes } from './profile.routes';
import { AuthUseCases } from '../../application/usecases/AuthUseCases';
import { WalletUseCases } from '../../application/usecases/WalletUseCases';
import { GameUseCases } from '../../application/usecases/GameUseCases';
import { AdminUseCases } from '../../application/usecases/AdminUseCases';
import { IUserRepository } from '../../domain/repositories/IUserRepository';
import { createAuthMiddleware, requireAdmin } from '../middleware/auth.middleware';

export function createRouter(deps: {
  authUseCases: AuthUseCases;
  walletUseCases: WalletUseCases;
  gameUseCases: GameUseCases;
  adminUseCases: AdminUseCases;
  userRepo: IUserRepository;
}): Router {
  const router = Router();
  const authenticate = createAuthMiddleware(deps.authUseCases, deps.userRepo);

  router.use('/auth',    createAuthRoutes(deps.authUseCases));
  router.use('/wallet',  authenticate, createWalletRoutes(deps.walletUseCases));
  router.use('/games',   authenticate, createGameRoutes(deps.gameUseCases));
  router.use('/admin',   authenticate, requireAdmin, createAdminRoutes(deps.adminUseCases, deps.walletUseCases));
  router.use('/profile', authenticate, createProfileRoutes(deps.userRepo));

  return router;
}
