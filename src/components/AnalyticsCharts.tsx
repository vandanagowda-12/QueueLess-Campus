import React from 'react';
import { PredictionHistoryEntry, QueueHistoryEntry } from '../models/types';

export const LocationBarChart: React.FC<{ entries: QueueHistoryEntry[] }> = ({ entries }) => {
  if (entries.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        No queue history available for this period.
      </div>
    );
  }

  const maxCompleted = Math.max(1, ...entries.map((e) => e.completedTokens));

  return (
    <div className="space-y-3">
      {entries.map((entry) => {
        const widthPct = Math.max(6, Math.round((entry.completedTokens / maxCompleted) * 100));
        return (
          <div key={entry.id} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">{entry.locationName}</span>
              <span className="font-mono-num text-slate-600">
                {entry.completedTokens} completed · {entry.avgWaitMin}m avg wait
              </span>
            </div>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-[#0F3D8A] rounded-full transition-all duration-500"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const PredictionAccuracyChart: React.FC<{ samples: PredictionHistoryEntry[] }> = ({
  samples,
}) => {
  if (samples.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-slate-500">
        Complete virtual tokens to accumulate predicted vs. actual waiting-time records.
      </div>
    );
  }

  const recent = samples.slice(0, 6);
  const maxMin = Math.max(
    10,
    ...recent.flatMap((s) => [s.predictedWaitMin, s.actualWaitMin])
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-xs bg-[#0F3D8A]" />
          <span>Predicted Wait (min)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-xs bg-teal-600" />
          <span>Actual Recorded Wait (min)</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {recent.map((sample) => {
          const predPct = Math.max(8, Math.round((sample.predictedWaitMin / maxMin) * 100));
          const actPct = Math.max(8, Math.round((sample.actualWaitMin / maxMin) * 100));
          const diff = Math.abs(sample.predictedWaitMin - sample.actualWaitMin);

          return (
            <div
              key={sample.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 truncate">
                  {sample.locationName}
                </span>
                <span className="font-mono-num text-[11px] text-slate-500">
                  ±{diff}m delta
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-16 text-[11px] text-slate-500">Predicted</span>
                  <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0F3D8A] rounded-full"
                      style={{ width: `${predPct}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-slate-800 w-9 text-right">
                    {sample.predictedWaitMin}m
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 text-[11px] text-slate-500">Actual</span>
                  <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 rounded-full"
                      style={{ width: `${actPct}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-slate-800 w-9 text-right">
                    {sample.actualWaitMin}m
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
