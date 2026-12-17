import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, ArrowRight, Check, Scale } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { CongestionIndicator } from '../components/CongestionIndicator';
import { computeSmartRecommendations } from '../utils/queueCalculations';

export const SmartRecommendationsPage: React.FC = () => {
  const { db, navigate } = useQueueLess();
  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const counters = useMemo(() => Object.values(db.serviceCounters || {}), [db.serviceCounters]);
  const predHistory = useMemo(
    () => Object.values(db.predictionHistory || {}),
    [db.predictionHistory]
  );

  const { best, alternatives, closedLocations } = useMemo(
    () =>
      computeSmartRecommendations(
        locations,
        counters,
        db.settings.thresholds,
        predHistory
      ),
    [locations, counters, db.settings.thresholds, predHistory]
  );

  const allOpen = useMemo(
    () => (best ? [best, ...alternatives] : []),
    [best, alternatives]
  );

  const [compareIds, setCompareIds] = useState<string[]>(() =>
    allOpen.slice(0, 2).map((i) => i.location.id)
  );

  useEffect(() => {
    const openIds = allOpen.map((i) => i.location.id);
    setCompareIds((prev) => {
      const valid = prev.filter((id) => openIds.includes(id));
      if (valid.length >= 2 || openIds.length < 2) {
        return valid.length === prev.length ? prev : valid;
      }
      const padded = [...valid];
      for (const id of openIds) {
        if (!padded.includes(id) && padded.length < 2) {
          padded.push(id);
        }
      }
      return padded;
    });
  }, [allOpen]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id].slice(-4);
    });
  };

  const comparedItems = allOpen.filter((item) => compareIds.includes(item.location.id));

  return (
    <StudentShell title="Smart Recommendations">
      <div className="space-y-6 animate-enter">
        {/* Primary Recommendation */}
        {best ? (
          <section className="bg-gradient-to-br from-[#0F3D8A] to-teal-700 text-white rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-200">
              <Sparkles className="w-4 h-4" />
              <span>SMART RECOMMENDATIONS · LEAST CROWDED OPEN SERVICE</span>
            </div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
                  {best.location.name} is currently the fastest option.
                </h2>
                <p className="text-sm sm:text-base text-blue-100">
                  Estimated wait: <strong className="font-mono-num">{best.prediction.estimatedMinutes} minutes</strong> ·{' '}
                  {best.location.queueCount} waiting · {best.congestion.label}.{' '}
                  {alternatives.length > 0 &&
                    `Save time by visiting ${best.location.name} before ${alternatives[alternatives.length - 1].location.name} (${alternatives[alternatives.length - 1].prediction.estimatedMinutes} min wait).`}
                </p>
                <p className="text-xs text-teal-100">{best.reason}</p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    navigate('student_join_queue', { locationId: best.location.id })
                  }
                  className="px-5 py-3 min-h-[48px] rounded-xl bg-white text-[#0F3D8A] text-sm font-semibold hover:bg-blue-50 transition-colors"
                >
                  Join {best.location.name} Queue
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate('student_location_details', { locationId: best.location.id })
                  }
                  className="px-4 py-3 min-h-[48px] rounded-xl bg-white/15 text-white text-sm font-semibold hover:bg-white/25 transition-colors"
                >
                  View Details
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-base font-semibold text-slate-900">
              All campus queues are currently closed or have no active counters.
            </p>
          </div>
        )}

        {/* Alternative Recommendations */}
        <section className="space-y-3">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Ranked Open Services
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allOpen.map((item, idx) => (
              <div
                key={item.location.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        Rank #{idx + 1} · {item.location.category}
                      </p>
                      <h4 className="font-display text-lg font-bold text-slate-900">
                        {item.location.name}
                      </h4>
                    </div>
                    <div className="text-right">
                      <span className="font-mono-num text-xl font-bold text-[#0F3D8A]">
                        {item.prediction.estimatedMinutes}m
                      </span>
                      <p className="text-[11px] text-slate-500">Est. wait</p>
                    </div>
                  </div>
                  <CongestionIndicator meta={item.congestion} queueCount={item.location.queueCount} />
                  <p className="text-xs text-slate-600">{item.reason}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.location.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                      compareIds.includes(item.location.id)
                        ? 'bg-teal-50 text-teal-800 border border-teal-200'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {compareIds.includes(item.location.id) ? 'Comparing' : 'Compare'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('student_join_queue', { locationId: item.location.id })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
                  >
                    <span>Join Queue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Side-by-side comparison */}
        {comparedItems.length >= 2 && (
          <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-[#0F3D8A]" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Side-by-Side Location Comparison ({comparedItems.length} selected)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4">Metric</th>
                    {comparedItems.map((item) => (
                      <th key={item.location.id} className="py-2.5 px-3 font-semibold text-slate-900">
                        {item.location.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Estimated Wait</td>
                    {comparedItems.map((item) => (
                      <td
                        key={item.location.id}
                        className="py-3 px-3 font-mono-num font-bold text-[#0F3D8A]"
                      >
                        {item.prediction.estimatedMinutes} min
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">People Waiting</td>
                    {comparedItems.map((item) => (
                      <td key={item.location.id} className="py-3 px-3 font-mono-num text-slate-800">
                        {item.location.queueCount}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Active Counters</td>
                    {comparedItems.map((item) => (
                      <td key={item.location.id} className="py-3 px-3 font-mono-num text-slate-800">
                        {item.prediction.activeCountersCount}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs text-slate-500">Congestion</td>
                    {comparedItems.map((item) => (
                      <td key={item.location.id} className={`py-3 px-3 text-xs font-semibold ${item.congestion.textClass}`}>
                        {item.congestion.label}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {closedLocations.length > 0 && (
          <p className="text-xs text-slate-500">
            Excluded from recommendations (closed or no active counters):{' '}
            {closedLocations.map((l) => l.name).join(', ')}.
          </p>
        )}
      </div>
    </StudentShell>
  );
};
