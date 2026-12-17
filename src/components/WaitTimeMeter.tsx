import React from 'react';
import { Clock } from 'lucide-react';
import { WaitPredictionResult } from '../utils/queueCalculations';

interface Props {
  prediction: WaitPredictionResult;
  compact?: boolean;
}

export const WaitTimeMeter: React.FC<Props> = ({ prediction, compact = false }) => {
  const radius = compact ? 28 : 42;
  const stroke = compact ? 5 : 7;
  const circumference = 2 * Math.PI * radius;
  const maxRefMin = 30;
  const ratio = prediction.isAvailable
    ? Math.min(1, Math.max(0.06, prediction.estimatedMinutes / maxRefMin))
    : 0;
  const dashOffset = circumference * (1 - ratio);

  const ringColor = !prediction.isAvailable
    ? '#94A3B8'
    : prediction.estimatedMinutes <= 6
    ? '#0D9488'
    : prediction.estimatedMinutes <= 14
    ? '#D97706'
    : prediction.estimatedMinutes <= 22
    ? '#EA580C'
    : '#DC2626';

  const size = (radius + stroke) * 2;

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={radius + stroke}
            cy={radius + stroke}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={stroke}
          />
          <circle
            cx={radius + stroke}
            cy={radius + stroke}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {prediction.isAvailable ? (
            <>
              <span
                className={`font-mono-num font-bold leading-none text-slate-900 ${
                  compact ? 'text-base' : 'text-2xl'
                }`}
              >
                {prediction.estimatedMinutes}
              </span>
              <span className="text-[10px] font-medium text-slate-500 mt-0.5">min</span>
            </>
          ) : (
            <Clock className="w-5 h-5 text-slate-400" />
          )}
        </div>
      </div>
      {!compact && (
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {prediction.isAvailable
              ? `Approximately ${prediction.estimatedMinutes} minutes of waiting time.`
              : 'Waiting time unavailable'}
          </p>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{prediction.explanation}</p>
        </div>
      )}
    </div>
  );
};
