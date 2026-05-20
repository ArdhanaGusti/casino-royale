// src/presentation/routes/admin.routes.ts

import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { AdminUseCases } from '../../application/usecases/AdminUseCases';
import { WalletUseCases } from '../../application/usecases/WalletUseCases';
import { ValidationError } from '../../shared/errors/AppError';

// ─────────────────────────────────────────
// VALIDATION HELPER
// ─────────────────────────────────────────
function validate(req: any, res: any, next: any) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const fields: Record<string, string> = {};
    errors.array().forEach((e: any) => { fields[e.path ?? e.param ?? 'field'] = e.msg; });
    return next(new ValidationError('Invalid input', fields));
  }
  next();
}

export function createAdminRoutes(
  adminUseCases: AdminUseCases,
  walletUseCases: WalletUseCases
): Router {
  const router = Router();

  // ─────────────────────────────────────────
  // GET /api/admin/users?page=1&limit=20
  // Lists all registered users with pagination.
  // ─────────────────────────────────────────
  router.get('/users', async (req, res, next) => {
    try {
      const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
      const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
      const result = await adminUseCases.getAllUsers(page, limit);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  });

  // ─────────────────────────────────────────
  // POST /api/admin/users/:id/ban
  // Body: { reason?: string }
  // Bans a player account. Banned users cannot log in or play games.
  // ─────────────────────────────────────────
  router.post(
    '/users/:id/ban',
    body('reason').optional().isString().isLength({ max: 500 }),
    validate,
    async (req, res, next) => {
      try {
        const reason = req.body.reason ?? 'No reason provided';
        await adminUseCases.banUser(req.params.id, req.userId!, reason);
        res.json({ success: true, message: 'User banned successfully' });
      } catch (err) { next(err); }
    }
  );

  // ─────────────────────────────────────────
  // POST /api/admin/users/:id/unban
  // Lifts a ban from a user account.
  // ─────────────────────────────────────────
  router.post('/users/:id/unban', async (req, res, next) => {
    try {
      await adminUseCases.unbanUser(req.params.id);
      res.json({ success: true, message: 'User unbanned successfully' });
    } catch (err) { next(err); }
  });

  // ─────────────────────────────────────────
  // POST /api/admin/users/:id/adjust-balance
  // Body: { amount: number, reason?: string }
  // Adds or subtracts coins from a user's wallet.
  // Positive amount = credit, negative amount = debit.
  // ─────────────────────────────────────────
  router.post(
    '/users/:id/adjust-balance',
    body('amount').isInt().withMessage('amount must be an integer (positive to add, negative to deduct)'),
    body('reason').optional().isString().isLength({ max: 500 }),
    validate,
    async (req, res, next) => {
      try {
        const result = await walletUseCases.adminAdjustBalance(
          req.params.id,
          Number(req.body.amount),
          req.userId!,
          req.body.reason ?? ''
        );
        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // ─────────────────────────────────────────
  // GET /api/admin/settings
  // Returns all AdminSettings key-value pairs.
  // Used by the admin panel to display current game configs.
  // ─────────────────────────────────────────
  router.get('/settings', async (req, res, next) => {
    try {
      const settings = await adminUseCases.getSettings();
      res.json({ success: true, data: settings });
    } catch (err) { next(err); }
  });

  // ─────────────────────────────────────────
  // PUT /api/admin/settings
  // Body: { key: string, value: string }
  // Updates a single AdminSettings entry.
  //
  // Valid keys for game configuration:
  //   game.slot.winRate        (0.0–1.0)  — probability player wins a spin
  //   game.slot.rtp            (0.0–1.0)  — payout multiplier modifier
  //   game.dice.winRate        (0.0–1.0)
  //   game.dice.rtp            (0.0–1.0)
  //   game.coinflip.winRate    (0.0–1.0)
  //   game.coinflip.rtp        (0.0–1.0)
  //   game.roulette.rtp        (0.0–1.0)
  //
  // HOW TO MODIFY WIN RATE via API:
  //   PUT /api/admin/settings
  //   Body: { "key": "game.slot.winRate", "value": "0.40" }
  //   → Slot machine now wins 40% of the time (up from default 25%)
  // ─────────────────────────────────────────
  router.put(
    '/settings',
    body('key').isString().notEmpty().withMessage('key is required'),
    body('value').isString().notEmpty().withMessage('value is required'),
    validate,
    async (req, res, next) => {
      try {
        const result = await adminUseCases.updateSetting(
          req.body.key,
          req.body.value,
          req.userId!
        );
        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // ─────────────────────────────────────────
  // GET /api/admin/transactions?page=1&limit=20
  // Returns all transactions across all users with pagination.
  // ─────────────────────────────────────────
  router.get('/transactions', async (req, res, next) => {
    try {
      const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
      const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
      const result = await adminUseCases.getAllTransactions(page, limit);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  });

  return router;
}
