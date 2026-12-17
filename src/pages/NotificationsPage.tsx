import React, { useState } from 'react';
import { Bell, BellRing, CheckCheck, Trash2 } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { dataService } from '../services/dataService';

export const NotificationsPage: React.FC = () => {
  const {
    currentUser,
    userNotifications,
    unreadCount,
    browserNotificationPermission,
    requestBrowserNotificationPermission,
    isFirebaseMode,
  } = useQueueLess();

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const handleMarkAllRead = async () => {
    if (!currentUser) return;
    await dataService.markAllNotificationsRead(currentUser.uid);
  };

  const handleClearAll = async () => {
    setClearConfirmOpen(false);
    if (!currentUser) return;
    await dataService.clearNotificationsForUser(currentUser.uid);
  };

  return (
    <StudentShell title="Notifications">
      <div className="max-w-3xl mx-auto space-y-5 animate-enter">
        {/* Controls Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0F3D8A] flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Notification Centre
              </h2>
              <p className="text-xs text-slate-500">
                <span className="font-mono-num font-semibold text-slate-700">{unreadCount}</span>{' '}
                unread alerts ·{' '}
                {isFirebaseMode
                  ? 'FCM push ready when device registered'
                  : 'In-app & browser alerts active'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {browserNotificationPermission === 'default' && (
              <button
                type="button"
                onClick={() => void requestBrowserNotificationPermission()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Enable Browser Alerts</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All Read</span>
            </button>
            <button
              type="button"
              onClick={() => setClearConfirmOpen(true)}
              disabled={userNotifications.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          </div>
        </div>

        {/* Notification List */}
        {userNotifications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <p className="text-base font-semibold text-slate-900">All Caught Up</p>
            <p className="text-sm text-slate-500">
              Token updates, turn alerts, queue announcements, and report updates will appear here.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {userNotifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => void dataService.markNotificationRead(n.id)}
                className={`w-full text-left p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors hover:bg-slate-50 ${
                  n.read ? 'bg-white' : 'bg-blue-50/40'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                    {!n.read && (
                      <span className="text-[11px] font-semibold text-[#0F3D8A]">Unread</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                  <p className="text-[11px] text-slate-400 pt-0.5">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear All Notifications?"
        description="This will remove all notifications from your notification centre."
        confirmLabel="Clear Notifications"
        tone="danger"
        onConfirm={() => void handleClearAll()}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </StudentShell>
  );
};
