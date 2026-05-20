// src/pages/games/SlotMachinePage.tsx
import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { gameApi } from '../../services/api';
import { useWalletStore } from '../../stores';

const BET_OPTIONS = [10, 25, 50, 100, 250, 500];
const SYMBOLS     = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'];

function SpinReel({ symbol, spinning }: { symbol: string; spinning: boolean }) {
  return (
    <div className="w-24 h-24 bg-casino-black/60 rounded-xl border-2 border-casino-border flex items-center justify-center overflow-hidden">
      <span className={`text-5xl select-none transition-all ${spinning ? 'animate-spin' : ''}`}>
        {spinning ? SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)] : symbol}
      </span>
    </div>
  );
}

interface GameResult {
  isWin: boolean;
  multiplier: number;
  winAmount: string;
  newBalance: string;
  result: { symbols?: string[]; winningLines?: number[]; jackpot?: boolean };
}

export default function SlotMachinePage() {
  const { balance, updateBalance } = useWalletStore();
  const [bet, setBet]           = useState(10);
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels]       = useState(['🍒', '🍋', '🔔']);
  const [last, setLast]         = useState<GameResult | null>(null);
  const [history, setHistory]   = useState<GameResult[]>([]);

  const currentBalance = parseInt(balance || '0');

  const handleSpin = useCallback(async () => {
    if (spinning || bet > currentBalance) return;
    setSpinning(true);
    setLast(null);

    // Animate reels locally while waiting for server
    const anim = setInterval(() => {
      setReels(SYMBOLS.sort(() => Math.random() - 0.5).slice(0, 3));
    }, 100);

    try {
      const res = await gameApi.playSlot(bet);
      const data = res.data.data as GameResult;

      setTimeout(() => {
        clearInterval(anim);
        const resultSymbols = (data.result.symbols ?? reels);
        setReels(resultSymbols);
        setSpinning(false);
        setLast(data);
        updateBalance(data.newBalance);
        setHistory((h) => [data, ...h].slice(0, 10));

        if (data.isWin) {
          toast.success(
            data.result.jackpot
              ? `🎉 JACKPOT! Won ${parseInt(data.winAmount).toLocaleString()} coins!`
              : `🏆 Won ${parseInt(data.winAmount).toLocaleString()} coins (${data.multiplier.toFixed(2)}×)`,
            { duration: 4000 }
          );
        } else {
          toast.error(`Lost ${bet} coins. Try again!`, { duration: 2000 });
        }
      }, 1500);
    } catch (e: unknown) {
      clearInterval(anim);
      setSpinning(false);
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Spin failed';
      toast.error(msg);
    }
  }, [spinning, bet, currentBalance, reels, updateBalance]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold gold-text">🎰 Slot Machine</h1>
        <p className="text-slate-400 mt-1">Match 3 symbols to win big!</p>
      </div>

      <div className="casino-card p-8">
        {/* Decorative lights */}
        <div className="flex justify-center gap-2 mb-6">
          {['🔴', '🟡', '🟢'].map((d, i) => (
            <span key={i} className="text-xl animate-pulse" style={{ animationDelay: `${i * 0.3}s` }}>{d}</span>
          ))}
        </div>

        {/* Reels */}
        <div className="flex justify-center gap-4 mb-6 p-4 bg-casino-black/40 rounded-2xl border border-casino-border">
          {reels.map((sym, i) => <SpinReel key={i} symbol={sym} spinning={spinning} />)}
        </div>

        {/* Result banner */}
        {last && !spinning && (
          <div className={`text-center mb-4 py-2 px-4 rounded-xl font-semibold text-sm ${
            last.isWin ? 'game-result-win' : 'game-result-lose'
          }`}>
            {last.isWin
              ? `🏆 Won ${parseInt(last.winAmount).toLocaleString()} coins (${last.multiplier.toFixed(2)}×)`
              : '😔 No match — Try again!'}
          </div>
        )}

        {/* Bet selector */}
        <div className="mb-4">
          <label className="text-xs text-slate-500 uppercase tracking-wider block mb-2">Bet Amount</label>
          <div className="flex gap-2 flex-wrap">
            {BET_OPTIONS.map((b) => (
              <button
                key={b}
                onClick={() => setBet(b)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  bet === b
                    ? 'bg-casino-gold text-casino-black'
                    : 'bg-casino-black/60 border border-casino-border text-slate-400 hover:border-casino-gold/50'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
          <input
            type="range" min={10} max={Math.min(10000, currentBalance)} step={10}
            value={bet} onChange={(e) => setBet(Number(e.target.value))}
            className="w-full mt-3 accent-casino-gold"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>Min: 10</span>
            <span className="text-casino-gold font-mono">Bet: {bet.toLocaleString()} coins</span>
            <span>Max: 10 000</span>
          </div>
        </div>

        <button
          onClick={handleSpin}
          disabled={spinning || bet > currentBalance}
          className={`btn-gold w-full text-lg font-bold py-4 ${spinning ? 'animate-pulse' : ''}`}
        >
          {spinning ? '🎰 Spinning...' : `🎰 SPIN — ${bet.toLocaleString()} coins`}
        </button>

        <p className="mt-3 text-center text-xs text-slate-500">
          Balance: 🪙 {currentBalance.toLocaleString()} coins
        </p>
      </div>

      {/* Paytable */}
      <div className="casino-card p-6">
        <h3 className="text-sm font-semibold text-slate-300 mb-3">📊 Paytable</h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            ['🍒🍒🍒', '2×'], ['🍋🍋🍋', '3×'], ['🔔🔔🔔', '5×'],
            ['⭐⭐⭐', '10×'], ['💎💎💎', '25×'], ['7️⃣7️⃣7️⃣', '100× JACKPOT'],
          ].map(([sym, pay]) => (
            <div key={sym} className="flex justify-between p-2 rounded-lg bg-casino-black/30">
              <span className="font-mono">{sym}</span>
              <span className={pay.includes('JACKPOT') ? 'text-casino-gold font-bold' : 'text-slate-400'}>{pay}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Session history */}
      {history.length > 0 && (
        <div className="casino-card p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-3">📜 Session History</h3>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className={`flex items-center justify-between p-2 rounded-lg text-sm ${
                h.isWin ? 'bg-casino-green/10 border border-casino-green/20' : 'bg-casino-black/30'
              }`}>
                <span className="font-mono">{(h.result.symbols ?? ['?','?','?']).join(' ')}</span>
                <span className={h.isWin ? 'text-casino-green font-semibold' : 'text-slate-500'}>
                  {h.isWin ? `+${parseInt(h.winAmount).toLocaleString()}` : `-${bet.toLocaleString()}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
