// src/pages/ProfilePage.tsx
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuthStore, useWalletStore } from '../stores';
import { walletApi, gameApi, profileApi } from '../services/api';

type Tab = 'stats' | 'history' | 'transactions';

export default function ProfilePage() {
  const { user, updateUser }                    = useAuthStore();
  const { balance, totalWon, totalWagered }     = useWalletStore();
  const [tab, setTab]                           = useState<Tab>('stats');
  const [history, setHistory]                   = useState<any[]>([]);
  const [transactions, setTransactions]         = useState<any[]>([]);
  const [editing, setEditing]                   = useState(false);
  const [newUsername, setNewUsername]           = useState(user?.username ?? '');
  const [saving, setSaving]                     = useState(false);

  useEffect(() => {
    gameApi.getHistory(1, 50).then((r) => setHistory(r.data.data?.games ?? [])).catch(() => {});
    walletApi.getTransactions(1, 50).then((r) => setTransactions(r.data.data?.transactions ?? [])).catch(() => {});
  }, []);

  const wins   = history.filter((g) => g.isWin).length;
  const losses = history.filter((g) => !g.isWin).length;
  const winRate = history.length > 0 ? ((wins / history.length) * 100).toFixed(1) : '0';

  const handleSaveProfile = async () => {
    if (!newUsername.trim()) return;
    setSaving(true);
    try {
      const { data } = await profileApi.updateMe({ username: newUsername.trim() });
      updateUser(data.data);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Update failed';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Profile header */}
      <div className="casino-card p-8">
        <div className="flex items-start gap-6">
          <div className="w-20 h-20 rounded-2xl bg-casino-gold/20 border-2 border-casino-gold/40 flex items-center justify-center text-4xl font-bold text-casino-gold">
            {user?.avatar
              ? <img src={user.avatar} alt="avatar" className="w-full h-full rounded-2xl object-cover" />
              : (user?.username?.[0]?.toUpperCase() ?? 'U')}
          </div>
          <div className="flex-1">
            {editing ? (
              <div className="flex gap-2 mb-2">
                <input
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="input-field text-lg font-bold w-48"
                  maxLength={20}
                />
                <button onClick={handleSaveProfile} disabled={saving} className="btn-gold px-4 py-2 text-sm">
                  {saving ? '...' : 'Save'}
                </button>
                <button onClick={() => setEditing(false)} className="btn-secondary px-4 py-2 text-sm">Cancel</button>
              </div>
            ) : (
              <div className="flex items-center gap-2 mb-1">
                <h2 className="font-display text-2xl font-bold text-slate-100">{user?.username}</h2>
                <button onClick={() => setEditing(true)} className="text-slate-500 hover:text-casino-gold text-sm">✏️</button>
              </div>
            )}
            <p className="text-slate-400 text-sm">{user?.email}</p>
            <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
              user?.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400' : 'bg-casino-gold/20 text-casino-gold'
            }`}>{user?.role}</span>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Balance</p>
            <p className="font-mono text-2xl font-bold text-casino-gold">🪙 {parseInt(balance||'0').toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Games Played', value: history.length,                              color: 'text-blue-400'     },
          { label: 'Win Rate',     value: `${winRate}%`,                               color: 'text-casino-green' },
          { label: 'Total Won',    value: `🪙 ${parseInt(totalWon||'0').toLocaleString()}`, color: 'text-casino-gold' },
          { label: 'Total Bet',    value: `🪙 ${parseInt(totalWagered||'0').toLocaleString()}`, color: 'text-slate-300' },
        ].map(({ label, value, color }) => (
          <div key={label} className="casino-card p-4">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">{label}</p>
            <p className={`font-bold text-lg ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="casino-card overflow-hidden">
        <div className="flex border-b border-casino-border">
          {(['stats', 'history', 'transactions'] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-3 text-sm font-medium capitalize transition-all ${
                tab === t ? 'border-b-2 border-casino-gold text-casino-gold' : 'text-slate-400 hover:text-slate-200'
              }`}>
              {t === 'stats' ? '📊 Stats' : t === 'history' ? '🎮 History' : '💰 Transactions'}
            </button>
          ))}
        </div>

        <div className="p-4">
          {tab === 'stats' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Wins',   value: wins   },
                { label: 'Losses', value: losses  },
                { label: 'Win Rate', value: `${winRate}%` },
                { label: 'Net Profit', value: `${parseInt(totalWon||'0') > parseInt(totalWagered||'0') ? '+' : ''}${(parseInt(totalWon||'0') - parseInt(totalWagered||'0')).toLocaleString()}` },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center p-3 bg-casino-black/30 rounded-xl">
                  <span className="text-slate-400 text-sm">{label}</span>
                  <span className="font-mono font-semibold text-slate-200">{value}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {history.length === 0 ? (
                <p className="text-center text-slate-500 py-8">No games played yet</p>
              ) : history.map((g: any) => (
                <div key={g.id} className={`flex items-center justify-between p-3 rounded-xl text-sm border ${
                  g.isWin ? 'bg-casino-green/5 border-casino-green/20' : 'bg-casino-black/30 border-casino-border'
                }`}>
                  <div>
                    <span className="text-slate-300 font-medium">{g.gameType.replace('_', ' ')}</span>
                    <span className="text-slate-500 text-xs ml-2">{new Date(g.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono font-semibold ${g.isWin ? 'text-casino-green' : 'text-slate-500'}`}>
                      {g.isWin ? `+${parseInt(g.winAmount).toLocaleString()}` : `–${parseInt(g.betAmount).toLocaleString()}`}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${g.isWin ? 'bg-casino-green/20 text-casino-green' : 'bg-casino-red/20 text-casino-red'}`}>
                      {g.isWin ? 'WIN' : 'LOSE'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'transactions' && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {transactions.length === 0 ? (
                <p className="text-center text-slate-500 py-8">No transactions yet</p>
              ) : transactions.map((t: any) => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-casino-black/30 text-sm border border-casino-border">
                  <div>
                    <span className="text-slate-300">{t.description || t.type}</span>
                    <p className="text-slate-500 text-xs">{new Date(t.createdAt).toLocaleString()}</p>
                  </div>
                  <span className={`font-mono font-semibold ${parseInt(t.amount) > 0 ? 'text-casino-green' : 'text-casino-red'}`}>
                    {parseInt(t.amount) > 0 ? '+' : ''}{parseInt(t.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
