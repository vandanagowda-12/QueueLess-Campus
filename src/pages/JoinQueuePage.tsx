import React, { useMemo, useState } from 'react';
import { ArrowLeft, Ticket, AlertCircle, Clock, Users } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { WaitTimeMeter } from '../components/WaitTimeMeter';
import { dataService } from '../services/dataService';
import { calculateWaitingTime } from '../utils/queueCalculations';

export const JoinQueuePage: React.FC = () => {
  const { db, selectedLocationId, currentUser, navigate, showToast } = useQueueLess();
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const location = db.locations[selectedLocationId] || Object.values(db.locations)[0];

  const locCounters = useMemo(
    () =>
      Object.values(db.serviceCounters || {}).filter(
        (c) => c.locationId === location?.id
      ),
    [db.serviceCounters, location]
  );

  const locHistory = useMemo(
    () =>
      Object.values(db.predictionHistory || {}).filter(
        (h) => h.locationId === location?.id
      ),
    [db.predictionHistory, location]
  );

  const existingActive = useMemo(() => {
    if (!currentUser || !location) return null;
    return Object.values(db.queueTokens || {}).find(
      (t) =>
        t.studentUid === currentUser.uid &&
        t.locationId === location.id &&
        ['Waiting', 'Approaching', 'Called', 'Serving'].includes(t.status)
    );
  }, [db.queueTokens, currentUser, location]);

  if (!location) {
    return (
      <StudentShell title="Join Virtual Queue">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="text-sm text-slate-600">No campus facility selected.</p>
        </div>
      </StudentShell>
    );
  }

  const prediction = calculateWaitingTime(
    location.queueCount,
    location.avgServiceTimeMin,
    locCounters,
    location.isOpen,
    locHistory
  );

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('login');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const token = await dataService.joinVirtualQueue({
        locationId: location.id,
        student: currentUser,
        notes,
      });
      showToast(
        `Token ${token.tokenNumber} Issued`,
        `You are #${token.position} in line at ${location.name}.`,
        'success'
      );
      navigate('student_ticket', { tokenId: token.id });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentShell title="Join Virtual Queue">
      <div className="max-w-2xl mx-auto space-y-6 animate-enter">
        <button
          type="button"
          onClick={() => navigate('student_location_details', { locationId: location.id })}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {location.name}</span>
        </button>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold text-teal-700">Virtual Token Generation</p>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
              {location.name}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {location.building} · {location.operatingHours}
            </p>
          </div>

          <WaitTimeMeter prediction={prediction} />

          <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-100">
            <div>
              <p className="text-xs text-slate-500">People Ahead</p>
              <p className="font-mono-num text-xl font-bold text-slate-900 inline-flex items-center gap-1.5 mt-0.5">
                <Users className="w-4 h-4 text-slate-400" />
                <span>{location.queueCount}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Your Expected Position</p>
              <p className="font-mono-num text-xl font-bold text-[#0F3D8A] inline-flex items-center gap-1.5 mt-0.5">
                <Clock className="w-4 h-4 text-teal-600" />
                <span>#{location.queueCount + 1}</span>
              </p>
            </div>
          </div>

          {existingActive ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5 text-amber-900">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-sm">
                    Active Token Already Exists ({existingActive.tokenNumber})
                  </p>
                  <p>
                    Duplicate active tokens for the same location are prevented to keep queues
                    fair for everyone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('student_ticket', { tokenId: existingActive.id })}
                className="w-full min-h-[44px] rounded-xl bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800"
              >
                Open Your Active Ticket ({existingActive.tokenNumber})
              </button>
            </div>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Service Purpose / Note (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Lab manual spiral binding, bonafide letter..."
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/25 focus:border-[#0F3D8A]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !location.isOpen || prediction.activeCountersCount === 0}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170] disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
              >
                <Ticket className="w-4 h-4" />
                <span>{submitting ? 'Generating Token...' : 'Confirm & Generate Digital Token'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </StudentShell>
  );
};
