import React, { useEffect, useMemo, useState } from 'react';
import { FileWarning, Send, ImagePlus } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { ReportCategory } from '../models/types';
import { dataService } from '../services/dataService';

const CATEGORIES: ReportCategory[] = [
  'Incorrect queue count',
  'Long waiting time',
  'Closed service',
  'Service delay',
  'Other queue-related problem',
];

export const ReportsPage: React.FC = () => {
  const { db, currentUser, selectedLocationId, showToast } = useQueueLess();
  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);

  const [tab, setTab] = useState<'submit' | 'history'>('submit');
  const [locationId, setLocationId] = useState(selectedLocationId || locations[0]?.id || 'canteen');
  const [category, setCategory] = useState<ReportCategory>('Incorrect queue count');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (selectedLocationId && db.locations[selectedLocationId]) {
      setLocationId(selectedLocationId);
    } else if (!db.locations[locationId] && locations[0]) {
      setLocationId(locations[0].id);
    }
  }, [selectedLocationId, db.locations, locations, locationId]);

  const myReports = useMemo(() => {
    if (!currentUser) return [];
    return Object.values(db.queueReports || {})
      .filter((r) => r.studentUid === currentUser.uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.queueReports, currentUser]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      showToast('File Too Large', 'Please choose an image smaller than 1 MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (description.trim().length < 8) {
      showToast('More Details Needed', 'Please enter at least 8 characters describing the issue.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      await dataService.submitReport({
        locationId,
        student: currentUser,
        category,
        description,
        imageDataUrl,
      });
      setDescription('');
      setImageDataUrl(null);
      setTab('history');
      showToast('Report Submitted', 'Campus Admin has received your queue report.', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor: Record<string, string> = {
    Pending: 'text-amber-700',
    Approved: 'text-[#0F3D8A]',
    Resolved: 'text-emerald-700',
    Rejected: 'text-red-700',
  };

  return (
    <StudentShell title="Queue Reports">
      <div className="max-w-3xl mx-auto space-y-5 animate-enter">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('submit')}
            className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
              tab === 'submit'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Submit Queue Report
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
              tab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Reports ({myReports.length})
          </button>
        </div>

        {tab === 'submit' ? (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <FileWarning className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Report a Campus Queue Issue
                </h2>
                <p className="text-xs text-slate-500">
                  Help keep queue counts accurate by reporting delays, closures, or discrepancies.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Location
                </label>
                <select
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/25"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Report Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/25"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you observe at the counter..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Optional Supporting Image
              </label>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>{imageDataUrl ? 'Change Image' : 'Attach Photo (Optional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {imageDataUrl && (
                <div className="mt-3 flex items-center gap-3">
                  <img
                    src={imageDataUrl}
                    alt="Report preview"
                    className="w-24 h-20 object-cover rounded-xl border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setImageDataUrl(null)}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Remove attachment
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 min-h-[48px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170] disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            {myReports.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
                <p className="text-base font-semibold text-slate-900">No Reports Submitted</p>
                <p className="text-sm text-slate-500">
                  Your submitted queue accuracy or delay reports will appear here.
                </p>
              </div>
            ) : (
              myReports.map((rep) => (
                <div
                  key={rep.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {rep.locationName} · {rep.category}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Submitted {new Date(rep.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className={`text-xs font-bold ${statusColor[rep.status] || 'text-slate-700'}`}>
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{rep.description}</p>
                  {rep.adminNote && (
                    <p className="text-xs text-teal-800 bg-teal-50 rounded-xl p-3">
                      Admin Response: {rep.adminNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </StudentShell>
  );
};
