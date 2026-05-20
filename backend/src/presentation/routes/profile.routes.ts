// src/presentation/routes/profile.routes.ts

import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { IUserRepository } from '../../domain/repositories/IUserRepository';
import { NotFoundError, ValidationError } from '../../shared/errors/AppError';

function validate(req: any, _res: any, next: any): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const fields: Record<string, string> = {};
    errors.array().forEach((e: any) => { fields[e.path ?? e.param ?? 'field'] = e.msg; });
    return next(new ValidationError('Invalid input', fields));
  }
  next();
}

export function createProfileRoutes(userRepo: IUserRepository): Router {
  const router = Router();

  // GET /api/profile/me
  // Returns the authenticated user's public profile.
  // Sensitive fields (passwordHash, googleId) are excluded by toPublicProfile().
  router.get('/me', async (req, res, next) => {
    try {
      const user = await userRepo.findById(req.userId!);
      if (!user) throw new NotFoundError('User');
      res.json({ success: true, data: user.toPublicProfile() });
    } catch (err) { next(err); }
  });

  // PUT /api/profile/me
  // Update the authenticated user's own username or avatar.
  // Body: { username?: string, avatar?: string }
  router.put(
    '/me',
    body('username')
      .optional()
      .isLength({ min: 3, max: 20 })
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username must be 3–20 alphanumeric characters or underscores'),
    body('avatar')
      .optional()
      .isURL()
      .withMessage('Avatar must be a valid URL'),
    validate,
    async (req, res, next) => {
      try {
        const { username, avatar } = req.body as { username?: string; avatar?: string };

        // Check username uniqueness if being changed
        if (username) {
          const existing = await userRepo.findByUsername(username);
          if (existing && existing.id !== req.userId) {
            throw new ValidationError('Username already taken');
          }
        }

        const updateData: Record<string, string> = {};
        if (username) updateData.username = username;
        if (avatar)   updateData.avatar   = avatar;

        const updated = await userRepo.update(req.userId!, updateData);
        res.json({ success: true, data: updated.toPublicProfile() });
      } catch (err) { next(err); }
    }
  );

  return router;
}
