// src/components/layout/Layout.tsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuthStore, useWalletStore } from '../../stores';

const NAV = [
  { to: '/dashboard',       emoji: '🏠', label: 'Dashboard'    },
  { to: '/games/slots',     emoji: '🎰', label: 'Slot Machine'  },
  { to: '/games/dice',      emoji: '🎲', label: 'Dice Roll'     },
  { to: '/games/coin-flip', emoji: '🪙', label: 'Coin Flip'     },
  { to: '/games/roulette',  emoji: '🎡', label: 'Roulette'      },
  { to: '/profile',         emoji: '👤', label: 'Profile'       },
];

export default function Layout() {
  const { user, logout } = useAuthStore();
  const { balance, fetchWallet, claimDailyBonus } = useWalletStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen]   = useState(false);
  const [claimingBonus, setClaimingBonus] = useState(false);

  useEffect(() => { fetchWallet(); }, [fetchWallet]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const handleDailyBonus = async () => {
    setClaimingBonus(true);
    try {
      const result = await claimDailyBonus();
      if (result.alreadyClaimed) {
        toast.error('Daily bonus already claimed — come back tomorrow!');
      } else {
        toast.success(`🎁 Daily bonus: +${result.coinsAwarded} coins!`, { duration: 4000 });
        fetchWallet();
      }
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      toast.error(msg ?? 'Could not claim bonus');
    } finally {
      setClaimingBonus(false);
    }
  };

  const displayBalance = parseInt(balance || '0').toLocaleString();

  return (
    <div className="flex min-h-screen bg-casino-black">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 w-64 flex flex-col
        bg-casino-dark border-r border-casino-border
        transform transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between p-6 border-b border-casino-border">
          <div>
            <h1 className="font-display text-xl font-bold gold-text">Royal Casino</h1>
            <p className="text-xs text-slate-500 mt-0.5">Virtual Gaming Platform</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">✕</button>
        </div>

        {/* Balance card */}
        <div className="mx-4 mt-4 p-4 casino-card rounded-xl">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Balance</p>
          <div className="flex items-center gap-2">
            <span className="text-casino-gold text-lg">🪙</span>
            <span className="font-mono text-xl font-bold text-casino-gold">{displayBalance}</span>
          </div>
          <button
            onClick={handleDailyBonus}
            disabled={claimingBonus}
            className="mt-3 w-full py-2 px-3 rounded-lg bg-casino-gold/10 border border-casino-gold/30
              text-casino-gold text-sm hover:bg-casino-gold/20 transition-all disabled:opacity-50"
          >
            🎁 {claimingBonus ? 'Claiming...' : 'Daily Bonus'}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto">
          {NAV.map(({ to, emoji, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-sm font-medium transition-all
                ${isActive
                  ? 'bg-casino-gold/15 text-casino-gold border border-casino-gold/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-casino-card'
                }`
              }
            >
              <span>{emoji}</span>
              {label}
            </NavLink>
          ))}

          {user?.role === 'ADMIN' && (
            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-sm font-medium
                text-purple-400 hover:bg-purple-500/10 transition-all"
            >
              🛡️ Admin Panel
            </NavLink>
          )}
        </nav>

        {/* User footer */}
        <div className="p-4 border-t border-casino-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-casino-gold/20 flex items-center justify-center text-casino-gold font-bold text-sm">
              {user?.username?.[0]?.toUpperCase() ?? 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{user?.username}</p>
              <p className="text-xs text-slate-500 truncate capitalize">{user?.role?.toLowerCase()}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-lg text-slate-400 hover:text-red-400
              hover:bg-red-400/10 transition-all text-sm"
          >
            🚪 Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-casino-border bg-casino-dark">
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 text-xl">☰</button>
          <h1 className="font-display text-lg gold-text">Royal Casino</h1>
          <div className="text-casino-gold text-sm font-mono">🪙 {displayBalance}</div>
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
