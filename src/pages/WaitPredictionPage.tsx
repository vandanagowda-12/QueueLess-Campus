import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, History, RotateCcw } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { WaitTimeMeter } from '../components/WaitTimeMeter';
import { calculateWaitingTime } from '../utils/queueCalculations';

export const WaitPredictionPage: React.FC = () => {
  const { db, selectedLocationId, setSelectedLocationId, navigate } = useQueueLess();
  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const selectedLoc = db.locations[selectedLocationId] || locations[0];

  const locCounters = useMemo(
    () =>
      Object.values(db.serviceCounters || {}).filter(
        (c) => c.locationId === selectedLoc?.id
      ),
    [db.serviceCounters, selectedLoc]
  );

  const locHistory = useMemo(
    () =>
      Object.values(db.predictionHistory || {}).filter(
        (h) => h.locationId === selectedLoc?.id
      ),
    [db.predictionHistory, selectedLoc]
  );

  const [simPeople, setSimPeople] = useState<number>(selectedLoc?.queueCount ?? 10);
  const [simAvgTime, setSimAvgTime] = useState<number>(selectedLoc?.avgServiceTimeMin ?? 2.5);
  const [simCountersCount, setSimCountersCount] = useState<number>(
    Math.max(1, locCounters.filter((c) => c.isActive).length)
  );

  useEffect(() => {
    if (!selectedLoc) return;
    setSimPeople(selectedLoc.queueCount);
    setSimAvgTime(selectedLoc.avgServiceTimeMin);
    setSimCountersCount(Math.max(1, locCounters.filter((c) => c.isActive).length));
  }, [selectedLoc, locCounters]);

  const syntheticCounters = useMemo(() => {
    return Array.from({ length: Math.max(0, simCountersCount) }, (_, i) => ({
      id: `sim-${i}`,
      locationId: selectedLoc?.id || 'sim',
      name: `Counter ${i + 1}`,
      staffName: 'Staff',
      isActive: true,
      serviceSpeedMultiplier: 1,
      updatedAt: Date.now(),
    }));
  }, [simCountersCount, selectedLoc]);

  const prediction = calculateWaitingTime(
    simPeople,
    simAvgTime,
    syntheticCounters,
    selectedLoc?.isOpen ?? true,
    locHistory
  );

  const syncToLive = () => {
    if (!selectedLoc) return;
    setSimPeople(selectedLoc.queueCount);
    setSimAvgTime(selectedLoc.avgServiceTimeMin);
    setSimCountersCount(Math.max(1, locCounters.filter((c) => c.isActive).length));
  };

  return (
    <StudentShell title="Waiting-Time Prediction">
      <div className="space-y-6 animate-enter">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0F3D8A] flex items-center justify-center">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Intelligent Waiting-Time Estimator
                </h2>
                <p className="text-xs text-slate-500">
                  Transparent formula based on queue length, service speed, active counters, and
                  recorded history.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={syncToLive}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Live Values</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {locations.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => setSelectedLocationId(loc.id)}
                className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                  selectedLoc?.id === loc.id
                    ? 'bg-[#0F3D8A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {loc.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            <div className="lg:col-span-6 space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>People Ahead in Queue</span>
                  <span className="font-mono-num text-[#0F3D8A]">{simPeople} people</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={simPeople}
                  onChange={(e) => setSimPeople(Number(e.target.value))}
                  className="w-full accent-[#0F3D8A]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Average Service Time per Person</span>
                  <span className="font-mono-num text-[#0F3D8A]">{simAvgTime} min</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.5}
                  value={simAvgTime}
                  onChange={(e) => setSimAvgTime(Number(e.target.value))}
                  className="w-full accent-[#0F3D8A]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Active Service Counters</span>
                  <span className="font-mono-num text-[#0F3D8A]">{simCountersCount} counters</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={simCountersCount}
                  onChange={(e) => setSimCountersCount(Number(e.target.value))}
                  className="w-full accent-[#0F3D8A]"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800">Calculation Formula</p>
                <p className="font-mono-num">
                  ({simPeople} people × {simAvgTime} min) ÷ {simCountersCount} counters ={' '}
                  {prediction.formulaMinutes} min baseline
                </p>
                {prediction.usedHistoricalData && (
                  <p className="text-teal-700 font-medium">
                    Refined with {prediction.historicalSampleCount} historical records →{' '}
                    {prediction.estimatedMinutes} min
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-50 rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
              <WaitTimeMeter prediction={prediction} />

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <History className="w-3.5 h-3.5" />
                  <span>{locHistory.length} recorded sessions for {selectedLoc?.name}</span>
                </span>
                {selectedLoc && (
                  <button
                    type="button"
                    disabled={!selectedLoc.isOpen}
                    onClick={() =>
                      navigate('student_join_queue', { locationId: selectedLoc.id })
                    }
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0F3D8A] text-white font-semibold hover:bg-[#0C3170] disabled:bg-slate-300"
                  >
                    Join {selectedLoc.name}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudentShell>
  );
};
