// src/pages/AdminPage.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';

type Tab = 'dashboard' | 'users' | 'settings' | 'transactions';

const GAME_KEYS: { gameType: string; label: string; settingKey: string }[] = [
  { gameType: 'SLOT_MACHINE', label: '🎰 Slot Machine', settingKey: 'game.slot.winRate'     },
  { gameType: 'DICE_ROLL',    label: '🎲 Dice Roll',    settingKey: 'game.dice.winRate'     },
  { gameType: 'COIN_FLIP',    label: '🪙 Coin Flip',    settingKey: 'game.coinflip.winRate' },
];

const RTP_KEYS: { label: string; settingKey: string }[] = [
  { label: '🎰 Slot RTP',     settingKey: 'game.slot.rtp'       },
  { label: '🎲 Dice RTP',     settingKey: 'game.dice.rtp'       },
  { label: '🪙 CoinFlip RTP', settingKey: 'game.coinflip.rtp'   },
  { label: '🎡 Roulette RTP', settingKey: 'game.roulette.rtp'   },
];

export default function AdminPage() {
  const [tab, setTab]               = useState<Tab>('dashboard');
  const [users, setUsers]           = useState<any[]>([]);
  const [settings, setSettings]     = useState<Record<string, string>>({});
  const [transactions, setTransactions] = useState<any[]>([]);
  const [editValues, setEditValues] = useState<Record<string, string>>({});

  // Coin adjustment form
  const [adjustId, setAdjustId]     = useState('');
  const [adjustAmt, setAdjustAmt]   = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    adminApi.getUsers().then((r) => setUsers(r.data.data?.users ?? [])).catch(() => {});
    adminApi.getSettings().then((r) => {
      const s = r.data.data as Record<string, string>;
      setSettings(s);
      setEditValues(s);
    }).catch(() => {});
    adminApi.getTransactions().then((r) => setTransactions(r.data.data?.transactions ?? [])).catch(() => {});
  }, []);

  const handleBanToggle = async (user: any) => {
    try {
      if (user.isBanned) {
        await adminApi.unbanUser(user.id);
        toast.success(`${user.username} unbanned`);
      } else {
        const reason = window.prompt(`Reason for banning ${user.username}:`);
        if (!reason) return;
        await adminApi.banUser(user.id, reason);
        toast.success(`${user.username} banned`);
      }
      const r = await adminApi.getUsers();
      setUsers(r.data.data?.users ?? []);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Action failed';
      toast.error(msg);
    }
  };

  const handleAdjust = async () => {
    if (!adjustId || !adjustAmt) { toast.error('User ID and amount are required'); return; }
    try {
      await adminApi.adjustBalance(adjustId, parseInt(adjustAmt), adjustReason || 'Admin adjustment');
      toast.success('Balance adjusted!');
      setAdjustId(''); setAdjustAmt(''); setAdjustReason('');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Adjustment failed';
      toast.error(msg);
    }
  };

  const handleSaveSetting = async (key: string) => {
    const val = editValues[key];
    if (val === undefined) return;
    const num = parseFloat(val);
    if (isNaN(num) || num < 0 || num > 1) {
      toast.error('Value must be a number between 0 and 1'); return;
    }
    try {
      await adminApi.updateSetting(key, val);
      setSettings((s) => ({ ...s, [key]: val }));
      toast.success(`Updated ${key} → ${val}`);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Save failed';
      toast.error(msg);
    }
  };

  const TABS: { key: Tab; label: string }[] = [
    { key: 'dashboard',    label: '📊 Dashboard'    },
    { key: 'users',        label: '👥 Users'        },
    { key: 'settings',     label: '⚙️ Settings'    },
    { key: 'transactions', label: '💰 Transactions' },
  ];

  return (
    <div className="min-h-screen bg-casino-black p-4 lg:p-8">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-purple-400">🛡️ Admin Panel</h1>
            <p className="text-slate-400 mt-1">Manage users, games, and settings</p>
          </div>
          <Link to="/dashboard" className="btn-secondary text-sm">← Back to Casino</Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                tab === t.key
                  ? 'bg-purple-600 text-white'
                  : 'bg-casino-card border border-casino-border text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Dashboard ── */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Users',    value: users.length,           color: 'text-blue-400'     },
                { label: 'Active Users',   value: users.filter((u) => !u.isBanned).length, color: 'text-casino-green' },
                { label: 'Banned Users',   value: users.filter((u) => u.isBanned).length,  color: 'text-casino-red'   },
                { label: 'Transactions',   value: transactions.length,    color: 'text-casino-gold'  },
              ].map(({ label, value, color }) => (
                <div key={label} className="casino-card p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">{label}</p>
                  <p className={`font-bold text-3xl ${color}`}>{value}</p>
                </div>
              ))}
            </div>

            <div className="casino-card p-6">
              <h3 className="font-semibold text-slate-200 mb-4">Current Game Settings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                {Object.entries(settings).map(([k, v]) => (
                  <div key={k} className="flex justify-between p-3 bg-casino-black/30 rounded-xl border border-casino-border">
                    <span className="font-mono text-slate-400 text-xs">{k}</span>
                    <span className="font-mono font-bold text-casino-gold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Users ── */}
        {tab === 'users' && (
          <div className="space-y-6">
            {/* Coin adjustment */}
            <div className="casino-card p-6">
              <h3 className="font-semibold text-slate-200 mb-4">💰 Adjust User Balance</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  value={adjustId} onChange={(e) => setAdjustId(e.target.value)}
                  className="input-field text-sm" placeholder="User ID (UUID)"
                />
                <input
                  type="number" value={adjustAmt} onChange={(e) => setAdjustAmt(e.target.value)}
                  className="input-field text-sm" placeholder="Amount (+500 or -200)"
                />
                <input
                  value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)}
                  className="input-field text-sm" placeholder="Reason (optional)"
                />
                <button onClick={handleAdjust} className="btn-gold text-sm">Adjust Balance</button>
              </div>
              <p className="text-xs text-slate-500 mt-2">Positive = add coins, Negative = remove coins</p>
            </div>

            {/* User table */}
            <div className="casino-card overflow-hidden">
              <div className="p-4 border-b border-casino-border flex items-center justify-between">
                <h3 className="font-semibold text-slate-200">All Users ({users.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500 uppercase border-b border-casino-border bg-casino-black/20">
                      <th className="text-left px-4 py-3">User</th>
                      <th className="text-left px-4 py-3">Email</th>
                      <th className="text-left px-4 py-3 font-mono text-xs">ID</th>
                      <th className="text-center px-4 py-3">Role</th>
                      <th className="text-center px-4 py-3">Status</th>
                      <th className="text-center px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u: any) => (
                      <tr key={u.id} className="border-b border-casino-border/50 hover:bg-casino-card/50">
                        <td className="px-4 py-3 font-medium text-slate-200">{u.username}</td>
                        <td className="px-4 py-3 text-slate-400 text-xs">{u.email}</td>
                        <td className="px-4 py-3 font-mono text-slate-600 text-xs">
                          <button
                            onClick={() => { navigator.clipboard?.writeText(u.id); toast.success('ID copied'); }}
                            className="hover:text-casino-gold transition-colors"
                            title="Click to copy full ID"
                          >
                            {u.id.slice(0, 8)}…
                          </button>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            u.role === 'ADMIN'
                              ? 'bg-purple-500/20 text-purple-400'
                              : 'bg-casino-gold/20 text-casino-gold'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            u.isBanned
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-casino-green/20 text-casino-green'
                          }`}>
                            {u.isBanned ? 'Banned' : 'Active'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {u.role !== 'ADMIN' && (
                            <button
                              onClick={() => handleBanToggle(u)}
                              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                                u.isBanned
                                  ? 'bg-casino-green/20 text-casino-green hover:bg-casino-green/30'
                                  : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                              }`}
                            >
                              {u.isBanned ? 'Unban' : 'Ban'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── Settings ── */}
        {tab === 'settings' && (
          <div className="space-y-6">
            {/* Win rates */}
            <div className="casino-card p-6">
              <h3 className="font-semibold text-slate-200 mb-1">🎮 Win Rates</h3>
              <p className="text-xs text-slate-500 mb-4">
                Probability of winning a single round (0.0 = never win, 1.0 = always win).
                Changes take effect immediately — no restart needed.
              </p>
              <div className="space-y-4">
                {GAME_KEYS.map(({ label, settingKey }) => (
                  <div key={settingKey} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div className="md:col-span-1">
                      <p className="text-sm text-slate-300 font-medium">{label}</p>
                      <p className="text-xs text-slate-500 font-mono">{settingKey}</p>
                      <p className="text-xs text-casino-gold mt-0.5">
                        Current: <strong>{settings[settingKey] ?? '—'}</strong>
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="number"
                        min="0" max="1" step="0.01"
                        value={editValues[settingKey] ?? settings[settingKey] ?? ''}
                        onChange={(e) => setEditValues((v) => ({ ...v, [settingKey]: e.target.value }))}
                        className="input-field text-sm"
                        placeholder="0.00 – 1.00"
                      />
                    </div>
                    <button
                      onClick={() => handleSaveSetting(settingKey)}
                      className="btn-gold text-sm py-2"
                    >
                      Save
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* RTP settings */}
            <div className="casino-card p-6">
              <h3 className="font-semibold text-slate-200 mb-1">💰 RTP (Return To Player)</h3>
              <p className="text-xs text-slate-500 mb-4">
                Payout multiplier applied to winnings (0.5 = 50% RTP, 1.0 = 100% RTP).
                This scales how much players win when they do win.
              </p>
              <div className="space-y-4">
                {RTP_KEYS.map(({ label, settingKey }) => (
                  <div key={settingKey} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div className="md:col-span-1">
                      <p className="text-sm text-slate-300 font-medium">{label}</p>
                      <p className="text-xs text-slate-500 font-mono">{settingKey}</p>
                      <p className="text-xs text-casino-gold mt-0.5">
                        Current: <strong>{settings[settingKey] ?? '—'}</strong>
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="number"
                        min="0.5" max="1.0" step="0.001"
                        value={editValues[settingKey] ?? settings[settingKey] ?? ''}
                        onChange={(e) => setEditValues((v) => ({ ...v, [settingKey]: e.target.value }))}
                        className="input-field text-sm"
                        placeholder="0.500 – 1.000"
                      />
                    </div>
                    <button
                      onClick={() => handleSaveSetting(settingKey)}
                      className="btn-gold text-sm py-2"
                    >
                      Save
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* All settings table */}
            <div className="casino-card overflow-hidden">
              <div className="p-4 border-b border-casino-border">
                <h3 className="font-semibold text-slate-200">All Settings in Database</h3>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 uppercase border-b border-casino-border bg-casino-black/20">
                    <th className="text-left px-4 py-3">Key</th>
                    <th className="text-left px-4 py-3">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(settings).map(([k, v]) => (
                    <tr key={k} className="border-b border-casino-border/50">
                      <td className="px-4 py-3 font-mono text-slate-300 text-xs">{k}</td>
                      <td className="px-4 py-3 font-mono text-casino-gold font-bold">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Transactions ── */}
        {tab === 'transactions' && (
          <div className="casino-card overflow-hidden">
            <div className="p-4 border-b border-casino-border">
              <h3 className="font-semibold text-slate-200">All Transactions ({transactions.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 uppercase border-b border-casino-border bg-casino-black/20">
                    <th className="text-left px-4 py-3">User ID</th>
                    <th className="text-left px-4 py-3">Type</th>
                    <th className="text-right px-4 py-3">Amount</th>
                    <th className="text-right px-4 py-3">Balance After</th>
                    <th className="text-left px-4 py-3">Description</th>
                    <th className="text-right px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t: any) => (
                    <tr key={t.id} className="border-b border-casino-border/50 hover:bg-casino-card/50">
                      <td className="px-4 py-3 font-mono text-slate-500 text-xs">{t.userId?.slice(0, 8)}…</td>
                      <td className="px-4 py-3 text-slate-300 text-xs">{t.type}</td>
                      <td className={`px-4 py-3 text-right font-mono font-semibold ${
                        parseInt(t.amount) > 0 ? 'text-casino-green' : 'text-casino-red'
                      }`}>
                        {parseInt(t.amount) > 0 ? '+' : ''}{parseInt(t.amount).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-400 text-xs">
                        {parseInt(t.balanceAfter ?? '0').toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs max-w-xs truncate">{t.description ?? '—'}</td>
                      <td className="px-4 py-3 text-right text-slate-500 text-xs whitespace-nowrap">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
