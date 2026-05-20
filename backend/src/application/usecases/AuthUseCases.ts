// src/application/usecases/AuthUseCases.ts
// Application layer: orchestrates domain entities and infrastructure
// Business logic for authentication flows

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { IUserRepository } from '../../domain/repositories/IUserRepository';
import { IWalletRepository } from '../../domain/repositories/index';
import { TransactionRepository } from '../../infrastructure/repositories/repositories';
import { config } from '../../config/app.config';
import {
  AuthenticationError,
  ConflictError,
  ValidationError,
  BannedUserError,
  NotFoundError,
} from '../../shared/errors/AppError';

export interface RegisterDto {
  email: string;
  username: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: {
    id: string;
    email: string;
    username: string;
    role: string;
    avatar: string | null;
  };
  tokens: TokenPair;
}

export class AuthUseCases {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly walletRepo: IWalletRepository,
    private readonly transactionRepo: TransactionRepository,
    private readonly sessionDb: any  // Prisma client for sessions
  ) {}

  // ─────────────────────────────────────────
  // REGISTER
  // ─────────────────────────────────────────
  async register(dto: RegisterDto): Promise<AuthResult> {
    // Check uniqueness
    const [existingEmail, existingUsername] = await Promise.all([
      this.userRepo.findByEmail(dto.email),
      this.userRepo.findByUsername(dto.username),
    ]);

    if (existingEmail) throw new ConflictError('Email already registered');
    if (existingUsername) throw new ConflictError('Username already taken');

    // Hash password — bcrypt with configurable salt rounds
    const passwordHash = await bcrypt.hash(dto.password, config.security.bcryptSaltRounds);

    // Create user
    const user = await this.userRepo.create({
      email: dto.email,
      username: dto.username,
      passwordHash,
    });

    // Create wallet with registration bonus
    const bonusCoins = BigInt(config.coins.registrationBonus);
    const wallet = await this.walletRepo.create(user.id, bonusCoins);

    // Record the bonus transaction
    await this.transactionRepo.create({
      userId: user.id,
      type: 'REGISTRATION_BONUS',
      amount: bonusCoins,
      balanceBefore: BigInt(0),
      balanceAfter: bonusCoins,
      description: `Welcome bonus: ${config.coins.registrationBonus} coins`,
    });

    const tokens = await this.generateTokens(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        avatar: user.avatar,
      },
      tokens,
    };
  }

  // ─────────────────────────────────────────
  // LOGIN
  // ─────────────────────────────────────────
  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.userRepo.findByEmail(dto.email);
    if (!user) throw new AuthenticationError('Invalid email or password');

    if (!user.passwordHash) {
      throw new AuthenticationError('This account uses Google login. Please sign in with Google.');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) throw new AuthenticationError('Invalid email or password');

    if (user.isBanned) throw new BannedUserError(user.banReason);

    const tokens = await this.generateTokens(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        avatar: user.avatar,
      },
      tokens,
    };
  }

  // ─────────────────────────────────────────
  // GOOGLE OAUTH
  // ─────────────────────────────────────────
  async googleAuth(googleUserInfo: {
    googleId: string;
    email: string;
    name: string;
    picture?: string;
  }): Promise<AuthResult> {
    // Try to find existing user by Google ID
    let user = await this.userRepo.findByGoogleId(googleUserInfo.googleId);

    if (!user) {
      // Try to find by email (user may have registered with email before)
      const existingByEmail = await this.userRepo.findByEmail(googleUserInfo.email);

      if (existingByEmail) {
        // Link Google account to existing user
        user = await this.userRepo.update(existingByEmail.id, {
          googleId: googleUserInfo.googleId,
          avatar: googleUserInfo.picture,
        });
      } else {
        // Create brand new user
        const username = await this.generateUniqueUsername(googleUserInfo.name);
        user = await this.userRepo.create({
          email: googleUserInfo.email,
          username,
          googleId: googleUserInfo.googleId,
          avatar: googleUserInfo.picture,
        });

        // Create wallet with bonus
        const bonusCoins = BigInt(config.coins.registrationBonus);
        await this.walletRepo.create(user.id, bonusCoins);
        await this.transactionRepo.create({
          userId: user.id,
          type: 'REGISTRATION_BONUS',
          amount: bonusCoins,
          balanceBefore: BigInt(0),
          balanceAfter: bonusCoins,
          description: `Welcome bonus: ${config.coins.registrationBonus} coins`,
        });
      }
    }

    if (user.isBanned) throw new BannedUserError(user.banReason);

    const tokens = await this.generateTokens(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        avatar: user.avatar,
      },
      tokens,
    };
  }

  // ─────────────────────────────────────────
  // REFRESH TOKEN
  // ─────────────────────────────────────────
  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    const session = await this.sessionDb.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      throw new AuthenticationError('Invalid or expired refresh token');
    }

    if (session.user.isBanned) {
      throw new BannedUserError(session.user.banReason);
    }

    // Delete old session and create new one
    await this.sessionDb.session.delete({ where: { id: session.id } });
    return this.generateTokens(session.userId);
  }

  // ─────────────────────────────────────────
  // LOGOUT
  // ─────────────────────────────────────────
  async logout(refreshToken: string): Promise<void> {
    await this.sessionDb.session.deleteMany({ where: { refreshToken } });
  }

  // ─────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────
  private async generateTokens(userId: string): Promise<TokenPair> {
    const accessToken = jwt.sign({ sub: userId }, config.jwt.secret, {
      expiresIn: config.jwt.accessExpiresIn as any,
    });

    const refreshToken = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.sessionDb.session.create({
      data: { userId, refreshToken, expiresAt },
    });

    return { accessToken, refreshToken };
  }

  private async generateUniqueUsername(name: string): Promise<string> {
    const base = name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 15);
    let username = base;
    let attempts = 0;

    while (await this.userRepo.findByUsername(username)) {
      username = `${base}_${Math.floor(Math.random() * 9999)}`;
      if (++attempts > 10) username = `user_${uuidv4().slice(0, 8)}`;
    }

    return username;
  }

  verifyAccessToken(token: string): { sub: string } {
    try {
      return jwt.verify(token, config.jwt.secret) as { sub: string };
    } catch {
      throw new AuthenticationError('Invalid or expired access token');
    }
  }
}
