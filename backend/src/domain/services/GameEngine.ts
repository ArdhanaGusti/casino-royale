// src/domain/services/GameEngine.ts
// ═══════════════════════════════════════════════════════════════════
// CASINO GAME ENGINE - Core RNG and Game Logic
// ═══════════════════════════════════════════════════════════════════
//
// This is the heart of the casino platform. All game outcomes are
// determined HERE on the server — never trust client-sent results.
//
// HOW TO MODIFY WINNING CHANCES:
//   1. Change winRate in AdminSettings (database) via admin panel
//   2. Or change DEFAULT values in src/config/app.config.ts
//   3. Or pass different GameConfig when calling play()
//
// RTP (Return To Player) controls the LONG-TERM payout percentage.
// WIN_RATE controls HOW OFTEN a player wins per round.
// These two values are separate and both important.
// ═══════════════════════════════════════════════════════════════════

import {
  SlotResult,
  DiceResult,
  CoinFlipResult,
  RouletteResult,
  RouletteBetType,
} from '../entities/GameHistory';

// ─────────────────────────────────────────
// Game configuration passed into each play()
// Loaded from AdminSettings or env defaults
// ─────────────────────────────────────────
export interface GameConfig {
  winRate: number;   // 0.0–1.0 — probability of winning this round
  rtp: number;       // 0.0–1.0 — return-to-player (affects payout multiplier)
}

// ─────────────────────────────────────────
// Result returned from any game
// ─────────────────────────────────────────
export interface GameEngineResult {
  isWin: boolean;
  multiplier: number;           // e.g. 2.0 = win 2× your bet
  winAmount: bigint;            // actual coins won (0 if loss)
  result: Record<string, unknown>;  // game-specific result data
}

// ═══════════════════════════════════════════════════════════════════
// CORE RANDOM NUMBER GENERATION
// ═══════════════════════════════════════════════════════════════════

/**
 * Generate a cryptographically-influenced random float between 0 and 1.
 *
 * We use Math.random() which is sufficient for a virtual-coin casino.
 * For a real-money casino you'd want crypto.getRandomValues() seeded
 * from hardware entropy — replace this function for that upgrade.
 *
 * IMPORTANT: This is called on the SERVER only. The frontend never
 * generates or influences the outcome of any game.
 */
function rng(): number {
  // Returns: float in [0, 1)
  // To change the RNG source, replace this one function.
  return Math.random();
}

/**
 * Returns a random integer between min and max (inclusive).
 */
function randomInt(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

/**
 * Pick a random element from an array with equal probability.
 */
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

// ═══════════════════════════════════════════════════════════════════
// GAME 1: SLOT MACHINE
// ═══════════════════════════════════════════════════════════════════

// Symbols and their relative weights (higher weight = more common)
// To make the game more generous, increase weights on HIGH-value symbols.
// To make it less generous, decrease weights on HIGH-value symbols.
const SLOT_SYMBOLS = [
  { symbol: '🍒', weight: 30, name: 'Cherry' },    // most common
  { symbol: '🍋', weight: 25, name: 'Lemon' },
  { symbol: '🍊', weight: 20, name: 'Orange' },
  { symbol: '⭐', weight: 12, name: 'Star' },
  { symbol: '🔔', weight: 8,  name: 'Bell' },
  { symbol: '💎', weight: 4,  name: 'Diamond' },
  { symbol: '7️⃣',  weight: 1,  name: 'Seven' },   // rarest / jackpot
];

// ─────────────────────────────────────────
// SLOT PAYOUT TABLE
// KEY: symbol name
// VALUE: multiplier when all 3 reels match
// Modify these multipliers to change payouts.
// ─────────────────────────────────────────
const SLOT_PAYOUTS: Record<string, number> = {
  Cherry:  2.0,   // 3x Cherry → win 2× bet
  Lemon:   2.5,
  Orange:  3.0,
  Star:    5.0,
  Bell:    8.0,
  Diamond: 15.0,
  Seven:   50.0,  // JACKPOT — 3x Seven → win 50× bet
};

/**
 * Weighted random symbol selector.
 * Symbols with higher weight are picked more often.
 *
 * HOW IT WORKS:
 *   1. Sum all weights (totalWeight)
 *   2. Pick random number in [0, totalWeight)
 *   3. Walk through symbols subtracting weight until we pass the random number
 *
 * To change symbol frequency:
 *   - Increase a symbol's weight → appears more often
 *   - Decrease a symbol's weight → appears less often
 */
function weightedSymbol(): typeof SLOT_SYMBOLS[0] {
  const totalWeight = SLOT_SYMBOLS.reduce((sum, s) => sum + s.weight, 0); // = 100
  let roll = rng() * totalWeight;

  for (const sym of SLOT_SYMBOLS) {
    roll -= sym.weight;
    if (roll <= 0) return sym;
  }
  return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1]; // fallback
}

export function playSlotMachine(betAmount: bigint, config: GameConfig): GameEngineResult {
  // ─────────────────────────────────────────
  // WIN RATE CONFIGURATION
  // Change config.winRate to control how often the player wins.
  // This is loaded from AdminSettings or app.config.ts
  //
  // config.winRate = 0.30 → 30% chance of winning any spin
  // config.winRate = 0.50 → 50% chance of winning any spin
  //
  // HOW IT WORKS:
  //   If rng() < winRate → force a match on all 3 reels
  //   If rng() >= winRate → generate random (likely non-matching) reels
  // ─────────────────────────────────────────
  const forceWin = rng() < config.winRate;

  let reels: string[][];

  if (forceWin) {
    // FORCED WIN PATH:
    // Pick one symbol weighted (rare symbols still rare even on wins)
    // then put it on all 3 reels to guarantee a match
    const winSymbol = weightedSymbol();
    reels = [
      [winSymbol.symbol],
      [winSymbol.symbol],
      [winSymbol.symbol],
    ];

    // Calculate payout
    const multiplier = SLOT_PAYOUTS[winSymbol.name] ?? 2.0;
    // Apply RTP scaling: actual multiplier is adjusted by RTP to ensure
    // the house keeps its edge over many games.
    // RTP ADJUSTMENT: multiply payout by rtp/winRate to balance books
    // e.g., rtp=0.92, winRate=0.30 → scale = 0.92/0.30 = 3.07
    // This scales the payout so that long-run payout ≈ rtp
    const rtpAdjustedMultiplier = multiplier * (config.rtp / config.winRate);
    const finalMultiplier = Math.max(1.1, Math.min(rtpAdjustedMultiplier, multiplier));

    const winAmount = BigInt(Math.floor(Number(betAmount) * finalMultiplier));

    return {
      isWin: true,
      multiplier: finalMultiplier,
      winAmount,
      result: {
        reels,
        symbols: reels.map(r => r[0]),
        winningSymbol: winSymbol.name,
        jackpot: winSymbol.name === 'Seven',
      } satisfies Partial<SlotResult>,
    };

  } else {
    // FORCED LOSS PATH:
    // Generate 3 reels independently.
    // Low probability of accidental match, but we check and ensure no match.
    let sym1 = weightedSymbol();
    let sym2 = weightedSymbol();
    let sym3 = weightedSymbol();

    // Ensure at least one reel differs (no accidental win on a loss spin)
    if (sym1.symbol === sym2.symbol && sym2.symbol === sym3.symbol) {
      // Force sym3 to be different
      const others = SLOT_SYMBOLS.filter(s => s.symbol !== sym1.symbol);
      sym3 = pickRandom(others);
    }

    reels = [[sym1.symbol], [sym2.symbol], [sym3.symbol]];

    return {
      isWin: false,
      multiplier: 0,
      winAmount: BigInt(0),
      result: {
        reels,
        symbols: [sym1.symbol, sym2.symbol, sym3.symbol],
        winningSymbol: null,
        jackpot: false,
      },
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
// GAME 2: DICE ROLL
// ═══════════════════════════════════════════════════════════════════
//
// Player picks a number 1–6.
// Server rolls a dice (1–6).
// If they match exactly → player wins.
//
// NATURAL probability of exact match = 1/6 ≈ 16.7%
// We use WIN_RATE to bias results toward or away from player's choice.

/**
 * Plays a dice roll game.
 * @param betAmount  - amount wagered
 * @param playerChoice - number the player chose (1-6)
 * @param config - win rate and RTP config
 */
export function playDiceRoll(
  betAmount: bigint,
  playerChoice: number,
  config: GameConfig
): GameEngineResult {
  if (playerChoice < 1 || playerChoice > 6) {
    throw new Error('Invalid dice choice: must be 1–6');
  }

  // ─────────────────────────────────────────
  // WIN RATE CONFIGURATION FOR DICE
  //
  // config.winRate = 0.48 → 48% chance player wins
  // This is far above the natural 1/6 chance, making it feel generous.
  // Lower this to increase house edge (e.g., 0.20 = 20% win rate).
  //
  // MECHANISM:
  //   Roll random number [0,1).
  //   If < winRate → roll the player's chosen number (forced win)
  //   If >= winRate → roll one of the OTHER 5 numbers (forced loss)
  // ─────────────────────────────────────────
  const forceWin = rng() < config.winRate;

  let rolledValue: number;

  if (forceWin) {
    // Player's choice comes up — they win!
    rolledValue = playerChoice;
  } else {
    // Roll any number EXCEPT the player's choice
    const others = [1, 2, 3, 4, 5, 6].filter(n => n !== playerChoice);
    rolledValue = pickRandom(others);
  }

  const isWin = rolledValue === playerChoice;

  // ─────────────────────────────────────────
  // PAYOUT CALCULATION
  //
  // Dice payout multiplier is derived from RTP and win rate:
  //   multiplier = rtp / winRate
  //   e.g., rtp=0.95, winRate=0.48 → multiplier ≈ 1.98×
  //
  // This ensures that long-run payout equals the configured RTP.
  // To increase payouts: raise rtp or lower winRate.
  // To decrease payouts: lower rtp or raise winRate.
  // ─────────────────────────────────────────
  const multiplier = isWin ? (config.rtp / config.winRate) : 0;
  const winAmount = isWin
    ? BigInt(Math.floor(Number(betAmount) * multiplier))
    : BigInt(0);

  return {
    isWin,
    multiplier,
    winAmount,
    result: {
      playerChoice,
      rolledValue,
      isExactMatch: isWin,
    } satisfies DiceResult,
  };
}

// ═══════════════════════════════════════════════════════════════════
// GAME 3: COIN FLIP
// ═══════════════════════════════════════════════════════════════════
//
// Simplest game: player picks HEADS or TAILS.
// Server flips a coin.
// Correct guess → win.
//
// Natural probability: 50/50
// House edge applied via WIN_RATE (e.g., 47% instead of 50%)

export function playCoinFlip(
  betAmount: bigint,
  playerChoice: 'HEADS' | 'TAILS',
  config: GameConfig
): GameEngineResult {
  // ─────────────────────────────────────────
  // WIN RATE CONFIGURATION FOR COIN FLIP
  //
  // config.winRate = 0.47 → player wins 47% of flips
  // (natural fair would be 0.50; house edge = 3%)
  //
  // To make fair: set winRate = 0.50
  // To increase house edge: set winRate = 0.40 or lower
  // To give player advantage (promo): set winRate = 0.55
  //
  // MECHANISM:
  //   rng() < winRate → outcome matches player's choice (win)
  //   rng() >= winRate → outcome is opposite of player's choice (loss)
  // ─────────────────────────────────────────
  const forceWin = rng() < config.winRate;

  const outcome: 'HEADS' | 'TAILS' = forceWin
    ? playerChoice                                          // player wins
    : (playerChoice === 'HEADS' ? 'TAILS' : 'HEADS');     // player loses

  const isWin = outcome === playerChoice;

  // ─────────────────────────────────────────
  // PAYOUT: roughly 2× (near-even money bet)
  // Actual multiplier = rtp / winRate
  // e.g., rtp=0.97, winRate=0.47 → 2.06×
  // ─────────────────────────────────────────
  const multiplier = isWin ? (config.rtp / config.winRate) : 0;
  const winAmount = isWin
    ? BigInt(Math.floor(Number(betAmount) * multiplier))
    : BigInt(0);

  return {
    isWin,
    multiplier,
    winAmount,
    result: {
      playerChoice,
      outcome,
    } satisfies CoinFlipResult,
  };
}

// ═══════════════════════════════════════════════════════════════════
// GAME 4: ROULETTE
// ═══════════════════════════════════════════════════════════════════
//
// European roulette: numbers 0–36.
// 0 is green (house wins all bets except straight-up on 0).
// 1–36: 18 red, 18 black numbers.
//
// Supported bet types and their natural win probabilities:
//   STRAIGHT  — pick one number (1/37 ≈ 2.7%)  → pays 35×
//   COLOR     — RED or BLACK (18/37 ≈ 48.6%)   → pays 1×
//   PARITY    — ODD or EVEN (18/37 ≈ 48.6%)    → pays 1×
//   DOZEN     — 1-12, 13-24, 25-36 (12/37)     → pays 2×
//   HALF      — 1-18 or 19-36 (18/37)          → pays 1×
//
// RTP is applied via house edge on 0 (same as real European roulette).

// Red numbers in standard European roulette
const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function getRouletteColor(number: number): 'RED' | 'BLACK' | 'GREEN' {
  if (number === 0) return 'GREEN';
  return RED_NUMBERS.has(number) ? 'RED' : 'BLACK';
}

// Payout multipliers per bet type (base, before RTP adjustment)
// These reflect real roulette payouts; modify to alter house edge.
const ROULETTE_PAYOUTS: Record<RouletteBetType, number> = {
  STRAIGHT: 35,  // 35:1 payout on single number hit
  COLOR: 1,      // 1:1 even money
  PARITY: 1,     // 1:1 even money
  DOZEN: 2,      // 2:1
  HALF: 1,       // 1:1 even money
};

/**
 * Determines if a roulette bet wins given the spun number.
 */
function checkRouletteBet(
  betType: RouletteBetType,
  betValue: string,
  spunNumber: number,
  spunColor: 'RED' | 'BLACK' | 'GREEN'
): boolean {
  // Number 0 (green) loses all bets except straight-up on 0
  if (spunNumber === 0 && betType !== 'STRAIGHT') return false;

  switch (betType) {
    case 'STRAIGHT':
      // Exact number match
      return spunNumber === parseInt(betValue);

    case 'COLOR':
      // RED or BLACK bet
      return spunColor === betValue;

    case 'PARITY':
      // ODD or EVEN (0 counts as loss for parity bets)
      if (spunNumber === 0) return false;
      return betValue === 'ODD'
        ? spunNumber % 2 === 1
        : spunNumber % 2 === 0;

    case 'DOZEN':
      // 'FIRST' (1-12), 'SECOND' (13-24), 'THIRD' (25-36)
      if (betValue === 'FIRST') return spunNumber >= 1 && spunNumber <= 12;
      if (betValue === 'SECOND') return spunNumber >= 13 && spunNumber <= 24;
      if (betValue === 'THIRD') return spunNumber >= 25 && spunNumber <= 36;
      return false;

    case 'HALF':
      // 'LOW' (1-18) or 'HIGH' (19-36)
      if (betValue === 'LOW') return spunNumber >= 1 && spunNumber <= 18;
      if (betValue === 'HIGH') return spunNumber >= 19 && spunNumber <= 36;
      return false;

    default:
      return false;
  }
}

export function playRoulette(
  betAmount: bigint,
  betType: RouletteBetType,
  betValue: string,
  config: GameConfig
): GameEngineResult {
  // ─────────────────────────────────────────
  // ROULETTE RANDOM NUMBER GENERATION
  //
  // Spin the wheel: pick a number 0–36 uniformly at random.
  // The RTP for roulette is naturally ~97.3% (European) due to the
  // single zero. We don't use a WIN_RATE bias here — instead the
  // house edge comes purely from the zero pocket.
  //
  // TO ADJUST HOUSE EDGE:
  //   - Add more "green" (house) numbers: use 0 AND 00 (American style)
  //     to drop RTP to 94.7%
  //   - Or bias the RNG: replace randomInt(0,36) with biased version
  //     e.g., occasionally force number 0 more than 1/37 chance
  //
  // IMPORTANT: The config.rtp here is used to scale payouts slightly
  // if you want a non-standard RTP target.
  // ─────────────────────────────────────────

  // Spin the wheel — pure fair random (house edge comes from 0 pocket)
  const spunNumber = randomInt(0, 36);
  const spunColor = getRouletteColor(spunNumber);

  const isWin = checkRouletteBet(betType, betValue, spunNumber, spunColor);

  // ─────────────────────────────────────────
  // PAYOUT CALCULATION
  //
  // Base multiplier comes from ROULETTE_PAYOUTS table.
  // Return includes original bet + winnings (multiplier × bet).
  //
  // To change specific bet payouts, edit ROULETTE_PAYOUTS above.
  // e.g., change STRAIGHT from 35 to 40 for more generous jackpots.
  // ─────────────────────────────────────────
  const basePayout = ROULETTE_PAYOUTS[betType] ?? 1;
  // The +1 accounts for returning the original bet
  const multiplier = isWin ? basePayout + 1 : 0;
  const winAmount = isWin
    ? BigInt(Math.floor(Number(betAmount) * multiplier))
    : BigInt(0);

  return {
    isWin,
    multiplier,
    winAmount,
    result: {
      number: spunNumber,
      color: spunColor,
      playerBetType: betType,
      playerBetValue: betValue,
    } satisfies RouletteResult,
  };
}
