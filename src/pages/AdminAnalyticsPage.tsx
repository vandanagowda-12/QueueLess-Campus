import React, { useMemo, useState } from 'react';
import { BarChart3, Clock, TrendingUp, TrendingDown } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { LocationBarChart, PredictionAccuracyChart } from '../components/AnalyticsCharts';
import { AnalyticsPeriod } from '../models/types';

export const AdminAnalyticsPage: React.FC = () => {
  const { db } = useQueueLess();
  const [period, setPeriod] = useState<AnalyticsPeriod>('today');

  const historyEntries = useMemo(() => {
    return Object.values(db.queueHistory || {}).filter(
      (h) => h.periodBucket === period
    );
  }, [db.queueHistory, period]);

  const liveTokens = useMemo(() => Object.values(db.queueTokens || {}), [db.queueTokens]);
  const liveCompletedCount = liveTokens.filter((t) => t.status === 'Completed').length;
  const liveCancelledCount = liveTokens.filter((t) => t.status === 'Cancelled').length;

  const predSamples = useMemo(
    () =>
      Object.values(db.predictionHistory || {}).sort(
        (a, b) => b.recordedAt - a.recordedAt
      ),
    [db.predictionHistory]
  );

  const summary = useMemo(() => {
    if (historyEntries.length === 0) {
      return {
        totalCompleted: liveCompletedCount,
        totalCancelled: liveCancelledCount,
        avgWait: 0,
        mostCrowded: '—',
        leastCrowded: '—',
        peakPeriod: '—',
      };
    }

    const totalCompleted =
      historyEntries.reduce((s, e) => s + e.completedTokens, 0) +
      (period === 'today' ? liveCompletedCount : 0);
    const totalCancelled =
      historyEntries.reduce((s, e) => s + e.cancelledTokens, 0) +
      (period === 'today' ? liveCancelledCount : 0);
    const avgWait = Math.round(
      historyEntries.reduce((s, e) => s + e.avgWaitMin, 0) / historyEntries.length
    );

    const sortedByCrowd = [...historyEntries].sort(
      (a, b) => b.avgQueueCount - a.avgQueueCount
    );

    return {
      totalCompleted,
      totalCancelled,
      avgWait,
      mostCrowded: sortedByCrowd[0]?.locationName || '—',
      leastCrowded: sortedByCrowd[sortedByCrowd.length - 1]?.locationName || '—',
      peakPeriod: sortedByCrowd[0]?.peakHour || '—',
    };
  }, [historyEntries, liveCompletedCount, liveCancelledCount, period]);

  const avgPredictionDelta = useMemo(() => {
    if (predSamples.length === 0) return null;
    const totalDelta = predSamples.reduce(
      (s, p) => s + Math.abs(p.predictedWaitMin - p.actualWaitMin),
      0
    );
    return (totalDelta / predSamples.length).toFixed(1);
  }, [predSamples]);

  return (
    <AdminShell title="Historical Analytics & Reports">
      <div className="space-y-6 animate-enter">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Campus Queue Performance
            </h2>
            <p className="text-xs text-slate-500">
              Combines recorded live token completions with clearly labeled demonstration baseline
              statistics.
            </p>
          </div>
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPeriod(f.id)}
                className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                  period === f.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Metrics Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <TrendingUp className="w-4 h-4 text-orange-600" />
              <span>Most Crowded</span>
            </div>
            <p className="font-display text-lg font-bold text-slate-900 mt-1.5">
              {summary.mostCrowded}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Peak: {summary.peakPeriod}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <TrendingDown className="w-4 h-4 text-emerald-600" />
              <span>Least Crowded</span>
            </div>
            <p className="font-display text-lg font-bold text-slate-900 mt-1.5">
              {summary.leastCrowded}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Fastest average flow</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Clock className="w-4 h-4 text-[#0F3D8A]" />
              <span>Average Wait Time</span>
            </div>
            <p className="font-mono-num text-2xl font-bold text-[#0F3D8A] mt-1">
              {summary.avgWait} min
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Across open services</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <BarChart3 className="w-4 h-4 text-teal-600" />
              <span>Tokens Processed</span>
            </div>
            <p className="font-mono-num text-2xl font-bold text-slate-900 mt-1">
              {summary.totalCompleted}
            </p>
            <p className="font-mono-num text-[11px] text-slate-500 mt-0.5">
              {summary.totalCancelled} cancelled
            </p>
          </div>
        </section>

        {/* Throughput Bar Chart & Peak Periods Table */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Completed Throughput by Location
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                Includes demonstration sample data
              </span>
            </div>
            <LocationBarChart entries={historyEntries} />
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Peak Queue Periods & Cancellations
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Location</th>
                    <th className="py-2 px-3">Peak Window</th>
                    <th className="py-2 px-3 text-right">Avg Queue</th>
                    <th className="py-2 pl-3 text-right">Cancelled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {entry.locationName}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{entry.peakHour}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-800">
                        {entry.avgQueueCount}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono-num text-slate-600">
                        {entry.cancelledTokens}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Prediction Accuracy */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Waiting-Time Prediction Accuracy
              </h3>
              <p className="text-xs text-slate-500">
                Compares formula-estimated wait times against actual recorded wait durations.
              </p>
            </div>
            {avgPredictionDelta && (
              <span className="font-mono-num text-xs font-semibold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-lg">
                Avg Error Margin: ±{avgPredictionDelta} min
              </span>
            )}
          </div>
          <PredictionAccuracyChart samples={predSamples} />
        </section>
      </div>
    </AdminShell>
  );
};
