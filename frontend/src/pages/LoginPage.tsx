// src/pages/LoginPage.tsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuthStore } from '../stores';

export default function LoginPage() {
  const { login, isLoading } = useAuthStore();
  const navigate             = useNavigate();
  const [email, setEmail]    = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      toast.success('Welcome back! 🎰');
      navigate('/dashboard');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Login failed';
      toast.error(msg);
    }
  };

  return (
    <div
      className="min-h-screen bg-casino-black flex items-center justify-center p-4"
      style={{ backgroundImage: 'radial-gradient(ellipse at 50% 50%, rgba(245,197,24,0.05) 0%, transparent 70%)' }}
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4 animate-bounce">🎰</div>
          <h1 className="font-display text-4xl font-bold gold-text">Royal Casino</h1>
          <p className="text-slate-400 mt-2">Sign in to play</p>
        </div>

        <div className="casino-card p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm text-slate-400 block mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="your@email.com"
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label className="text-sm text-slate-400 block mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="btn-gold w-full mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '⏳ Signing in...' : '🎮 Sign In'}
            </button>
          </form>

          {/* Google OAuth */}
          <div className="mt-4">
            <a
              href="/api/auth/google"
              className="btn-secondary w-full flex items-center justify-center gap-2"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </a>
          </div>

          <p className="text-center text-slate-400 text-sm mt-6">
            No account?{' '}
            <Link to="/register" className="text-casino-gold hover:underline">
              Register here
            </Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-4 p-3 rounded-lg bg-casino-black/50 border border-casino-border text-xs text-slate-500 space-y-1">
            <p>
              Demo player:{' '}
              <button onClick={() => { setEmail('player@casino.local'); setPassword('Player123!'); }}
                className="text-slate-300 hover:text-casino-gold underline cursor-pointer">
                player@casino.local / Player123!
              </button>
            </p>
            <p>
              Admin:{' '}
              <button onClick={() => { setEmail('admin@casino.local'); setPassword('Admin123!'); }}
                className="text-slate-300 hover:text-casino-gold underline cursor-pointer">
                admin@casino.local / Admin123!
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
