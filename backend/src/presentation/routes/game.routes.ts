// src/presentation/routes/game.routes.ts

import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { GameUseCases } from '../../application/usecases/GameUseCases';
import { ValidationError } from '../../shared/errors/AppError';
import { RouletteBetType } from '../../domain/entities/GameHistory';

// ─────────────────────────────────────────
// VALIDATION HELPER
// Collects express-validator errors and throws a ValidationError
// so the global error handler returns a consistent 400 response.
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

export function createGameRoutes(gameUseCases: GameUseCases): Router {
  const router = Router();

  // ─────────────────────────────────────────
  // POST /api/games/slot
  // Body: { betAmount: number }
  // Spins the slot machine. Win rate and RTP are loaded from AdminSettings.
  // ─────────────────────────────────────────
  router.post(
    '/slot',
    body('betAmount').isInt({ min: 1 }).withMessage('betAmount must be a positive integer'),
    validate,
    async (req, res, next) => {
      try {
        const result = await gameUseCases.playSlot(req.userId!, Number(req.body.betAmount));
        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // ─────────────────────────────────────────
  // POST /api/games/dice
  // Body: { betAmount: number, playerChoice: number (1–6) }
  // Rolls a die. Player wins if the die lands on their chosen number.
  // ─────────────────────────────────────────
  router.post(
    '/dice',
    body('betAmount').isInt({ min: 1 }).withMessage('betAmount must be a positive integer'),
    body('playerChoice').isInt({ min: 1, max: 6 }).withMessage('playerChoice must be 1–6'),
    validate,
    async (req, res, next) => {
      try {
        const result = await gameUseCases.playDice(
          req.userId!,
          Number(req.body.betAmount),
          Number(req.body.playerChoice)
        );
        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // ─────────────────────────────────────────
  // POST /api/games/coinflip
  // Body: { betAmount: number, playerChoice: "HEADS" | "TAILS" }
  // Flips a coin. Player wins if it matches their prediction.
  // ─────────────────────────────────────────
  router.post(
    '/coinflip',
    body('betAmount').isInt({ min: 1 }).withMessage('betAmount must be a positive integer'),
    body('playerChoice').isIn(['HEADS', 'TAILS']).withMessage('playerChoice must be HEADS or TAILS'),
    validate,
    async (req, res, next) => {
      try {
        const result = await gameUseCases.playCoinFlip(
          req.userId!,
          Number(req.body.betAmount),
          req.body.playerChoice as 'HEADS' | 'TAILS'
        );
        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // ─────────────────────────────────────────
  // POST /api/games/roulette
  // Body: { betAmount: number, betType: RouletteBetType, betValue: string }
  //
  // betType options and matching betValue format:
  //   "STRAIGHT" — betValue: "17"        (single number 0–36)
  //   "COLOR"    — betValue: "RED"|"BLACK"
  //   "PARITY"   — betValue: "EVEN"|"ODD"
  //   "DOZEN"    — betValue: "1"|"2"|"3" (1=1-12, 2=13-24, 3=25-36)
  //   "HALF"     — betValue: "LOW"|"HIGH" (LOW=1-18, HIGH=19-36)
  // ─────────────────────────────────────────
  router.post(
    '/roulette',
    body('betAmount').isInt({ min: 1 }).withMessage('betAmount must be a positive integer'),
    body('betType')
      .isIn(['STRAIGHT', 'COLOR', 'PARITY', 'DOZEN', 'HALF'])
      .withMessage('betType must be STRAIGHT, COLOR, PARITY, DOZEN, or HALF'),
    body('betValue').notEmpty().withMessage('betValue is required'),
    validate,
    async (req, res, next) => {
      try {
        const result = await gameUseCases.playRoulette(
          req.userId!,
          Number(req.body.betAmount),
          req.body.betType as RouletteBetType,
          req.body.betValue as string
        );
        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // ─────────────────────────────────────────
  // GET /api/games/history?page=1&limit=20
  // Returns paginated game history for the authenticated user.
  // ─────────────────────────────────────────
  router.get('/history', async (req, res, next) => {
    try {
      const page  = Math.max(1, parseInt(req.query.page  as string) || 1);
      const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
      const result = await gameUseCases.getGameHistory(req.userId!, page, limit);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  });

  return router;
}
