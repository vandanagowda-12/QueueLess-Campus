import {
  CampusLocation,
  CongestionLevel,
  CongestionThresholds,
  PredictionHistoryEntry,
  ServiceCounter,
} from '../models/types';

export interface WaitPredictionResult {
  estimatedMinutes: number;
  formulaMinutes: number;
  historicalRefinedMinutes: number | null;
  activeCountersCount: number;
  effectiveAvgServiceTime: number;
  explanation: string;
  usedHistoricalData: boolean;
  historicalSampleCount: number;
  isAvailable: boolean;
}

export interface CongestionMeta {
  level: CongestionLevel;
  label: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  barClass: string;
  explanation: string;
}

export interface SmartRecommendationItem {
  location: CampusLocation;
  prediction: WaitPredictionResult;
  congestion: CongestionMeta;
  score: number;
  reason: string;
}

export function getActiveCountersForLocation(
  locationId: string,
  counters: ServiceCounter[]
): ServiceCounter[] {
  return counters.filter((c) => c.locationId === locationId && c.isActive);
}

export function getCongestionMeta(
  queueCount: number,
  thresholds: CongestionThresholds,
  isOpen: boolean
): CongestionMeta {
  if (!isOpen) {
    return {
      level: 'Critical',
      label: 'Closed',
      textClass: 'text-slate-600',
      bgClass: 'bg-slate-100',
      borderClass: 'border-slate-200',
      barClass: 'bg-slate-400',
      explanation: 'This service counter is currently closed.',
    };
  }

  const safeCount = Math.max(0, queueCount);

  if (safeCount <= thresholds.lowMax) {
    return {
      level: 'Low',
      label: 'Low Congestion',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      barClass: 'bg-emerald-600',
      explanation: 'Minimal crowd right now. Ideal time to visit.',
    };
  }
  if (safeCount <= thresholds.moderateMax) {
    return {
      level: 'Moderate',
      label: 'Moderate Congestion',
      textClass: 'text-amber-700',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200',
      barClass: 'bg-amber-500',
      explanation: 'Steady flow of students. Expect a short wait.',
    };
  }
  if (safeCount <= thresholds.highMax) {
    return {
      level: 'High',
      label: 'High Congestion',
      textClass: 'text-orange-700',
      bgClass: 'bg-orange-50',
      borderClass: 'border-orange-200',
      barClass: 'bg-orange-500',
      explanation: 'Busy queue. Consider joining virtually or checking alternatives.',
    };
  }
  return {
    level: 'Critical',
    label: 'Critical Congestion',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200',
    barClass: 'bg-red-600',
    explanation: 'Very heavy crowd. Smart Recommendations may offer a faster stop.',
  };
}

export function calculateWaitingTime(
  peopleAhead: number,
  avgServiceTimeMin: number,
  counters: ServiceCounter[],
  isOpen: boolean,
  historicalSamples: PredictionHistoryEntry[] = []
): WaitPredictionResult {
  const activeCounters = counters.filter((c) => c.isActive);
  const activeCount = activeCounters.length;

  if (!isOpen) {
    return {
      estimatedMinutes: 0,
      formulaMinutes: 0,
      historicalRefinedMinutes: null,
      activeCountersCount: activeCount,
      effectiveAvgServiceTime: avgServiceTimeMin,
      explanation: 'Service is currently closed. Waiting-time estimation resumes once opened.',
      usedHistoricalData: false,
      historicalSampleCount: historicalSamples.length,
      isAvailable: false,
    };
  }

  if (activeCount <= 0) {
    return {
      estimatedMinutes: 0,
      formulaMinutes: 0,
      historicalRefinedMinutes: null,
      activeCountersCount: 0,
      effectiveAvgServiceTime: avgServiceTimeMin,
      explanation: 'No active service counters are currently assigned. Please check back shortly.',
      usedHistoricalData: false,
      historicalSampleCount: historicalSamples.length,
      isAvailable: false,
    };
  }

  const safePeople = Math.max(0, Number.isFinite(peopleAhead) ? peopleAhead : 0);
  const safeAvgTime = Math.max(0.5, Number.isFinite(avgServiceTimeMin) ? avgServiceTimeMin : 2);

  const avgSpeedFactor =
    activeCounters.reduce((sum, c) => sum + (c.serviceSpeedMultiplier || 1), 0) / activeCount;
  const effectiveServiceTime = safeAvgTime / Math.max(0.4, avgSpeedFactor);

  // Core requested formula: (Number of people ahead * Average service time per person) / Number of active counters
  const rawFormula = (safePeople * effectiveServiceTime) / activeCount;
  const formulaMinutes = Math.round(rawFormula);

  // Refine with historical queue data when at least 3 historical samples exist
  const validHistory = historicalSamples.filter(
    (s) => s.actualWaitMin > 0 && s.queueAheadAtIssue > 0
  );

  let historicalRefinedMinutes: number | null = null;
  let usedHistoricalData = false;
  let finalMinutes = formulaMinutes;

  if (validHistory.length >= 3 && safePeople > 0) {
    const avgHistoricalMinPerPersonPerCounter =
      validHistory.reduce((acc, s) => {
        const normalized = (s.actualWaitMin * Math.max(1, s.activeCounters)) / s.queueAheadAtIssue;
        return acc + normalized;
      }, 0) / validHistory.length;

    const historyEstimate = (safePeople * avgHistoricalMinPerPersonPerCounter) / activeCount;
    // Blend 70% live queue formula + 30% historical actual throughput
    historicalRefinedMinutes = Math.round(rawFormula * 0.7 + historyEstimate * 0.3);
    finalMinutes = Math.max(1, historicalRefinedMinutes);
    usedHistoricalData = true;
  } else {
    finalMinutes = safePeople === 0 ? 0 : Math.max(1, formulaMinutes);
  }

  const explanation =
    safePeople === 0
      ? 'No queue ahead. You can be served immediately at an active counter.'
      : usedHistoricalData
      ? `Estimated from ${safePeople} people ahead across ${activeCount} active ${
          activeCount === 1 ? 'counter' : 'counters'
        }, refined using ${validHistory.length} recorded queue sessions.`
      : `Calculated from ${safePeople} people ahead, ${effectiveServiceTime.toFixed(
          1
        )} min average service speed, and ${activeCount} active ${
          activeCount === 1 ? 'counter' : 'counters'
        }.`;

  return {
    estimatedMinutes: finalMinutes,
    formulaMinutes: safePeople === 0 ? 0 : Math.max(1, formulaMinutes),
    historicalRefinedMinutes,
    activeCountersCount: activeCount,
    effectiveAvgServiceTime: Number(effectiveServiceTime.toFixed(1)),
    explanation,
    usedHistoricalData,
    historicalSampleCount: validHistory.length,
    isAvailable: true,
  };
}

export function computeSmartRecommendations(
  locations: CampusLocation[],
  counters: ServiceCounter[],
  thresholds: CongestionThresholds,
  predictionHistory: PredictionHistoryEntry[]
): {
  best: SmartRecommendationItem | null;
  alternatives: SmartRecommendationItem[];
  closedLocations: CampusLocation[];
} {
  const openItems: SmartRecommendationItem[] = [];
  const closedLocations: CampusLocation[] = [];

  for (const location of locations) {
    if (!location.isOpen) {
      closedLocations.push(location);
      continue;
    }
    const locCounters = counters.filter((c) => c.locationId === location.id);
    const activeCounters = locCounters.filter((c) => c.isActive);
    if (activeCounters.length === 0) {
      closedLocations.push(location);
      continue;
    }
    const locHistory = predictionHistory.filter((h) => h.locationId === location.id);
    const prediction = calculateWaitingTime(
      location.queueCount,
      location.avgServiceTimeMin,
      locCounters,
      location.isOpen,
      locHistory
    );
    const congestion = getCongestionMeta(location.queueCount, thresholds, location.isOpen);

    // Lower waiting time and lower queue count yield a better recommendation rank
    const score = prediction.estimatedMinutes * 10 + location.queueCount;
    const reason =
      prediction.estimatedMinutes <= 5
        ? `Fastest option right now with only ${location.queueCount} waiting across ${prediction.activeCountersCount} active counters.`
        : `${prediction.estimatedMinutes} min estimated wait (${location.queueCount} in queue, ${prediction.activeCountersCount} counters active).`;

    openItems.push({
      location,
      prediction,
      congestion,
      score,
      reason,
    });
  }

  openItems.sort((a, b) => a.score - b.score);

  return {
    best: openItems[0] || null,
    alternatives: openItems.slice(1),
    closedLocations,
  };
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 15) return 'Updated just now';
  if (diffSec < 60) return `Updated ${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Updated ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Updated ${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function formatShortTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
