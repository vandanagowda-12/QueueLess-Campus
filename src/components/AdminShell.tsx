import React from 'react';
import {
  LayoutDashboard,
  MapPin,
  MonitorCheck,
  ListOrdered,
  Ticket,
  FileText,
  BarChart3,
  Settings,
  QrCode,
  Megaphone,
  MessageSquare,
  LogOut,
} from 'lucide-react';
import { ScreenId } from '../models/types';
import { useQueueLess } from '../hooks/useQueueLessStore';

interface Props {
  title: string;
  children: React.ReactNode;
}

export const AdminShell: React.FC<Props> = ({ title, children }) => {
  const {
    screen,
    adminLocTab,
    adminQueueTab,
    navigate,
    db,
    currentUser,
    logout,
    isFirebaseMode,
  } = useQueueLess();

  const pendingReports = Object.values(db.queueReports || {}).filter(
    (r) => r.status === 'Pending'
  ).length;

  const mainNav: {
    id: ScreenId;
    key: string;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    action: () => void;
    isActive: () => boolean;
  }[] = [
    {
      id: 'admin_dashboard',
      key: 'dashboard',
      label: 'Admin Control Centre',
      shortLabel: 'Control',
      icon: LayoutDashboard,
      action: () => navigate('admin_dashboard'),
      isActive: () => screen === 'admin_dashboard',
    },
    {
      id: 'admin_verify',
      key: 'verify',
      label: 'QR Token Verification',
      shortLabel: 'QR Verify',
      icon: QrCode,
      action: () => navigate('admin_verify'),
      isActive: () => screen === 'admin_verify',
    },
    {
      id: 'admin_locations',
      key: 'locations',
      label: 'Location Management',
      shortLabel: 'Locations',
      icon: MapPin,
      action: () => navigate('admin_locations', { adminLocTab: 'locations' }),
      isActive: () => screen === 'admin_locations' && adminLocTab === 'locations',
    },
    {
      id: 'admin_locations',
      key: 'counters',
      label: 'Counter Management',
      shortLabel: 'Counters',
      icon: MonitorCheck,
      action: () => navigate('admin_locations', { adminLocTab: 'counters' }),
      isActive: () => screen === 'admin_locations' && adminLocTab === 'counters',
    },
    {
      id: 'admin_queue',
      key: 'queues',
      label: 'Queue Management',
      shortLabel: 'Queues',
      icon: ListOrdered,
      action: () => navigate('admin_queue', { adminQueueTab: 'queues' }),
      isActive: () => screen === 'admin_queue' && adminQueueTab === 'queues',
    },
    {
      id: 'admin_queue',
      key: 'tokens',
      label: 'Token Management',
      shortLabel: 'Tokens',
      icon: Ticket,
      action: () => navigate('admin_queue', { adminQueueTab: 'tokens' }),
      isActive: () => screen === 'admin_queue' && adminQueueTab === 'tokens',
    },
    {
      id: 'admin_reports',
      key: 'reports',
      label: 'Reports Management',
      shortLabel: 'Reports',
      icon: FileText,
      badge: pendingReports,
      action: () => navigate('admin_reports'),
      isActive: () => screen === 'admin_reports',
    },
    {
      id: 'admin_notifications',
      key: 'notifications',
      label: 'Notifications',
      shortLabel: 'Alerts',
      icon: Megaphone,
      action: () => navigate('admin_notifications'),
      isActive: () => screen === 'admin_notifications',
    },
    {
      id: 'admin_analytics',
      key: 'analytics',
      label: 'Analytics',
      shortLabel: 'Analytics',
      icon: BarChart3,
      action: () => navigate('admin_analytics'),
      isActive: () => screen === 'admin_analytics',
    },
  ];

  const toolNav: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'admin_feedback', label: 'Student Feedback', icon: MessageSquare },
    { id: 'admin_settings', label: 'Settings', icon: Settings },
  ];

  const mobileBottomNav = [
    mainNav[0], // Control Centre
    mainNav[1], // QR Verify
    mainNav[2], // Locations
    mainNav[4], // Queues
    mainNav[6], // Reports
    mainNav[8], // Analytics
  ];

  const mobileTopTools = [
    mainNav[3], // Counter Management
    mainNav[5], // Token Management
    mainNav[7], // Notifications
    { id: 'admin_feedback' as ScreenId, key: 'feedback', label: 'Student Feedback', shortLabel: 'Feedback', icon: MessageSquare, action: () => navigate('admin_feedback'), isActive: () => screen === 'admin_feedback' },
    { id: 'admin_settings' as ScreenId, key: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings, action: () => navigate('admin_settings'), isActive: () => screen === 'admin_settings' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-800">
          <button
            type="button"
            onClick={() => navigate('admin_dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center font-display font-bold text-base">
              Q
            </div>
            <div>
              <span className="font-display font-bold text-white text-sm block leading-tight">
                Admin Control Centre
              </span>
              <span className="text-[11px] text-teal-300 font-medium block">
                {isFirebaseMode ? 'Firebase RTDB' : 'Demo Workspace'}
              </span>
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          <nav className="space-y-1">
            {mainNav.map((item) => {
              const Icon = item.icon;
              const active = item.isActive();
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.action}
                  className={`w-full flex items-center justify-between px-3 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#0F3D8A] text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono-num text-xs px-1.5 py-0.5 rounded-md bg-amber-500 text-slate-950 font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-800">
            <p className="px-3 text-xs font-semibold text-slate-400 mb-2">System & Feedback</p>
            <nav className="space-y-1">
              {toolNav.map((item) => {
                const Icon = item.icon;
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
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

        <div className="p-4 border-t border-slate-800 space-y-2">
          {currentUser && (
            <p className="text-xs text-slate-400 truncate px-1">{currentUser.fullName}</p>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
          >
            <LogOut className="w-4 h-4 text-teal-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-slate-900 text-white px-4 flex items-center justify-between gap-3">
          <span className="font-display font-bold text-sm truncate">Admin · {title}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-800 text-xs font-semibold text-teal-300"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Mobile Secondary Operations Tools Bar */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto">
          {mobileTopTools.map((item) => {
            const Icon = item.icon;
            const active = item.isActive();
            return (
              <button
                key={item.key}
                type="button"
                onClick={item.action}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-white border-b border-slate-200 px-8 items-center justify-between gap-8 sticky top-0 z-20">
          <div className="text-sm text-slate-500 flex items-center gap-2">
            <span>Admin Control Centre</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900">{title}</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('admin_verify')}
              className="text-sm font-medium text-slate-600 hover:text-[#0F3D8A] whitespace-nowrap shrink-0"
            >
              QR Token Verification
            </button>
            <button
              type="button"
              onClick={() => navigate('admin_notifications')}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
            >
              Send Announcement
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav (6 Admin sections) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900 border-t border-slate-800 pb-safe"
        aria-label="Admin bottom navigation"
      >
        <div className="grid grid-cols-6 h-[60px]">
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            const active = item.isActive();
            return (
              <button
                key={item.key}
                type="button"
                onClick={item.action}
                className={`relative flex flex-col items-center justify-center min-h-[44px] ${
                  active ? 'text-teal-400' : 'text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[9px] font-medium mt-1 truncate max-w-[56px]">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
