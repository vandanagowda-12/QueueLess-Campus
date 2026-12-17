import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Users,
  Ticket,
  FileWarning,
  Sliders,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { LocationImage } from '../components/LocationImage';
import { WaitTimeMeter } from '../components/WaitTimeMeter';
import { CongestionIndicator } from '../components/CongestionIndicator';
import {
  calculateWaitingTime,
  formatRelativeTime,
  getCongestionMeta,
} from '../utils/queueCalculations';

export const LocationDetailsPage: React.FC = () => {
  const { db, selectedLocationId, navigate, currentUser } = useQueueLess();

  const location = db.locations[selectedLocationId] || Object.values(db.locations)[0];
  const counters = useMemo(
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

  const existingToken = useMemo(() => {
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
      <StudentShell title="Location Details">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="text-sm text-slate-600">Select a campus facility to view details.</p>
        </div>
      </StudentShell>
    );
  }

  const prediction = calculateWaitingTime(
    location.queueCount,
    location.avgServiceTimeMin,
    counters,
    location.isOpen,
    locHistory
  );
  const congestion = getCongestionMeta(
    location.queueCount,
    db.settings.thresholds,
    location.isOpen
  );

  return (
    <StudentShell title={location.name}>
      <div className="space-y-6 animate-enter">
        <button
          type="button"
          onClick={() => navigate('student_home')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Live Queues</span>
        </button>

        {/* Top Facility Header */}
        <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 h-56 lg:h-auto">
            <LocationImage
              src={location.imageUrl}
              alt={location.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-teal-700">
                {location.category} · {location.isOpen ? 'Open Now' : 'Currently Closed'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                {location.name}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{location.description}</p>
              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{location.building}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{location.operatingHours}</span>
                </span>
                <span>{formatRelativeTime(location.lastUpdatedAt)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {existingToken ? (
                <button
                  type="button"
                  onClick={() => navigate('student_ticket', { tokenId: existingToken.id })}
                  className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
                >
                  <Ticket className="w-4 h-4" />
                  <span>View Active Token ({existingToken.tokenNumber})</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!location.isOpen || prediction.activeCountersCount === 0}
                  onClick={() => navigate('student_join_queue', { locationId: location.id })}
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170] disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Join Virtual Queue</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('student_wait_prediction', { locationId: location.id })}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Sliders className="w-4 h-4" />
                <span>Prediction Breakdown</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('student_reports', { locationId: location.id })}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[48px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FileWarning className="w-4 h-4" />
                <span>Report Issue</span>
              </button>
            </div>
          </div>
        </section>

        {/* Prediction & Congestion */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <h3 className="font-display text-base font-bold text-slate-900">
              Intelligent Waiting-Time Prediction
            </h3>
            <WaitTimeMeter prediction={prediction} />
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Current Queue</p>
                <p className="font-mono-num text-xl font-bold text-slate-900 mt-0.5 inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-400" />
                  <span>{location.queueCount}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Avg Service Time</p>
                <p className="font-mono-num text-xl font-bold text-slate-900 mt-0.5">
                  {prediction.effectiveAvgServiceTime}m
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Active Counters</p>
                <p className="font-mono-num text-xl font-bold text-teal-700 mt-0.5">
                  {prediction.activeCountersCount} / {counters.length}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Congestion Status
            </h3>
            <CongestionIndicator meta={congestion} queueCount={location.queueCount} />
            <p className="text-xs text-slate-600 leading-relaxed">{congestion.explanation}</p>
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
              Data source: {location.sensorIntegrationNote || 'Manual admin & virtual tokens'}
            </div>
          </div>
        </section>

        {/* Service Counters */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Service Counters ({counters.length})
          </h3>
          {counters.length === 0 ? (
            <p className="text-sm text-slate-500">No counters configured for this location.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {counters.map((counter) => (
                <div
                  key={counter.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{counter.name}</p>
                    <p className="text-xs text-slate-500">
                      Staff: {counter.staffName} · Speed factor{' '}
                      <span className="font-mono-num">{counter.serviceSpeedMultiplier}x</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    {counter.currentTokenNumber && (
                      <span className="font-mono-num font-semibold text-[#0F3D8A]">
                        Now Serving: {counter.currentTokenNumber}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        counter.isActive ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {counter.isActive ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>Inactive</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
};
