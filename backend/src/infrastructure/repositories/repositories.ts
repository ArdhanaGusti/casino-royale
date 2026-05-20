// src/infrastructure/repositories/WalletRepository.ts

import { PrismaClient } from '@prisma/client';
import { Wallet } from '../../domain/entities/Wallet';
import { IWalletRepository } from '../../domain/repositories/index';

export class WalletRepository implements IWalletRepository {
  constructor(private readonly db: PrismaClient) {}

  private map(raw: any): Wallet {
    return new Wallet({
      id: raw.id,
      userId: raw.userId,
      balance: raw.balance,
      totalWon: raw.totalWon,
      totalWagered: raw.totalWagered,
      lastDailyBonus: raw.lastDailyBonus,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }

  async findByUserId(userId: string): Promise<Wallet | null> {
    const raw = await this.db.wallet.findUnique({ where: { userId } });
    return raw ? this.map(raw) : null;
  }

  async create(userId: string, initialBalance: bigint): Promise<Wallet> {
    const raw = await this.db.wallet.create({
      data: { userId, balance: initialBalance },
    });
    return this.map(raw);
  }

  async updateBalance(
    userId: string,
    newBalance: bigint,
    totalWon?: bigint,
    totalWagered?: bigint
  ): Promise<Wallet> {
    const raw = await this.db.wallet.update({
      where: { userId },
      data: {
        balance: newBalance,
        ...(totalWon !== undefined && { totalWon }),
        ...(totalWagered !== undefined && { totalWagered }),
      },
    });
    return this.map(raw);
  }

  async updateDailyBonus(userId: string): Promise<Wallet> {
    const raw = await this.db.wallet.update({
      where: { userId },
      data: { lastDailyBonus: new Date() },
    });
    return this.map(raw);
  }
}

// ─────────────────────────────────────────

// src/infrastructure/repositories/TransactionRepository.ts

export class TransactionRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(data: {
    userId: string;
    type: string;
    amount: bigint;
    balanceBefore: bigint;
    balanceAfter: bigint;
    description: string;
    gameId?: string;
  }) {
    return this.db.transaction.create({ data: data as any });
  }

  async findByUserId(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [transactions, total] = await Promise.all([
      this.db.transaction.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.transaction.count({ where: { userId } }),
    ]);
    return { transactions, total };
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [transactions, total] = await Promise.all([
      this.db.transaction.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { username: true, email: true } } },
      }),
      this.db.transaction.count(),
    ]);
    return { transactions, total };
  }
}

// ─────────────────────────────────────────

// src/infrastructure/repositories/GameHistoryRepository.ts
import { GameHistory, GameType } from '../../domain/entities/GameHistory';

export class GameHistoryRepository {
  constructor(private readonly db: PrismaClient) {}

  private map(raw: any): GameHistory {
    return new GameHistory({
      id: raw.id,
      userId: raw.userId,
      gameType: raw.gameType,
      betAmount: raw.betAmount,
      winAmount: raw.winAmount,
      result: raw.result as Record<string, unknown>,
      isWin: raw.isWin,
      multiplier: raw.multiplier,
      rtpSnapshot: raw.rtpSnapshot,
      createdAt: raw.createdAt,
    });
  }

  async create(data: {
    userId: string;
    gameType: GameType;
    betAmount: bigint;
    winAmount: bigint;
    result: Record<string, unknown>;
    isWin: boolean;
    multiplier: number;
    rtpSnapshot: number;
  }): Promise<GameHistory> {
    const raw = await this.db.gameHistory.create({ data: data as any });
    return this.map(raw);
  }

  async findByUserId(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [games, total] = await Promise.all([
      this.db.gameHistory.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.gameHistory.count({ where: { userId } }),
    ]);
    return { games: games.map(g => this.map(g)), total };
  }

  async findAll(page: number, limit: number, gameType?: GameType) {
    const skip = (page - 1) * limit;
    const where = gameType ? { gameType } : {};
    const [games, total] = await Promise.all([
      this.db.gameHistory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { username: true } } },
      }),
      this.db.gameHistory.count({ where }),
    ]);
    return { games: games.map(g => this.map(g)), total };
  }

  async getStats() {
    const all = await this.db.gameHistory.findMany({
      select: { gameType: true, betAmount: true, winAmount: true, isWin: true },
    });

    const totalGames = all.length;
    const totalWagered = all.reduce((s, g) => s + g.betAmount, BigInt(0));
    const totalPaidOut = all.reduce((s, g) => s + g.winAmount, BigInt(0));
    const houseEdge =
      totalWagered > 0
        ? 1 - Number(totalPaidOut) / Number(totalWagered)
        : 0;
    const winRate = totalGames > 0 ? all.filter(g => g.isWin).length / totalGames : 0;

    const byGame: Record<string, any> = {};
    for (const g of all) {
      if (!byGame[g.gameType]) {
        byGame[g.gameType] = { games: 0, wagered: BigInt(0), paidOut: BigInt(0) };
      }
      byGame[g.gameType].games++;
      byGame[g.gameType].wagered += g.betAmount;
      byGame[g.gameType].paidOut += g.winAmount;
    }

    return { totalGames, totalWagered, totalPaidOut, houseEdge, winRate, byGame };
  }
}

// ─────────────────────────────────────────

// src/infrastructure/repositories/AdminSettingsRepository.ts

export class AdminSettingsRepository {
  constructor(private readonly db: PrismaClient) {}

  async get(key: string): Promise<string | null> {
    const setting = await this.db.adminSettings.findUnique({ where: { key } });
    return setting?.value ?? null;
  }

  async set(key: string, value: string, updatedBy?: string): Promise<void> {
    await this.db.adminSettings.upsert({
      where: { key },
      update: { value, updatedBy },
      create: { key, value, updatedBy },
    });
  }

  async getAll(): Promise<Record<string, string>> {
    const settings = await this.db.adminSettings.findMany();
    return Object.fromEntries(settings.map(s => [s.key, s.value]));
  }
}
