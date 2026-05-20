// src/pages/DashboardPage.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore, useWalletStore } from '../stores';
import { gameApi } from '../services/api';

const GAMES = [
  { to: '/games/slots',     emoji: '🎰', name: 'Slot Machine', desc: 'Spin & match symbols',   rtp: '92%',  color: 'from-purple-900/40 to-purple-800/20', border: 'border-purple-700/40' },
  { to: '/games/dice',      emoji: '🎲', name: 'Dice Roll',    desc: 'Pick the exact number',   rtp: '95%',  color: 'from-blue-900/40 to-blue-800/20',   border: 'border-blue-700/40'   },
  { to: '/games/coin-flip', emoji: '🪙', name: 'Coin Flip',    desc: 'Heads or tails?',         rtp: '97%',  color: 'from-amber-900/40 to-amber-800/20', border: 'border-amber-700/40'  },
  { to: '/games/roulette',  emoji: '🎡', name: 'Roulette',     desc: 'Bet on the wheel',        rtp: '97.3%',color: 'from-red-900/40 to-red-800/20',     border: 'border-red-700/40'    },
];

interface RecentGame {
  id: string;
  gameType: string;
  betAmount: string;
  winAmount: string;
  isWin: boolean;
  multiplier: number;
  createdAt: string;
}

export default function DashboardPage() {
  const { user }                = useAuthStore();
  const { balance, totalWon, totalWagered } = useWalletStore();
  const [history, setHistory]   = useState<RecentGame[]>([]);
  const [totalPlays, setTotalPlays] = useState(0);

  useEffect(() => {
    gameApi.getHistory(1, 5)
      .then((r) => {
        const games = r.data.data?.games ?? [];
        setHistory(games);
        setTotalPlays(r.data.data?.total ?? 0);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Hero */}
      <div className="casino-card p-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(ellipse at 80% 50%, #f5c518 0%, transparent 60%)' }} />
        <div className="relative">
          <h2 className="font-display text-3xl font-bold gold-text mb-1">
            Welcome back, {user?.username}! 🎰
          </h2>
          <p className="text-slate-400 mb-6">Ready to test your luck today?</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Balance',      value: `🪙 ${parseInt(balance||'0').toLocaleString()}`,  color: 'text-casino-gold'  },
              { label: 'Total Won',    value: `🏆 ${parseInt(totalWon||'0').toLocaleString()}`,  color: 'text-casino-green' },
              { label: 'Total Bet',    value: `🎯 ${parseInt(totalWagered||'0').toLocaleString()}`, color: 'text-slate-300' },
              { label: 'Games Played', value: `🎮 ${totalPlays.toLocaleString()}`,               color: 'text-blue-400'     },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-casino-black/40 rounded-xl p-4 border border-casino-border">
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">{label}</p>
                <p className={`font-mono font-bold text-lg ${color}`}>{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Games grid */}
      <div>
        <h3 className="font-display text-xl font-semibold text-slate-200 mb-4">🎮 Games</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GAMES.map((g) => (
            <Link key={g.to} to={g.to}
              className={`casino-card p-6 border ${g.border} bg-gradient-to-br ${g.color} hover:scale-105 transition-all duration-200 group`}>
              <div className="text-4xl mb-3 group-hover:animate-bounce">{g.emoji}</div>
              <h4 className="font-semibold text-slate-200 mb-1">{g.name}</h4>
              <p className="text-xs text-slate-500 mb-3">{g.desc}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-casino-green bg-casino-green/10 px-2 py-0.5 rounded-full">
                  RTP {g.rtp}
                </span>
                <span className="text-casino-gold text-sm">Play →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      {history.length > 0 && (
        <div>
          <h3 className="font-display text-xl font-semibold text-slate-200 mb-4">📜 Recent Games</h3>
          <div className="casino-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-casino-border text-slate-500 text-xs uppercase tracking-wider">
                  <th className="text-left px-4 py-3">Game</th>
                  <th className="text-right px-4 py-3">Bet</th>
                  <th className="text-right px-4 py-3">Outcome</th>
                  <th className="text-right px-4 py-3">Result</th>
                  <th className="text-right px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {history.map((g) => (
                  <tr key={g.id} className="border-b border-casino-border/50 hover:bg-casino-card/50">
                    <td className="px-4 py-3 text-slate-300">{g.gameType.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-400">🪙 {parseInt(g.betAmount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-mono text-casino-green">
                      {g.isWin ? `+${parseInt(g.winAmount).toLocaleString()}` : `–${parseInt(g.betAmount).toLocaleString()}`}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        g.isWin ? 'bg-casino-green/20 text-casino-green' : 'bg-casino-red/20 text-casino-red'
                      }`}>
                        {g.isWin ? 'WIN' : 'LOSE'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500 text-xs">
                      {new Date(g.createdAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
