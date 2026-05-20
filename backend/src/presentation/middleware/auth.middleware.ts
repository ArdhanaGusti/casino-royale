// src/presentation/middleware/auth.middleware.ts

import { Request, Response, NextFunction } from 'express';
import { AuthUseCases } from '../../application/usecases/AuthUseCases';
import { IUserRepository } from '../../domain/repositories/IUserRepository';
import { AuthenticationError, AuthorizationError } from '../../shared/errors/AppError';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: string;
    }
  }
}

export function createAuthMiddleware(
  authUseCases: AuthUseCases,
  userRepo: IUserRepository
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        throw new AuthenticationError('Missing authorization header');
      }

      const token = authHeader.slice(7);
      const payload = authUseCases.verifyAccessToken(token);

      const user = await userRepo.findById(payload.sub);
      if (!user) throw new AuthenticationError('User not found');
      if (user.isBanned) throw new AuthenticationError('Account banned');

      req.userId = user.id;
      req.userRole = user.role;
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.userRole !== 'ADMIN') {
    return next(new AuthorizationError('Admin access required'));
  }
  next();
}
