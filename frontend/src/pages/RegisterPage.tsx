// src/pages/RegisterPage.tsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuthStore } from '../stores';

export default function RegisterPage() {
  const { register, isLoading } = useAuthStore();
  const navigate                = useNavigate();
  const [form, setForm]         = useState({ email: '', username: '', password: '' });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    try {
      await register(form.email, form.username, form.password);
      toast.success('🎉 Account created! You received 1 000 starting coins.');
      navigate('/dashboard');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Registration failed';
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
          <p className="text-slate-400 mt-2">Create your free account</p>
        </div>

        <div className="casino-card p-8">
          <div className="mb-6 p-3 rounded-lg bg-casino-green/10 border border-casino-green/30 text-casino-green text-sm text-center">
            🎁 Get <strong>1 000 coins FREE</strong> on registration!
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: 'email'    as const, label: 'Email',    type: 'email',    placeholder: 'your@email.com',  autoComplete: 'email'        },
              { key: 'username' as const, label: 'Username', type: 'text',     placeholder: 'lucky_player',    autoComplete: 'username'     },
              { key: 'password' as const, label: 'Password', type: 'password', placeholder: 'At least 8 chars', autoComplete: 'new-password' },
            ].map(({ key, label, type, placeholder, autoComplete }) => (
              <div key={key}>
                <label className="text-sm text-slate-400 block mb-1.5">{label}</label>
                <input
                  type={type}
                  value={form[key]}
                  onChange={set(key)}
                  className="input-field"
                  placeholder={placeholder}
                  autoComplete={autoComplete}
                  required
                />
              </div>
            ))}
            <button
              type="submit"
              disabled={isLoading}
              className="btn-gold w-full mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '⏳ Creating account...' : '🚀 Create Account'}
            </button>
          </form>

          <p className="text-center text-slate-400 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-casino-gold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
