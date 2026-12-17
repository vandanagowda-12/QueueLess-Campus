import React, { useMemo } from 'react';
import { Star, MessageSquare } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';

export const AdminFeedbackPage: React.FC = () => {
  const { db } = useQueueLess();

  const feedbackList = useMemo(
    () =>
      Object.values(db.feedback || {}).sort((a, b) => b.createdAt - a.createdAt),
    [db.feedback]
  );

  const avgRating = useMemo(() => {
    if (feedbackList.length === 0) return '—';
    const sum = feedbackList.reduce((s, f) => s + f.rating, 0);
    return (sum / feedbackList.length).toFixed(1);
  }, [feedbackList]);

  return (
    <AdminShell title="Student Feedback">
      <div className="space-y-6 animate-enter">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Service Quality Reviews
              </h2>
              <p className="text-xs text-slate-500">
                Post-service 5-star ratings and comments submitted by students.
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-500">Overall Average</p>
            <p className="font-mono-num text-2xl font-bold text-amber-600 inline-flex items-center gap-1">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              <span>{avgRating}</span>
            </p>
          </div>
        </div>

        {feedbackList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No student feedback records yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {feedbackList.map((fb) => (
              <div
                key={fb.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {fb.locationName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {fb.studentName} · Token{' '}
                      <span className="font-mono-num">{fb.tokenNumber}</span>
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-amber-600">
                    {fb.rating} / 5
                  </span>
                </div>
                <p className="text-sm text-slate-700">{fb.comment}</p>
                <p className="text-[11px] text-slate-400">
                  {new Date(fb.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
};
