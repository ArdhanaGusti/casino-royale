// src/pages/games/DiceRollPage.tsx
import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { gameApi } from '../../services/api';
import { useWalletStore } from '../../stores';

const FACES    = ['⚀','⚁','⚂','⚃','⚄','⚅'];
const BET_OPTS = [10, 25, 50, 100, 250, 500];

interface DiceGameResult {
  isWin: boolean;
  multiplier: number;
  winAmount: string;
  newBalance: string;
  result: { playerChoice: number; rolledValue: number };
}

export default function DiceRollPage() {
  const { balance, updateBalance } = useWalletStore();
  const [bet, setBet]             = useState(10);
  const [choice, setChoice]       = useState(3);
  const [rolling, setRolling]     = useState(false);
  const [shown, setShown]         = useState<number | null>(null);
  const [last, setLast]           = useState<DiceGameResult | null>(null);

  const currentBalance = parseInt(balance || '0');

  const handleRoll = useCallback(async () => {
    if (rolling || bet > currentBalance) return;
    setRolling(true);
    setLast(null);

    let frame = 0;
    const anim = setInterval(() => {
      setShown(Math.floor(Math.random() * 6) + 1);
      if (++frame > 15) clearInterval(anim);
    }, 80);

    try {
      const res  = await gameApi.playDice(bet, choice);
      const data = res.data.data as DiceGameResult;

      setTimeout(() => {
        clearInterval(anim);
        setShown(data.result.rolledValue);
        setRolling(false);
        setLast(data);
        updateBalance(data.newBalance);
        if (data.isWin) {
          toast.success(`🎲 Rolled ${data.result.rolledValue}! +${parseInt(data.winAmount).toLocaleString()} coins`, { duration: 4000 });
        } else {
          toast.error(`Rolled ${data.result.rolledValue} — not ${choice}. Lost ${bet}.`, { duration: 2000 });
        }
      }, 1200);
    } catch (e: unknown) {
      clearInterval(anim);
      setRolling(false);
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Roll failed';
      toast.error(msg);
    }
  }, [rolling, bet, currentBalance, choice, updateBalance]);

  const payout = (5).toFixed(2); // dice exact-match payout: 5×

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold gold-text">🎲 Dice Roll</h1>
        <p className="text-slate-400 mt-1">Pick a number 1–6. Roll it exactly to win 5×!</p>
      </div>

      <div className="casino-card p-8">
        {/* Dice display */}
        <div className="flex justify-center mb-8">
          <span
            className={`text-9xl select-none drop-shadow-2xl transition-all ${rolling ? 'animate-bounce' : ''}`}
            style={{ filter: shown ? 'drop-shadow(0 0 20px rgba(245,197,24,0.5))' : 'none' }}
          >
            {shown ? FACES[shown - 1] : '🎲'}
          </span>
        </div>

        {/* Result banner */}
        {last && !rolling && (
          <div className={`text-center mb-6 py-3 px-4 rounded-xl font-semibold ${
            last.isWin ? 'game-result-win' : 'game-result-lose'
          }`}>
            {last.isWin
              ? `🏆 Exact match! +${parseInt(last.winAmount).toLocaleString()} coins (${last.multiplier.toFixed(2)}×)`
              : `😔 Rolled ${last.result.rolledValue}, not ${choice} — lost ${bet} coins`}
          </div>
        )}

        {/* Number pick */}
        <div className="mb-4">
          <label className="text-xs text-slate-500 uppercase tracking-wider block mb-2">Pick Your Number</label>
          <div className="flex gap-2">
            {[1,2,3,4,5,6].map((n) => (
              <button
                key={n}
                onClick={() => setChoice(n)}
                className={`flex-1 py-3 rounded-xl text-2xl transition-all ${
                  choice === n
                    ? 'bg-casino-gold text-casino-black scale-110 font-bold'
                    : 'bg-casino-black/60 border border-casino-border hover:border-casino-gold/50'
                }`}
              >
                {FACES[n - 1]}
              </button>
            ))}
          </div>
        </div>

        {/* Payout preview */}
        <div className="mb-4 p-3 bg-casino-black/30 rounded-xl border border-casino-border text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">Payout multiplier:</span>
            <span className="text-casino-gold font-mono font-bold">5.0×</span>
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-slate-400">Potential win:</span>
            <span className="text-casino-green font-mono">{(bet * 5).toLocaleString()} coins</span>
          </div>
        </div>

        {/* Bet */}
        <div className="mb-4">
          <label className="text-xs text-slate-500 uppercase tracking-wider block mb-2">Bet Amount</label>
          <div className="flex gap-2 flex-wrap mb-2">
            {BET_OPTS.map((b) => (
              <button key={b} onClick={() => setBet(b)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  bet === b ? 'bg-casino-gold text-casino-black' : 'bg-casino-black/60 border border-casino-border text-slate-400 hover:border-casino-gold/50'
                }`}>
                {b}
              </button>
            ))}
          </div>
          <input type="range" min={10} max={Math.min(10000, currentBalance)} step={10}
            value={bet} onChange={(e) => setBet(Number(e.target.value))} className="w-full accent-casino-gold" />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>Min: 10</span>
            <span className="text-casino-gold font-mono">Bet: {bet.toLocaleString()}</span>
            <span>Max: 10 000</span>
          </div>
        </div>

        <button onClick={handleRoll} disabled={rolling || bet > currentBalance}
          className="btn-gold w-full text-lg font-bold py-4">
          {rolling ? '🎲 Rolling...' : `🎲 ROLL — ${bet.toLocaleString()} coins`}
        </button>
        <p className="mt-3 text-center text-xs text-slate-500">
          Balance: 🪙 {currentBalance.toLocaleString()} coins
        </p>
      </div>
    </div>
  );
}
