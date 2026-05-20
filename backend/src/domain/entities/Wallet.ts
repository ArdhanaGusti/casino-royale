// src/domain/entities/Wallet.ts

export interface WalletProps {
  id: string;
  userId: string;
  balance: bigint;
  totalWon: bigint;
  totalWagered: bigint;
  lastDailyBonus: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Wallet {
  readonly id: string;
  readonly userId: string;
  readonly balance: bigint;
  readonly totalWon: bigint;
  readonly totalWagered: bigint;
  readonly lastDailyBonus: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: WalletProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.balance = props.balance;
    this.totalWon = props.totalWon;
    this.totalWagered = props.totalWagered;
    this.lastDailyBonus = props.lastDailyBonus;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  hasSufficientBalance(amount: bigint): boolean {
    return this.balance >= amount;
  }

  // Check if user can claim daily bonus (24-hour cooldown)
  canClaimDailyBonus(): boolean {
    if (!this.lastDailyBonus) return true;
    const now = new Date();
    const hoursSinceLastBonus =
      (now.getTime() - this.lastDailyBonus.getTime()) / (1000 * 60 * 60);
    return hoursSinceLastBonus >= 24;
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      balance: this.balance.toString(),
      totalWon: this.totalWon.toString(),
      totalWagered: this.totalWagered.toString(),
      lastDailyBonus: this.lastDailyBonus,
    };
  }
}
