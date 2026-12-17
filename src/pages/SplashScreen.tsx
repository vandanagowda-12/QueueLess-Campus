import React from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';

export const SplashScreen: React.FC = () => {
  const { navigate, currentUser } = useQueueLess();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B2C66] via-[#0F3D8A] to-[#0D9488] text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 rounded-3xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center mb-6 shadow-xl">
        <Clock className="w-10 h-10 text-teal-200" />
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
        QueueLess Campus
      </h1>
      <p className="text-sm sm:text-base text-blue-100 mt-2 max-w-md">
        Predict Your Waiting Time. Save Your Valuable Time.
      </p>
      <button
        type="button"
        onClick={() =>
          navigate(
            currentUser
              ? currentUser.role === 'admin'
                ? 'admin_dashboard'
                : 'student_home'
              : 'welcome'
          )
        }
        className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-white text-[#0F3D8A] text-sm font-semibold hover:bg-blue-50 transition-colors"
      >
        <span>Continue</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
