import React, { useMemo, useState } from 'react';
import { Check, X, CheckCircle2 } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { ReportStatus } from '../models/types';
import { dataService } from '../services/dataService';

export const AdminReportsPage: React.FC = () => {
  const { db, showToast } = useQueueLess();
  const [filter, setFilter] = useState<'all' | ReportStatus>('all');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const reports = useMemo(
    () =>
      Object.values(db.queueReports || {}).sort((a, b) => b.createdAt - a.createdAt),
    [db.queueReports]
  );

  const visible = filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  const handleAction = async (reportId: string, status: ReportStatus) => {
    await dataService.updateReportStatus(reportId, status, notes[reportId]);
    showToast(`Report ${status}`, `Student has been notified that the report is ${status}.`, 'success');
  };

  return (
    <AdminShell title="Student Report Management">
      <div className="space-y-5 animate-enter">
        <div className="flex flex-wrap gap-2">
          {(['all', 'Pending', 'Approved', 'Resolved', 'Rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                filter === status
                  ? 'bg-[#0F3D8A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {status === 'all' ? `All Reports (${reports.length})` : status}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No reports match this status filter.
          </div>
        ) : (
          <div className="space-y-4">
            {visible.map((rep) => (
              <div
                key={rep.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-teal-700">
                      {rep.locationName} · {rep.category}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                      Submitted by {rep.studentName} ({rep.studentId})
                    </h3>
                    <p className="text-xs text-slate-500">
                      {new Date(rep.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-800">
                    {rep.status}
                  </span>
                </div>

                <p className="text-sm text-slate-700">{rep.description}</p>

                {rep.imageDataUrl && (
                  <img
                    src={rep.imageDataUrl}
                    alt="Student report attachment"
                    className="w-40 h-28 object-cover rounded-xl border border-slate-200"
                  />
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
                  <input
                    type="text"
                    value={notes[rep.id] ?? rep.adminNote ?? ''}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                    }
                    placeholder="Optional admin resolution note sent to student..."
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-xs"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleAction(rep.id, 'Approved')}
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-[42px] rounded-xl bg-blue-50 text-[#0F3D8A] text-xs font-semibold hover:bg-blue-100"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAction(rep.id, 'Resolved')}
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-[42px] rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAction(rep.id, 'Rejected')}
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-[42px] rounded-xl bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
};
