// src/application/usecases/AdminUseCases.ts

import { IUserRepository } from '../../domain/repositories/IUserRepository';
import { AdminSettingsRepository, TransactionRepository } from '../../infrastructure/repositories/repositories';
import { NotFoundError } from '../../shared/errors/AppError';

export class AdminUseCases {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly adminSettingsRepo: AdminSettingsRepository,
    private readonly transactionRepo: TransactionRepository
  ) {}

  async getAllUsers(page: number, limit: number) {
    return this.userRepo.findAll(page, limit);
  }

  async banUser(targetUserId: string, adminId: string, reason: string) {
    const user = await this.userRepo.findById(targetUserId);
    if (!user) throw new NotFoundError('User');

    return this.userRepo.update(targetUserId, {
      isBanned: true,
      banReason: reason,
    });
  }

  async unbanUser(targetUserId: string) {
    const user = await this.userRepo.findById(targetUserId);
    if (!user) throw new NotFoundError('User');

    return this.userRepo.update(targetUserId, {
      isBanned: false,
      banReason: null,
    });
  }

  async getSettings() {
    return this.adminSettingsRepo.getAll();
  }

  // ─────────────────────────────────────────
  // UPDATE GAME SETTINGS
  // This is how the admin panel modifies win rates and RTP.
  // Values are stored in AdminSettings table and loaded by GameUseCases.
  //
  // Supported keys (see SETTINGS_KEYS in GameUseCases.ts):
  //   game.slot.winRate      (0.0–1.0)
  //   game.slot.rtp          (0.0–1.0)
  //   game.dice.winRate
  //   game.dice.rtp
  //   game.coinflip.winRate
  //   game.coinflip.rtp
  //   game.roulette.rtp
  // ─────────────────────────────────────────
  async updateSetting(key: string, value: string, adminId: string) {
    // Validate numeric values for game settings
    if (key.startsWith('game.')) {
      const num = parseFloat(value);
      if (isNaN(num) || num < 0 || num > 1) {
        throw new Error('Game setting values must be between 0.0 and 1.0');
      }
    }

    await this.adminSettingsRepo.set(key, value, adminId);
    return { key, value };
  }

  async getAllTransactions(page: number, limit: number) {
    return this.transactionRepo.findAll(page, limit);
  }
}
