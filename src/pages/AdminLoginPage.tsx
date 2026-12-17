import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck, Lock, Mail } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';

export const AdminLoginPage: React.FC = () => {
  const { navigate, loginWithEmail, loginDemo } = useQueueLess();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your administrator email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password, 'admin');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-8 px-4">
      <div className="w-full max-w-md mx-auto space-y-5">
        <button
          type="button"
          onClick={() => navigate('welcome')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Welcome</span>
        </button>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold text-teal-700">Campus Operations</p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
              Administrator Sign In
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage campus locations, counters, virtual queues, and student reports.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@campus.edu"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170] disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In as Admin'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <p className="text-xs text-slate-500">
              Demonstration mode bypasses production credentials for classroom evaluation:
            </p>
            <button
              type="button"
              onClick={() => void loginDemo('admin')}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Demo Login</span>
            </button>
            <p className="text-center text-xs text-slate-500 pt-1">
              Looking for student queues?{' '}
              <button
                type="button"
                onClick={() => navigate('login')}
                className="font-semibold text-[#0F3D8A] hover:underline"
              >
                Student Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
