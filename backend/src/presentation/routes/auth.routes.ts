// src/presentation/routes/auth.routes.ts

import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { OAuth2Client } from 'google-auth-library';
import { AuthUseCases } from '../../application/usecases/AuthUseCases';
import { ValidationError } from '../../shared/errors/AppError';
import { config } from '../../config/app.config';

const googleClient = new OAuth2Client(config.google.clientId);

function validate(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new ValidationError('Validation failed', 
      Object.fromEntries(errors.array().map(e => [e.type === 'field' ? (e as any).path : 'general', e.msg]))
    ));
  }
  next();
}

export function createAuthRoutes(authUseCases: AuthUseCases): Router {
  const router = Router();

  // POST /api/auth/register
  router.post('/register',
    body('email').isEmail().normalizeEmail(),
    body('username').isLength({ min: 3, max: 20 }).matches(/^[a-zA-Z0-9_]+$/),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    validate,
    async (req, res, next) => {
      try {
        const result = await authUseCases.register(req.body);
        res.status(201).json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // POST /api/auth/login
  router.post('/login',
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
    validate,
    async (req, res, next) => {
      try {
        const result = await authUseCases.login(req.body);
        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // POST /api/auth/google
  router.post('/google',
    body('idToken').notEmpty(),
    validate,
    async (req, res, next) => {
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: req.body.idToken,
          audience: config.google.clientId,
        });
        const payload = ticket.getPayload();
        if (!payload?.sub) throw new ValidationError('Invalid Google token');

        const result = await authUseCases.googleAuth({
          googleId: payload.sub,
          email: payload.email!,
          name: payload.name ?? 'User',
          picture: payload.picture,
        });

        res.json({ success: true, data: result });
      } catch (err) { next(err); }
    }
  );

  // POST /api/auth/refresh
  router.post('/refresh',
    body('refreshToken').notEmpty(),
    validate,
    async (req, res, next) => {
      try {
        const tokens = await authUseCases.refreshTokens(req.body.refreshToken);
        res.json({ success: true, data: tokens });
      } catch (err) { next(err); }
    }
  );

  // POST /api/auth/logout
  router.post('/logout', async (req, res, next) => {
    try {
      const token = req.body.refreshToken;
      if (token) await authUseCases.logout(token);
      res.json({ success: true });
    } catch (err) { next(err); }
  });

  return router;
}
