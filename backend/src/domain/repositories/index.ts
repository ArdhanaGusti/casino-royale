// src/domain/repositories/IWalletRepository.ts
import { Wallet } from '../entities/Wallet';

export interface IWalletRepository {
  findByUserId(userId: string): Promise<Wallet | null>;
  create(userId: string, initialBalance: bigint): Promise<Wallet>;
  updateBalance(userId: string, newBalance: bigint, totalWon?: bigint, totalWagered?: bigint): Promise<Wallet>;
  updateDailyBonus(userId: string): Promise<Wallet>;
}

// ─────────────────────────────────────────

// src/domain/repositories/ITransactionRepository.ts
import { Transaction } from '@prisma/client';

export interface CreateTransactionData {
  userId: string;
  type: string;
  amount: bigint;
  balanceBefore: bigint;
  balanceAfter: bigint;
  description: string;
  gameId?: string;
}

export interface ITransactionRepository {
  create(data: CreateTransactionData): Promise<Transaction>;
  findByUserId(userId: string, page: number, limit: number): Promise<{ transactions: Transaction[]; total: number }>;
  findAll(page: number, limit: number): Promise<{ transactions: Transaction[]; total: number }>;
}

// ─────────────────────────────────────────

// src/domain/repositories/IGameHistoryRepository.ts
import { GameHistory, GameType } from '../entities/GameHistory';

export interface CreateGameHistoryData {
  userId: string;
  gameType: GameType;
  betAmount: bigint;
  winAmount: bigint;
  result: Record<string, unknown>;
  isWin: boolean;
  multiplier: number;
  rtpSnapshot: number;
}

export interface GameStats {
  totalGames: number;
  totalWagered: bigint;
  totalPaidOut: bigint;
  houseEdge: number;
  winRate: number;
  byGame: Record<GameType, { games: number; wagered: bigint; paidOut: bigint }>;
}

export interface IGameHistoryRepository {
  create(data: CreateGameHistoryData): Promise<GameHistory>;
  findByUserId(userId: string, page: number, limit: number): Promise<{ games: GameHistory[]; total: number }>;
  findAll(page: number, limit: number, gameType?: GameType): Promise<{ games: GameHistory[]; total: number }>;
  getStats(): Promise<GameStats>;
}

// ─────────────────────────────────────────

// src/domain/repositories/IAdminSettingsRepository.ts
export interface IAdminSettingsRepository {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, updatedBy?: string): Promise<void>;
  getAll(): Promise<Record<string, string>>;
}
