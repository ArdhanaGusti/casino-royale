// src/domain/entities/GameHistory.ts
// Represents a completed game round in the domain layer

export type GameType = 'SLOT_MACHINE' | 'DICE_ROLL' | 'COIN_FLIP' | 'ROULETTE';

export interface GameHistoryProps {
  id: string;
  userId: string;
  gameType: GameType;
  betAmount: bigint;
  winAmount: bigint;
  result: Record<string, unknown>;
  isWin: boolean;
  multiplier: number;
  rtpSnapshot: number;
  createdAt: Date;
}

export class GameHistory {
  readonly id: string;
  readonly userId: string;
  readonly gameType: GameType;
  readonly betAmount: bigint;
  readonly winAmount: bigint;
  readonly result: Record<string, unknown>;
  readonly isWin: boolean;
  readonly multiplier: number;
  readonly rtpSnapshot: number;
  readonly createdAt: Date;

  constructor(props: GameHistoryProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.gameType = props.gameType;
    this.betAmount = props.betAmount;
    this.winAmount = props.winAmount;
    this.result = props.result;
    this.isWin = props.isWin;
    this.multiplier = props.multiplier;
    this.rtpSnapshot = props.rtpSnapshot;
    this.createdAt = props.createdAt;
  }

  profit(): bigint {
    return this.winAmount - this.betAmount;
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      gameType: this.gameType,
      betAmount: this.betAmount.toString(),
      winAmount: this.winAmount.toString(),
      result: this.result,
      isWin: this.isWin,
      multiplier: this.multiplier,
      profit: this.profit().toString(),
      createdAt: this.createdAt,
    };
  }
}

// ─────────────────────────────────────────
// Game Result Types (domain value objects)
// ─────────────────────────────────────────

export interface SlotResult {
  reels: string[][];          // 3x3 grid of symbols
  winningLines: number[];     // which paylines hit
  symbols: string[];          // final symbols per reel
  jackpot: boolean;
}

export interface DiceResult {
  playerChoice: number;       // 1-6
  rolledValue: number;        // 1-6 (server-generated)
  isExactMatch: boolean;
}

export interface CoinFlipResult {
  playerChoice: 'HEADS' | 'TAILS';
  outcome: 'HEADS' | 'TAILS';  // server-generated
}

export interface RouletteResult {
  number: number;             // 0-36
  color: 'RED' | 'BLACK' | 'GREEN';
  playerBetType: RouletteBetType;
  playerBetValue: string;     // e.g. "17" or "RED" or "ODD"
}

export type RouletteBetType = 'STRAIGHT' | 'COLOR' | 'PARITY' | 'DOZEN' | 'HALF';
