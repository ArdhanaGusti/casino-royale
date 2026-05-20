// src/application/usecases/GameUseCases.ts
// Orchestrates: validate bet → run game → update wallet → log history

import { IWalletRepository } from '../../domain/repositories/index';
import { TransactionRepository, GameHistoryRepository, AdminSettingsRepository } from '../../infrastructure/repositories/repositories';
import {
  playSlotMachine,
  playDiceRoll,
  playCoinFlip,
  playRoulette,
  GameConfig,
} from '../../domain/services/GameEngine';
import { GameType, RouletteBetType } from '../../domain/entities/GameHistory';
import { config } from '../../config/app.config';
import {
  NotFoundError,
  InsufficientFundsError,
  BannedUserError,
  ValidationError,
} from '../../shared/errors/AppError';
import { IUserRepository } from '../../domain/repositories/IUserRepository';

// ─────────────────────────────────────────
// Settings key names stored in AdminSettings table
// ─────────────────────────────────────────
const SETTINGS_KEYS = {
  SLOT_WIN_RATE:    'game.slot.winRate',
  SLOT_RTP:         'game.slot.rtp',
  DICE_WIN_RATE:    'game.dice.winRate',
  DICE_RTP:         'game.dice.rtp',
  COINFLIP_WIN_RATE:'game.coinflip.winRate',
  COINFLIP_RTP:     'game.coinflip.rtp',
  ROULETTE_RTP:     'game.roulette.rtp',
};

export class GameUseCases {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly walletRepo: IWalletRepository,
    private readonly transactionRepo: TransactionRepository,
    private readonly gameHistoryRepo: GameHistoryRepository,
    private readonly adminSettingsRepo: AdminSettingsRepository
  ) {}

  // ─────────────────────────────────────────
  // LOAD GAME CONFIG from AdminSettings (falls back to env config)
  // This is how the admin panel's RTP/win-rate settings take effect.
  // ─────────────────────────────────────────
  private async loadGameConfig(game: 'slot' | 'dice' | 'coinflip' | 'roulette'): Promise<GameConfig> {
    const defaults = {
      slot:     { winRate: config.games.slotMachine.winRate, rtp: config.games.slotMachine.rtp },
      dice:     { winRate: config.games.diceRoll.winRate,    rtp: config.games.diceRoll.rtp },
      coinflip: { winRate: config.games.coinFlip.winRate,    rtp: config.games.coinFlip.rtp },
      roulette: { winRate: 0.486,                             rtp: config.games.roulette.rtp },
    };

    const keyMap: Record<string, [string, string]> = {
      slot:     [SETTINGS_KEYS.SLOT_WIN_RATE,     SETTINGS_KEYS.SLOT_RTP],
      dice:     [SETTINGS_KEYS.DICE_WIN_RATE,     SETTINGS_KEYS.DICE_RTP],
      coinflip: [SETTINGS_KEYS.COINFLIP_WIN_RATE, SETTINGS_KEYS.COINFLIP_RTP],
      roulette: ['',                               SETTINGS_KEYS.ROULETTE_RTP],
    };

    const [winRateKey, rtpKey] = keyMap[game];
    const [winRateStr, rtpStr] = await Promise.all([
      winRateKey ? this.adminSettingsRepo.get(winRateKey) : Promise.resolve(null),
      this.adminSettingsRepo.get(rtpKey),
    ]);

    return {
      winRate: winRateStr ? parseFloat(winRateStr) : defaults[game].winRate,
      rtp:     rtpStr     ? parseFloat(rtpStr)     : defaults[game].rtp,
    };
  }

  // ─────────────────────────────────────────
  // COMMON: validate user + bet, deduct bet
  // ─────────────────────────────────────────
  private async validateAndDeductBet(userId: string, betAmount: number) {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError('User');
    if (user.isBanned) throw new BannedUserError(user.banReason);

    if (betAmount < config.coins.minBet || betAmount > config.coins.maxBet) {
      throw new ValidationError(
        `Bet must be between ${config.coins.minBet} and ${config.coins.maxBet} coins`
      );
    }

    const wallet = await this.walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet');

    const bet = BigInt(betAmount);
    if (!wallet.hasSufficientBalance(bet)) throw new InsufficientFundsError();

    return { wallet, bet };
  }

  // ─────────────────────────────────────────
  // COMMON: settle game result (credit/debit wallet, log everything)
  // ─────────────────────────────────────────
  private async settleGame(
    userId: string,
    wallet: any,
    bet: bigint,
    engineResult: any,
    gameType: GameType,
    gameConfig: GameConfig
  ) {
    const balanceBefore = wallet.balance;

    // Deduct bet first
    const balanceAfterBet = balanceBefore - bet;

    // Credit winnings if any
    const balanceFinal = balanceAfterBet + engineResult.winAmount;

    // Update wallet stats
    const newTotalWagered = wallet.totalWagered + bet;
    const newTotalWon = wallet.totalWon + engineResult.winAmount;

    await this.walletRepo.updateBalance(userId, balanceFinal, newTotalWon, newTotalWagered);

    // Log bet transaction
    await this.transactionRepo.create({
      userId,
      type: 'BET_PLACED',
      amount: -bet,
      balanceBefore,
      balanceAfter: balanceAfterBet,
      description: `Bet on ${gameType}`,
    });

    // Log win transaction if won
    if (engineResult.isWin) {
      await this.transactionRepo.create({
        userId,
        type: 'WIN',
        amount: engineResult.winAmount,
        balanceBefore: balanceAfterBet,
        balanceAfter: balanceFinal,
        description: `Win on ${gameType} (${engineResult.multiplier.toFixed(2)}×)`,
      });
    }

    // Log game history
    const gameRecord = await this.gameHistoryRepo.create({
      userId,
      gameType,
      betAmount: bet,
      winAmount: engineResult.winAmount,
      result: engineResult.result,
      isWin: engineResult.isWin,
      multiplier: engineResult.multiplier,
      rtpSnapshot: gameConfig.rtp,
    });

    return {
      gameId: gameRecord.id,
      isWin: engineResult.isWin,
      multiplier: engineResult.multiplier,
      betAmount: bet.toString(),
      winAmount: engineResult.winAmount.toString(),
      profit: (engineResult.winAmount - bet).toString(),
      newBalance: balanceFinal.toString(),
      result: engineResult.result,
    };
  }

  // ─────────────────────────────────────────
  // PLAY: SLOT MACHINE
  // ─────────────────────────────────────────
  async playSlot(userId: string, betAmount: number) {
    const { wallet, bet } = await this.validateAndDeductBet(userId, betAmount);
    const gameConfig = await this.loadGameConfig('slot');
    const engineResult = playSlotMachine(bet, gameConfig);
    return this.settleGame(userId, wallet, bet, engineResult, 'SLOT_MACHINE', gameConfig);
  }

  // ─────────────────────────────────────────
  // PLAY: DICE ROLL
  // ─────────────────────────────────────────
  async playDice(userId: string, betAmount: number, playerChoice: number) {
    if (playerChoice < 1 || playerChoice > 6) {
      throw new ValidationError('Dice choice must be 1–6');
    }
    const { wallet, bet } = await this.validateAndDeductBet(userId, betAmount);
    const gameConfig = await this.loadGameConfig('dice');
    const engineResult = playDiceRoll(bet, playerChoice, gameConfig);
    return this.settleGame(userId, wallet, bet, engineResult, 'DICE_ROLL', gameConfig);
  }

  // ─────────────────────────────────────────
  // PLAY: COIN FLIP
  // ─────────────────────────────────────────
  async playCoinFlip(userId: string, betAmount: number, playerChoice: 'HEADS' | 'TAILS') {
    if (!['HEADS', 'TAILS'].includes(playerChoice)) {
      throw new ValidationError('Choice must be HEADS or TAILS');
    }
    const { wallet, bet } = await this.validateAndDeductBet(userId, betAmount);
    const gameConfig = await this.loadGameConfig('coinflip');
    const engineResult = playCoinFlip(bet, playerChoice, gameConfig);
    return this.settleGame(userId, wallet, bet, engineResult, 'COIN_FLIP', gameConfig);
  }

  // ─────────────────────────────────────────
  // PLAY: ROULETTE
  // ─────────────────────────────────────────
  async playRoulette(
    userId: string,
    betAmount: number,
    betType: RouletteBetType,
    betValue: string
  ) {
    const validBetTypes: RouletteBetType[] = ['STRAIGHT', 'COLOR', 'PARITY', 'DOZEN', 'HALF'];
    if (!validBetTypes.includes(betType)) {
      throw new ValidationError(`Invalid bet type. Must be one of: ${validBetTypes.join(', ')}`);
    }

    const { wallet, bet } = await this.validateAndDeductBet(userId, betAmount);
    const gameConfig = await this.loadGameConfig('roulette');
    const engineResult = playRoulette(bet, betType, betValue, gameConfig);
    return this.settleGame(userId, wallet, bet, engineResult, 'ROULETTE', gameConfig);
  }

  // ─────────────────────────────────────────
  // GAME HISTORY
  // ─────────────────────────────────────────
  async getGameHistory(userId: string, page: number, limit: number) {
    return this.gameHistoryRepo.findByUserId(userId, page, limit);
  }

  async getAllGameHistory(page: number, limit: number, gameType?: GameType) {
    return this.gameHistoryRepo.findAll(page, limit, gameType);
  }

  async getGameStats() {
    return this.gameHistoryRepo.getStats();
  }
}
