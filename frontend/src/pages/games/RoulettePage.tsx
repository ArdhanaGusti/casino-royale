// src/pages/games/RoulettePage.tsx
import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { gameApi } from '../../services/api';
import { useWalletStore } from '../../stores';

const BET_OPTS   = [10, 25, 50, 100, 250, 500];
const RED_NUMS   = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const ALL_NUMS   = Array.from({ length: 37 }, (_, i) => i);

const BET_TYPES = [
  { key: 'COLOR',  value: 'RED',    label: '🔴 Red',     payout: '2×', bg: 'bg-red-700 hover:bg-red-600' },
  { key: 'COLOR',  value: 'BLACK',  label: '⚫ Black',   payout: '2×', bg: 'bg-slate-700 hover:bg-slate-600' },
  { key: 'PARITY', value: 'EVEN',   label: '🔵 Even',    payout: '2×', bg: 'bg-blue-700 hover:bg-blue-600' },
  { key: 'PARITY', value: 'ODD',    label: '🟣 Odd',     payout: '2×', bg: 'bg-purple-700 hover:bg-purple-600' },
  { key: 'HALF',   value: 'LOW',    label: '📉 1–18',    payout: '2×', bg: 'bg-indigo-700 hover:bg-indigo-600' },
  { key: 'HALF',   value: 'HIGH',   label: '📈 19–36',   payout: '2×', bg: 'bg-teal-700 hover:bg-teal-600' },
  { key: 'DOZEN',  value: 'FIRST',  label: '1️⃣ 1–12',   payout: '3×', bg: 'bg-orange-700 hover:bg-orange-600' },
  { key: 'DOZEN',  value: 'SECOND', label: '2️⃣ 13–24',  payout: '3×', bg: 'bg-yellow-700 hover:bg-yellow-600' },
  { key: 'DOZEN',  value: 'THIRD',  label: '3️⃣ 25–36',  payout: '3×', bg: 'bg-lime-700 hover:bg-lime-600' },
] as const;

interface RouletteResult {
  isWin: boolean;
  multiplier: number;
  winAmount: string;
  newBalance: string;
  result: { number: number; color: 'RED' | 'BLACK' | 'GREEN'; playerBetType: string; playerBetValue: string };
}

export default function RoulettePage() {
  const { balance, updateBalance } = useWalletStore();
  const [bet, setBet]             = useState(10);
  const [betType, setBetType]     = useState('COLOR');
  const [betValue, setBetValue]   = useState('RED');
  const [spinning, setSpinning]   = useState(false);
  const [spinNum, setSpinNum]     = useState<number | null>(null);
  const [last, setLast]           = useState<RouletteResult | null>(null);
  const currentBalance            = parseInt(balance || '0');

  const selectBet = (type: string, value: string) => { setBetType(type); setBetValue(value); };

  const handleSpin = useCallback(async () => {
    if (spinning || bet > currentBalance) return;
    setSpinning(true);
    setLast(null);
    try {
      const res  = await gameApi.playRoulette(bet, betType, betValue);
      const data = res.data.data as RouletteResult;
      setTimeout(() => {
        setSpinNum(data.result.number);
        setSpinning(false);
        setLast(data);
        updateBalance(data.newBalance);
        if (data.isWin) {
          toast.success(`🎡 ${data.result.number} (${data.result.color})! +${parseInt(data.winAmount).toLocaleString()} coins`, { duration: 4000 });
        } else {
          toast.error(`${data.result.number} (${data.result.color}) — lost ${bet} coins.`, { duration: 2000 });
        }
      }, 2500);
    } catch (e: unknown) {
      setSpinning(false);
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Spin failed';
      toast.error(msg);
    }
  }, [spinning, bet, currentBalance, betType, betValue, updateBalance]);

  const numColor = spinNum === null ? '' : spinNum === 0 ? 'GREEN' : RED_NUMS.has(spinNum) ? 'RED' : 'BLACK';
  const wheelBorderColor = { RED: 'border-red-500', BLACK: 'border-slate-400', GREEN: 'border-green-500', '': 'border-casino-border' }[numColor];
  const wheelBgColor     = { RED: 'bg-red-900/30',  BLACK: 'bg-slate-800/40', GREEN: 'bg-green-900/30', '': 'bg-casino-card' }[numColor];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold gold-text">🎡 Roulette</h1>
        <p className="text-slate-400 mt-1">European roulette — numbers 0–36</p>
      </div>
      <div className="casino-card p-8">
        {/* Wheel */}
        <div className={`w-48 h-48 rounded-full border-8 flex items-center justify-center mx-auto mb-8 transition-all duration-500 ${wheelBorderColor} ${wheelBgColor} ${spinning ? 'animate-spin' : ''}`}>
          {spinning ? (
            <span className="text-4xl">🎡</span>
          ) : spinNum !== null ? (
            <div className="text-center">
              <div className="text-5xl font-mono font-black">{spinNum}</div>
              <div className="text-xs mt-1 capitalize">{numColor.toLowerCase()}</div>
            </div>
          ) : (
            <span className="text-4xl">🎡</span>
          )}
        </div>

        {last && !spinning && (
          <div className={`text-center mb-6 py-3 px-4 rounded-xl font-semibold ${last.isWin ? 'game-result-win' : 'game-result-lose'}`}>
            {last.isWin
              ? `🏆 ${last.result.number} ${last.result.color}! +${parseInt(last.winAmount).toLocaleString()} coins (${last.multiplier.toFixed(1)}×)`
              : `😔 ${last.result.number} ${last.result.color} — lost ${bet} coins`}
          </div>
        )}

        {/* Bet type grid */}
        <div className="mb-4">
          <label className="text-xs text-slate-500 uppercase tracking-wider block mb-2">Bet Type</label>
          <div className="grid grid-cols-3 gap-2 mb-2">
            {BET_TYPES.map((t) => (
              <button
                key={`${t.key}-${t.value}`}
                onClick={() => selectBet(t.key, t.value)}
                className={`py-2 px-2 rounded-lg text-xs font-medium text-white transition-all ${t.bg} ${
                  betType === t.key && betValue === t.value ? 'ring-2 ring-casino-gold scale-105' : 'opacity-75'
                }`}
              >
                <div>{t.label}</div>
                <div className="text-white/70 text-[10px]">{t.payout}</div>
              </button>
            ))}
            <button
              onClick={() => { setBetType('STRAIGHT'); setBetValue('0'); }}
              className={`py-2 px-2 rounded-lg text-xs font-medium text-white bg-casino-gold/80 hover:bg-casino-gold transition-all ${
                betType === 'STRAIGHT' ? 'ring-2 ring-white scale-105' : 'opacity-75'
              }`}
            >
              <div>🎯 Single</div>
              <div className="text-white/70 text-[10px]">36×</div>
            </button>
          </div>

          {betType === 'STRAIGHT' && (
            <div className="mt-3">
              <label className="text-xs text-slate-500 block mb-2">Pick number (0–36)</label>
              <div className="grid grid-cols-7 gap-1 max-h-40 overflow-y-auto">
                {ALL_NUMS.map((n) => (
                  <button
                    key={n}
                    onClick={() => setBetValue(String(n))}
                    className={`py-2 text-xs rounded-lg font-mono font-bold transition-all text-white ${
                      betValue === String(n) ? 'ring-2 ring-white scale-110' : ''
                    } ${n === 0 ? 'bg-green-700' : RED_NUMS.has(n) ? 'bg-red-700' : 'bg-slate-700'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bet amount */}
        <div className="mb-4">
          <div className="flex gap-2 flex-wrap mb-2">
            {BET_OPTS.map((b) => (
              <button key={b} onClick={() => setBet(b)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${bet === b ? 'bg-casino-gold text-casino-black' : 'bg-casino-black/60 border border-casino-border text-slate-400 hover:border-casino-gold/50'}`}>
                {b}
              </button>
            ))}
          </div>
          <input type="range" min={10} max={Math.min(10000, currentBalance)} step={10}
            value={bet} onChange={(e) => setBet(Number(e.target.value))} className="w-full accent-casino-gold" />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>Min: 10</span><span className="text-casino-gold font-mono">Bet: {bet.toLocaleString()}</span><span>Max: 10 000</span>
          </div>
        </div>

        <button onClick={handleSpin} disabled={spinning || bet > currentBalance}
          className="btn-gold w-full text-lg font-bold py-4">
          {spinning ? '🎡 Spinning...' : `🎡 SPIN — ${bet.toLocaleString()} coins`}
        </button>
        <p className="mt-3 text-center text-xs text-slate-500">Balance: 🪙 {currentBalance.toLocaleString()} coins</p>
      </div>
    </div>
  );
}
