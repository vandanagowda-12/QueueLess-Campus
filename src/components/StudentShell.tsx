import React from 'react';
import {
  Home,
  Compass,
  Ticket,
  Bell,
  User,
  Sparkles,
  Activity,
  QrCode,
  FileWarning,
  Clock,
  PlusCircle,
  Star,
  LogOut,
} from 'lucide-react';
import { ScreenId } from '../models/types';
import { useQueueLess } from '../hooks/useQueueLessStore';

interface Props {
  title: string;
  children: React.ReactNode;
}

export const StudentShell: React.FC<Props> = ({ title, children }) => {
  const {
    screen,
    studentProfileSection,
    navigate,
    unreadCount,
    currentUser,
    logout,
    isFirebaseMode,
  } = useQueueLess();

  const bottomTabs: {
    id: ScreenId;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'student_home', label: 'Home', mobileLabel: 'Home', icon: Home },
    { id: 'student_explore', label: 'Campus Locations', mobileLabel: 'Locations', icon: Compass },
    { id: 'student_tokens', label: 'My Tokens', mobileLabel: 'My Tokens', icon: Ticket },
    { id: 'student_notifications', label: 'Notifications', mobileLabel: 'Alerts', icon: Bell },
    { id: 'student_profile', label: 'Profile', mobileLabel: 'Profile', icon: User },
  ];

  const secondaryLinks: {
    id: ScreenId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    action?: () => void;
    isActive?: () => boolean;
  }[] = [
    { id: 'student_live_monitoring', label: 'Live Queues', shortLabel: 'Live Queues', icon: Activity },
    {
      id: 'student_wait_prediction',
      label: 'Waiting-Time Prediction',
      shortLabel: 'Wait Prediction',
      icon: Clock,
    },
    {
      id: 'student_recommendations',
      label: 'Smart Recommendations',
      shortLabel: 'Recommendations',
      icon: Sparkles,
    },
    { id: 'student_join_queue', label: 'Join Queue', shortLabel: 'Join Queue', icon: PlusCircle },
    {
      id: 'student_qr',
      label: 'Digital Token QR Code',
      shortLabel: 'QR Code',
      icon: QrCode,
    },
    { id: 'student_reports', label: 'Reports', shortLabel: 'Reports', icon: FileWarning },
    {
      id: 'student_profile',
      label: 'Feedback',
      shortLabel: 'Feedback',
      icon: Star,
      action: () => navigate('student_profile', { studentProfileSection: 'feedback' }),
      isActive: () => screen === 'student_profile' && studentProfileSection === 'feedback',
    },
  ];

  const isTabActive = (tabId: ScreenId) => {
    if (tabId === 'student_profile') {
      return screen === 'student_profile' && studentProfileSection !== 'feedback';
    }
    if (screen === tabId) return true;
    if (tabId === 'student_explore' && screen === 'student_location_details') {
      return true;
    }
    if (tabId === 'student_tokens' && screen === 'student_ticket') return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col lg:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => navigate('student_home')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#0F3D8A] text-white flex items-center justify-center font-display font-bold text-base">
              Q
            </div>
            <div>
              <span className="font-display font-bold text-slate-900 text-base block leading-tight">
                QueueLess Campus
              </span>
              <span className="text-[11px] text-teal-700 font-medium block">
                Student Portal · {isFirebaseMode ? 'Firebase Live' : 'Demo Mode'}
              </span>
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          <nav className="space-y-1">
            {bottomTabs.map((item) => {
              const Icon = item.icon;
              const active = isTabActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    item.id === 'student_profile'
                      ? navigate('student_profile', { studentProfileSection: 'profile' })
                      : navigate(item.id)
                  }
                  className={`w-full flex items-center justify-between px-3 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#0F3D8A] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'student_notifications' && unreadCount > 0 && (
                    <span
                      className={`font-mono-num text-xs px-1.5 py-0.5 rounded-md ${
                        active ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-100">
            <p className="px-3 text-xs font-semibold text-slate-400 mb-2">Queue Services</p>
            <nav className="space-y-1">
              {secondaryLinks.map((item) => {
                const Icon = item.icon;
                const active = item.isActive ? item.isActive() : screen === item.id;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => (item.action ? item.action() : navigate(item.id))}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-teal-50 text-teal-800 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 space-y-2.5">
          {currentUser && (
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-900 truncate">{currentUser.fullName}</p>
              <p className="font-mono-num text-slate-500">{currentUser.studentId}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors"
          >
            <LogOut className="w-4 h-4 text-slate-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Compact Mobile Header (52px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('student_home')}
            className="font-display font-bold text-base text-[#0F3D8A] whitespace-nowrap shrink-0"
          >
            QueueLess
          </button>
          <span className="text-sm font-semibold text-slate-800 truncate">{title}</span>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </header>

        {/* Mobile Quick Student Tools Strip */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto">
          {secondaryLinks.map((item) => {
            const Icon = item.icon;
            const active = item.isActive ? item.isActive() : screen === item.id;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => (item.action ? item.action() : navigate(item.id))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F3D8A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-white border-b border-slate-200 px-8 items-center justify-between gap-8 sticky top-0 z-20">
          <h1 className="font-display text-lg font-semibold text-slate-900 truncate">{title}</h1>
          <div className="flex items-center gap-5 text-sm">
            <button
              type="button"
              onClick={() => navigate('student_recommendations')}
              className="text-slate-600 hover:text-[#0F3D8A] font-medium whitespace-nowrap shrink-0"
            >
              Recommendations
            </button>
            <button
              type="button"
              onClick={() => navigate('student_qr')}
              className="text-slate-600 hover:text-[#0F3D8A] font-medium whitespace-nowrap shrink-0"
            >
              Digital Token QR Code
            </button>
            <button
              type="button"
              onClick={() => navigate('student_reports')}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] transition-colors whitespace-nowrap shrink-0"
            >
              Report Queue Issue
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Thumb Navigation Bar (5 tabs, 60px high) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        aria-label="Student bottom navigation"
      >
        <div className="grid grid-cols-5 h-[60px]">
          {bottomTabs.map((item) => {
            const Icon = item.icon;
            const active = isTabActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.id === 'student_profile'
                    ? navigate('student_profile', { studentProfileSection: 'profile' })
                    : navigate(item.id)
                }
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  active ? 'text-[#0F3D8A]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.id === 'student_notifications' && unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white font-mono-num text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-semibold mt-1 tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
