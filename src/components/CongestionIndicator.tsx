import React from 'react';
import { AlertTriangle, CheckCircle2, Flame, Lock, Gauge } from 'lucide-react';
import { CongestionMeta } from '../utils/queueCalculations';

interface Props {
  meta: CongestionMeta;
  queueCount: number;
  showBar?: boolean;
}

export const CongestionIndicator: React.FC<Props> = ({ meta, queueCount, showBar = true }) => {
  const Icon =
    meta.label === 'Closed'
      ? Lock
      : meta.level === 'Low'
      ? CheckCircle2
      : meta.level === 'Moderate'
      ? Gauge
      : meta.level === 'High'
      ? AlertTriangle
      : Flame;

  const fillPct = meta.label === 'Closed' ? 0 : Math.min(100, Math.max(8, Math.round((queueCount / 25) * 100)));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs font-medium">
        <span className={`inline-flex items-center gap-1.5 ${meta.textClass}`}>
          <Icon className="w-3.5 h-3.5 shrink-0" />
          <span>{meta.label}</span>
        </span>
        <span className="font-mono-num text-slate-500">
          {meta.label === 'Closed' ? 'Unavailable' : `${queueCount} waiting`}
        </span>
      </div>
      {showBar && (
        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
            style={{ width: `${fillPct}%` }}
          />
        </div>
      )}
    </div>
  );
};
