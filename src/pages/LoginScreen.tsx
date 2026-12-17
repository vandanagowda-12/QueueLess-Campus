import React, { useState } from 'react';
import { ArrowLeft, Mail, Lock, GraduationCap, ShieldCheck } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';

export const LoginScreen: React.FC = () => {
  const { navigate, loginWithEmail, loginDemo, resetPassword } = useQueueLess();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [resetEmail, setResetEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.trim() || !password) {
      setError('Please enter your college email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setError('Enter a valid college email address.');
      return;
    }
    setSubmitting(true);
    try {
      const msg = await resetPassword(resetEmail);
      setInfo(msg);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col justify-center py-8 px-4">
      <div className="w-full max-w-md mx-auto space-y-5">
        <button
          type="button"
          onClick={() => navigate('welcome')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Welcome</span>
        </button>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Student Sign In' : 'Reset Password'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {mode === 'login'
                ? 'Sign in with your college email to track queues and virtual tokens.'
                : 'Enter your registered college email to reset your password.'}
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {info && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
              {info}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  College Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@campus.edu"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/30 focus:border-[#0F3D8A]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-xs font-semibold text-[#0F3D8A] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/30 focus:border-[#0F3D8A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Registered College Email
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="student.demo@campus.edu"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/30 focus:border-[#0F3D8A]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170] disabled:opacity-60 transition-colors"
              >
                Send Password Reset
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Back to Sign In
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-slate-500">
              Instant Demonstration Access (Sample Data)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void loginDemo('student')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl bg-blue-50 text-[#0F3D8A] text-xs font-semibold hover:bg-blue-100 transition-colors"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Student Demo Login</span>
              </button>
              <button
                type="button"
                onClick={() => void loginDemo('admin')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Demo Login</span>
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-slate-600 space-y-1.5">
            <p>
              New student on campus?{' '}
              <button
                type="button"
                onClick={() => navigate('register')}
                className="font-semibold text-[#0F3D8A] hover:underline"
              >
                Create an account
              </button>
            </p>
            <p>
              Campus staff or administrator?{' '}
              <button
                type="button"
                onClick={() => navigate('admin_login')}
                className="font-semibold text-teal-700 hover:underline"
              >
                Open Admin Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
