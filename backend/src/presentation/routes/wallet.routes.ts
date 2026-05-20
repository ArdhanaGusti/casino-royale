// src/presentation/routes/wallet.routes.ts

import { Router } from 'express';
import { WalletUseCases } from '../../application/usecases/WalletUseCases';

export function createWalletRoutes(walletUseCases: WalletUseCases): Router {
  const router = Router();

  // GET /api/wallet
  // Returns the authenticated user's wallet (balance, stats, last daily bonus)
  router.get('/', async (req, res, next) => {
    try {
      const wallet = await walletUseCases.getWallet(req.userId!);
      res.json({ success: true, data: wallet.toJSON() });
    } catch (err) { next(err); }
  });

  // POST /api/wallet/daily-bonus
  // Claims the daily bonus if available (resets every 24 hours)
  router.post('/daily-bonus', async (req, res, next) => {
    try {
      const result = await walletUseCases.claimDailyBonus(req.userId!);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  });

  // GET /api/wallet/transactions?page=1&limit=20
  // Returns paginated transaction history for the authenticated user
  router.get('/transactions', async (req, res, next) => {
    try {
      const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
      const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
      const result = await walletUseCases.getTransactionHistory(req.userId!, page, limit);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  });

  return router;
}
