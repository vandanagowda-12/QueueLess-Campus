import React from 'react';
import {
  Clock,
  Sparkles,
  QrCode,
  ShieldCheck,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { LocationImage } from '../components/LocationImage';

export const WelcomeScreen: React.FC = () => {
  const { navigate, loginDemo } = useQueueLess();

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold text-[#0F3D8A] whitespace-nowrap shrink-0">
          QueueLess Campus
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => navigate('login')}
            className="hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Student Login
          </button>
          <button
            type="button"
            onClick={() => navigate('register')}
            className="hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => navigate('admin_login')}
            className="hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Admin Portal
          </button>
        </nav>
        <button
          type="button"
          onClick={() => void loginDemo('student')}
          className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] transition-colors whitespace-nowrap shrink-0"
        >
          Student Demo Login
        </button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-10">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-teal-700 tracking-wide">
                Intelligent Campus Queue Platform
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight text-balance">
                Predict Your Waiting Time. Save Your Valuable Time.
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Check real-time crowd levels at the Canteen, Xerox Shop, Administrative Office,
                Library, and Fees Counter before walking across campus. Join virtual queues and
                verify your digital QR token at the counter.
              </p>
            </div>

            <div className="pt-8 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void loginDemo('student')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170] transition-colors"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Student Demo Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => void loginDemo('admin')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin Demo Login</span>
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Demonstration mode uses persistent sample campus data for walkthroughs and is
                separate from production authentication.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4 text-sm">
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="inline-flex items-center gap-1 font-semibold text-[#0F3D8A] hover:underline min-h-[40px]"
                >
                  <span>Sign in with Email</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="font-semibold text-slate-700 hover:text-slate-900 min-h-[40px]"
                >
                  Create Student Account
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl overflow-hidden border border-slate-200 bg-white">
            <LocationImage
              src="/src/assets/images/campus_welcome_hero_1797487626512.jpg"
              alt="Modern college campus courtyard"
              className="w-full h-64 sm:h-80 lg:h-full object-cover"
            />
          </div>
        </section>

        {/* Core Capabilities Row */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
            <Clock className="w-6 h-6 text-[#0F3D8A]" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Live Queue & Wait Prediction
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Calculates estimated minutes from people ahead, average counter service speed, and
              number of active counters.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
            <Sparkles className="w-6 h-6 text-teal-600" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Smart Campus Recommendations
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Compares open campus facilities in real time and suggests the least crowded stop
              between classes.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
            <QrCode className="w-6 h-6 text-[#0F3D8A]" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Virtual Queue & QR Tokens
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Claim a duplicate-free digital ticket, receive turn alerts, and verify your QR token
              directly at the counter.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
