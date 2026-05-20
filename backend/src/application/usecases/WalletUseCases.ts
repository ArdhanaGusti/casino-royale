// src/application/usecases/WalletUseCases.ts

import { IWalletRepository } from '../../domain/repositories/index';
import { TransactionRepository } from '../../infrastructure/repositories/repositories';
import { config } from '../../config/app.config';
import { NotFoundError, InsufficientFundsError } from '../../shared/errors/AppError';

export class WalletUseCases {
  constructor(
    private readonly walletRepo: IWalletRepository,
    private readonly transactionRepo: TransactionRepository
  ) {}

  async getWallet(userId: string) {
    const wallet = await this.walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet');
    return wallet;
  }

  async claimDailyBonus(userId: string) {
    const wallet = await this.walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet');

    if (!wallet.canClaimDailyBonus()) {
      const nextClaim = new Date(wallet.lastDailyBonus!.getTime() + 24 * 60 * 60 * 1000);
      return { alreadyClaimed: true, nextClaimAt: nextClaim };
    }

    const bonus = BigInt(config.coins.dailyBonus);
    const newBalance = wallet.balance + bonus;

    await Promise.all([
      this.walletRepo.updateBalance(userId, newBalance),
      this.walletRepo.updateDailyBonus(userId),
      this.transactionRepo.create({
        userId,
        type: 'DAILY_BONUS',
        amount: bonus,
        balanceBefore: wallet.balance,
        balanceAfter: newBalance,
        description: `Daily bonus: ${config.coins.dailyBonus} coins`,
      }),
    ]);

    return { alreadyClaimed: false, coinsAwarded: config.coins.dailyBonus, newBalance: newBalance.toString() };
  }

  async getTransactionHistory(userId: string, page: number, limit: number) {
    return this.transactionRepo.findByUserId(userId, page, limit);
  }

  // Admin: adjust user balance
  async adminAdjustBalance(
    targetUserId: string,
    amount: number,
    adminId: string,
    reason: string
  ) {
    const wallet = await this.walletRepo.findByUserId(targetUserId);
    if (!wallet) throw new NotFoundError('Wallet');

    const delta = BigInt(amount);
    const newBalance = wallet.balance + delta;

    if (newBalance < BigInt(0)) throw new InsufficientFundsError();

    await Promise.all([
      this.walletRepo.updateBalance(targetUserId, newBalance),
      this.transactionRepo.create({
        userId: targetUserId,
        type: 'ADMIN_ADJUSTMENT',
        amount: delta,
        balanceBefore: wallet.balance,
        balanceAfter: newBalance,
        description: `Admin adjustment by ${adminId}: ${reason}`,
      }),
    ]);

    return { newBalance: newBalance.toString() };
  }
}
