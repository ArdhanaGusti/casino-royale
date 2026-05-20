// src/pages/games/CoinFlipPage.tsx
import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { gameApi } from '../../services/api';
import { useWalletStore } from '../../stores';

const BET_OPTS = [10, 25, 50, 100, 250, 500];

interface CoinResult {
  isWin: boolean;
  multiplier: number;
  winAmount: string;
  newBalance: string;
  result: { playerChoice: 'HEADS' | 'TAILS'; outcome: 'HEADS' | 'TAILS' };
}

export default function CoinFlipPage() {
  const { balance, updateBalance } = useWalletStore();
  const [bet, setBet]             = useState(10);
  const [choice, setChoice]       = useState<'HEADS' | 'TAILS'>('HEADS');
  const [flipping, setFlipping]   = useState(false);
  const [last, setLast]           = useState<CoinResult | null>(null);
  const currentBalance            = parseInt(balance || '0');

  const handleFlip = useCallback(async () => {
    if (flipping || bet > currentBalance) return;
    setFlipping(true);
    setLast(null);
    try {
      const res  = await gameApi.playCoinFlip(bet, choice);
      const data = res.data.data as CoinResult;
      setTimeout(() => {
        setFlipping(false);
        setLast(data);
        updateBalance(data.newBalance);
        if (data.isWin) {
          toast.success(`🪙 ${data.result.outcome}! +${parseInt(data.winAmount).toLocaleString()} coins`, { duration: 4000 });
        } else {
          toast.error(`${data.result.outcome} — wrong call. Lost ${bet} coins.`, { duration: 2000 });
        }
      }, 1000);
    } catch (e: unknown) {
      setFlipping(false);
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Flip failed';
      toast.error(msg);
    }
  }, [flipping, bet, currentBalance, choice, updateBalance]);

  const outcome = last?.result.outcome;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold gold-text">🪙 Coin Flip</h1>
        <p className="text-slate-400 mt-1">Heads or Tails? Win ~2× your bet!</p>
      </div>
      <div className="casino-card p-8">
        {/* Coin */}
        <div className="flex justify-center mb-8">
          <div className={`w-36 h-36 rounded-full flex items-center justify-center text-6xl shadow-2xl border-4 transition-all duration-700
            ${flipping ? 'animate-spin border-casino-gold' : ''}
            ${!flipping && outcome === 'HEADS' ? 'border-casino-gold bg-casino-gold/20' : ''}
            ${!flipping && outcome === 'TAILS' ? 'border-slate-400 bg-slate-400/10' : ''}
            ${!flipping && !outcome ? 'border-casino-border bg-casino-card' : ''}`}>
            {flipping ? '🪙' : outcome === 'HEADS' ? '👑' : outcome === 'TAILS' ? '🦅' : '🪙'}
          </div>
        </div>

        {last && !flipping && (
          <div className={`text-center mb-6 py-3 px-4 rounded-xl font-semibold ${last.isWin ? 'game-result-win' : 'game-result-lose'}`}>
            {last.isWin
              ? `🏆 ${last.result.outcome}! +${parseInt(last.winAmount).toLocaleString()} coins (${last.multiplier.toFixed(2)}×)`
              : `😔 ${last.result.outcome} — you called ${choice}. Lost ${bet} coins.`}
          </div>
        )}

        {/* Choice */}
        <div className="mb-6">
          <label className="text-xs text-slate-500 uppercase tracking-wider block mb-2">Your Prediction</label>
          <div className="grid grid-cols-2 gap-3">
            {(['HEADS','TAILS'] as const).map((side) => (
              <button key={side} onClick={() => setChoice(side)}
                className={`py-4 rounded-xl text-xl font-medium transition-all ${
                  choice === side ? 'bg-casino-gold text-casino-black scale-105' : 'bg-casino-black/60 border border-casino-border text-slate-300 hover:border-casino-gold/50'
                }`}>
                {side === 'HEADS' ? '👑 Heads' : '🦅 Tails'}
              </button>
            ))}
          </div>
        </div>

        {/* Odds */}
        <div className="mb-4 p-3 bg-casino-black/30 rounded-xl border border-casino-border text-sm">
          <div className="flex justify-between"><span className="text-slate-400">Win chance:</span><span className="text-casino-gold font-mono">~47%</span></div>
          <div className="flex justify-between mt-1"><span className="text-slate-400">Payout:</span><span className="text-casino-green font-mono">~2.06×</span></div>
          <div className="flex justify-between mt-1"><span className="text-slate-400">Potential win:</span><span className="text-casino-green font-mono">{Math.floor(bet * 2.06).toLocaleString()} coins</span></div>
        </div>

        {/* Bet */}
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

        <button onClick={handleFlip} disabled={flipping || bet > currentBalance}
          className="btn-gold w-full text-lg font-bold py-4">
          {flipping ? '🪙 Flipping...' : `🪙 FLIP — ${bet.toLocaleString()} coins`}
        </button>
        <p className="mt-3 text-center text-xs text-slate-500">Balance: 🪙 {currentBalance.toLocaleString()} coins</p>
      </div>
    </div>
  );
}
