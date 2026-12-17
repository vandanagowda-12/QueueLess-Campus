import React, { useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  Clock,
  ArrowRight,
  Ticket,
  Users,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { CongestionIndicator } from '../components/CongestionIndicator';
import { LocationImage } from '../components/LocationImage';
import {
  calculateWaitingTime,
  computeSmartRecommendations,
  formatRelativeTime,
  getCongestionMeta,
} from '../utils/queueCalculations';

export const StudentHomePage: React.FC = () => {
  const { db, currentUser, navigate, isFirebaseMode } = useQueueLess();
  const [searchQuery, setSearchQuery] = useState('');

  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const counters = useMemo(() => Object.values(db.serviceCounters || {}), [db.serviceCounters]);
  const predHistory = useMemo(
    () => Object.values(db.predictionHistory || {}),
    [db.predictionHistory]
  );

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        loc.category.toLowerCase().includes(q) ||
        loc.building.toLowerCase().includes(q)
    );
  }, [locations, searchQuery]);

  const recommendations = useMemo(
    () =>
      computeSmartRecommendations(
        locations,
        counters,
        db.settings.thresholds,
        predHistory
      ),
    [locations, counters, db.settings.thresholds, predHistory]
  );

  const activeTokens = useMemo(() => {
    if (!currentUser) return [];
    return Object.values(db.queueTokens || {})
      .filter(
        (t) =>
          t.studentUid === currentUser.uid &&
          ['Waiting', 'Approaching', 'Called', 'Serving'].includes(t.status)
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.queueTokens, currentUser]);

  const latestUpdateTimestamp = useMemo(() => {
    if (locations.length === 0) return Date.now();
    return Math.max(...locations.map((l) => l.lastUpdatedAt || 0));
  }, [locations]);

  return (
    <StudentShell title="Campus Queue Dashboard">
      <div className="space-y-7 animate-enter">
        {/* Hero Greeting & Search */}
        <section className="bg-gradient-to-br from-[#0F3D8A] to-[#0D9488] rounded-3xl p-6 sm:p-8 text-white space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Hello, Student!
              </h2>
              <p className="text-sm sm:text-base text-blue-100 mt-1">
                Welcome to QueueLess Campus ·{' '}
                {currentUser?.fullName || 'Student'}
              </p>
            </div>
            <div className="text-xs text-blue-100 font-medium">
              {isFirebaseMode ? 'Live Firebase Sync' : 'Demonstration Data Active'} ·{' '}
              {formatRelativeTime(latestUpdateTimestamp)}
            </div>
          </div>

          <div className="relative max-w-2xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campus services..."
              aria-label="Search campus services"
              className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
            />
          </div>
        </section>

        {/* Active Token & Smart Recommendation Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {recommendations.best && (
            <div
              className={`${
                activeTokens.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
              } bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
                  <Sparkles className="w-4 h-4" />
                  <span>Smart Recommendation</span>
                </div>
                <p className="text-base font-semibold text-slate-900">
                  {recommendations.best.location.name} is currently the fastest option
                </p>
                <p className="text-xs text-slate-600">
                  Estimated wait:{' '}
                  <span className="font-mono-num font-semibold text-slate-900">
                    {recommendations.best.prediction.estimatedMinutes} min
                  </span>{' '}
                  · {recommendations.best.location.queueCount} waiting across{' '}
                  {recommendations.best.prediction.activeCountersCount} active counters
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('student_recommendations')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Compare Services</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTokens.length > 0 && (
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F3D8A]">
                  <Ticket className="w-4 h-4" />
                  <span>Active Token · {activeTokens[0].status}</span>
                </div>
                <p className="font-mono-num text-xl font-bold text-slate-900 mt-1">
                  {activeTokens[0].tokenNumber}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {activeTokens[0].locationName} ·{' '}
                  {activeTokens[0].position > 0
                    ? `Position #${activeTokens[0].position}`
                    : 'Proceed to counter'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('student_ticket', { tokenId: activeTokens[0].id })
                }
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] transition-colors whitespace-nowrap shrink-0"
              >
                View Ticket
              </button>
            </div>
          )}
        </section>

        {/* LIVE CAMPUS QUEUES */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 tracking-tight">
                LIVE CAMPUS QUEUES
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {formatRelativeTime(latestUpdateTimestamp)} · Tap any facility to inspect
                counters or join the virtual queue
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => navigate('student_live_monitoring')}
                className="font-semibold text-[#0F3D8A] hover:underline min-h-[36px]"
              >
                Live Monitor Board
              </button>
              <button
                type="button"
                onClick={() => navigate('student_wait_prediction')}
                className="font-semibold text-teal-700 hover:underline min-h-[36px]"
              >
                Wait-Time Estimator
              </button>
            </div>
          </div>

          {filteredLocations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                No campus services match &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold text-[#0F3D8A] hover:underline"
              >
                Clear search filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredLocations.map((location) => {
                const locCounters = counters.filter((c) => c.locationId === location.id);
                const locHistory = predHistory.filter((h) => h.locationId === location.id);
                const prediction = calculateWaitingTime(
                  location.queueCount,
                  location.avgServiceTimeMin,
                  locCounters,
                  location.isOpen,
                  locHistory
                );
                const congestion = getCongestionMeta(
                  location.queueCount,
                  db.settings.thresholds,
                  location.isOpen
                );

                return (
                  <article
                    key={location.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <div className="relative h-36 bg-slate-100">
                        <LocationImage
                          src={location.imageUrl}
                          alt={location.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-200 truncate">
                              {location.category} · {location.building}
                            </p>
                            <h3 className="font-display text-lg font-bold leading-snug truncate">
                              {location.name}
                            </h3>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold shrink-0">
                            {location.isOpen ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                                <span className="text-emerald-200">Open</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 text-slate-300" />
                                <span className="text-slate-200">Closed</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 space-y-4">
                        <div className="grid grid-cols-3 gap-2 text-center py-2.5 border-b border-slate-100">
                          <div>
                            <p className="text-[11px] text-slate-500">Queue Count</p>
                            <p className="font-mono-num text-lg font-bold text-slate-900 inline-flex items-center gap-1 mt-0.5">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              <span>{location.queueCount}</span>
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Est. Wait</p>
                            <p className="font-mono-num text-lg font-bold text-[#0F3D8A] inline-flex items-center gap-1 mt-0.5">
                              <Clock className="w-3.5 h-3.5 text-teal-600" />
                              <span>
                                {prediction.isAvailable ? `${prediction.estimatedMinutes}m` : '—'}
                              </span>
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Avg Speed</p>
                            <p className="font-mono-num text-sm font-semibold text-slate-800 mt-1">
                              {location.avgServiceTimeMin}m / person
                            </p>
                          </div>
                        </div>

                        <CongestionIndicator meta={congestion} queueCount={location.queueCount} />

                        <p className="text-[11px] text-slate-500">
                          {formatRelativeTime(location.lastUpdatedAt)} ·{' '}
                          {prediction.activeCountersCount} active{' '}
                          {prediction.activeCountersCount === 1 ? 'counter' : 'counters'}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-1 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          navigate('student_location_details', { locationId: location.id })
                        }
                        className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        disabled={!location.isOpen || prediction.activeCountersCount === 0}
                        onClick={() =>
                          navigate('student_join_queue', { locationId: location.id })
                        }
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
                      >
                        {location.isOpen ? 'Join Queue' : 'Closed'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
};
