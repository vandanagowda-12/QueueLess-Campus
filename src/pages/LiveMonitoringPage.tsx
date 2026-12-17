import React, { useMemo } from 'react';
import { Activity, Users, Clock, ArrowRight } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { CongestionIndicator } from '../components/CongestionIndicator';
import {
  calculateWaitingTime,
  formatRelativeTime,
  getCongestionMeta,
} from '../utils/queueCalculations';

export const LiveMonitoringPage: React.FC = () => {
  const { db, navigate } = useQueueLess();

  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const counters = useMemo(() => Object.values(db.serviceCounters || {}), [db.serviceCounters]);
  const predHistory = useMemo(
    () => Object.values(db.predictionHistory || {}),
    [db.predictionHistory]
  );

  const totalWaiting = locations.reduce((sum, l) => sum + (l.isOpen ? l.queueCount : 0), 0);
  const activeCountersTotal = counters.filter((c) => c.isActive).length;

  return (
    <StudentShell title="Live Queue Monitoring">
      <div className="space-y-6 animate-enter">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0F3D8A] flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Real-Time Campus Queue Board
              </h2>
              <p className="text-xs text-slate-500">
                Automatically reflects admin updates, counter changes, and virtual tokens.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-[11px] text-slate-500">Total Waiting</p>
              <p className="font-mono-num text-xl font-bold text-slate-900">{totalWaiting}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Active Counters</p>
              <p className="font-mono-num text-xl font-bold text-teal-700">{activeCountersTotal}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Campus Facility</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Waiting</th>
                  <th className="py-3.5 px-4 text-right">Counters</th>
                  <th className="py-3.5 px-4 text-right">Est. Wait</th>
                  <th className="py-3.5 px-4">Congestion</th>
                  <th className="py-3.5 px-4">Now Serving</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {locations.map((loc) => {
                  const locCounters = counters.filter((c) => c.locationId === loc.id);
                  const locHist = predHistory.filter((h) => h.locationId === loc.id);
                  const pred = calculateWaitingTime(
                    loc.queueCount,
                    loc.avgServiceTimeMin,
                    locCounters,
                    loc.isOpen,
                    locHist
                  );
                  const cong = getCongestionMeta(
                    loc.queueCount,
                    db.settings.thresholds,
                    loc.isOpen
                  );
                  const servingTokens = locCounters
                    .map((c) => c.currentTokenNumber)
                    .filter(Boolean);

                  return (
                    <tr key={loc.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{loc.name}</p>
                        <p className="text-xs text-slate-500">
                          {formatRelativeTime(loc.lastUpdatedAt)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span className={loc.isOpen ? 'text-emerald-700' : 'text-slate-400'}>
                          {loc.isOpen ? 'Open' : 'Closed'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-bold text-slate-900">
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>{loc.queueCount}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-slate-700">
                        {pred.activeCountersCount}/{locCounters.length}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#0F3D8A]">
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Clock className="w-3.5 h-3.5 text-teal-600" />
                          <span>{pred.isAvailable ? `${pred.estimatedMinutes}m` : '—'}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <CongestionIndicator meta={cong} queueCount={loc.queueCount} />
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-700">
                        {servingTokens.length > 0 ? servingTokens.join(', ') : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            navigate('student_location_details', { locationId: loc.id })
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 whitespace-nowrap"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </StudentShell>
  );
};
