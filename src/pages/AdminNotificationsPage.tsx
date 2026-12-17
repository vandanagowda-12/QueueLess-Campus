import React, { useMemo, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { dataService } from '../services/dataService';

export const AdminNotificationsPage: React.FC = () => {
  const { db, showToast } = useQueueLess();
  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const notifications = useMemo(
    () =>
      Object.values(db.notifications || {}).sort((a, b) => b.createdAt - a.createdAt),
    [db.notifications]
  );

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [locationId, setLocationId] = useState<string>('all');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      await dataService.sendAnnouncement({
        title,
        message,
        locationId: locationId === 'all' ? undefined : locationId,
        targetUid: 'all_students',
      });
      setTitle('');
      setMessage('');
      showToast('Announcement Sent', 'All active student clients received this alert.', 'success');
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminShell title="Notification Management">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-enter">
        <form
          onSubmit={handleSend}
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Broadcast Queue Announcement
              </h2>
              <p className="text-xs text-slate-500">
                Notify students about fast-moving counters, delays, or extended hours.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Related Location
            </label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="all">All Campus Facilities</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Announcement Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Canteen Express Counter Opened"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Message
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write clear instructions for waiting students..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 w-full min-h-[46px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170]"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'Sending...' : 'Send Notification'}</span>
          </button>
        </form>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Recent Dispatched Alerts ({notifications.length})
          </h3>
          <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {notifications.slice(0, 12).map((n) => (
              <div key={n.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900">{n.title}</span>
                  <span className="text-slate-400">
                    {new Date(n.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
