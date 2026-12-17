import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { CongestionIndicator } from '../components/CongestionIndicator';
import { LocationImage } from '../components/LocationImage';
import {
  calculateWaitingTime,
  getCongestionMeta,
} from '../utils/queueCalculations';

export const ExploreLocationsPage: React.FC = () => {
  const { db, navigate } = useQueueLess();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'wait' | 'queue' | 'name'>('wait');

  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const counters = useMemo(() => Object.values(db.serviceCounters || {}), [db.serviceCounters]);
  const predHistory = useMemo(
    () => Object.values(db.predictionHistory || {}),
    [db.predictionHistory]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(locations.map((l) => l.category)))],
    [locations]
  );

  const enriched = useMemo(() => {
    return locations
      .map((loc) => {
        const locCounters = counters.filter((c) => c.locationId === loc.id);
        const locHist = predHistory.filter((h) => h.locationId === loc.id);
        const pred = calculateWaitingTime(
          loc.queueCount,
          loc.avgServiceTimeMin,
          locCounters,
          loc.isOpen,
          locHist
        );
        const cong = getCongestionMeta(loc.queueCount, db.settings.thresholds, loc.isOpen);
        return { loc, pred, cong };
      })
      .filter(({ loc }) => {
        const matchCat = category === 'All' || loc.category === category;
        const q = query.trim().toLowerCase();
        const matchQ =
          !q ||
          loc.name.toLowerCase().includes(q) ||
          loc.building.toLowerCase().includes(q) ||
          loc.description.toLowerCase().includes(q);
        return matchCat && matchQ;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.loc.name.localeCompare(b.loc.name);
        if (sortBy === 'queue') return a.loc.queueCount - b.loc.queueCount;
        if (!a.loc.isOpen && b.loc.isOpen) return 1;
        if (a.loc.isOpen && !b.loc.isOpen) return -1;
        return a.pred.estimatedMinutes - b.pred.estimatedMinutes;
      });
  }, [locations, counters, predHistory, db.settings.thresholds, category, query, sortBy]);

  return (
    <StudentShell title="Explore Campus Locations">
      <div className="space-y-6 animate-enter">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by facility name, building, or service..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/25 focus:border-[#0F3D8A]"
              />
            </div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'wait' | 'queue' | 'name')}
                aria-label="Sort campus locations"
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/25"
              >
                <option value="wait">Shortest Wait First</option>
                <option value="queue">Smallest Queue First</option>
                <option value="name">Alphabetical (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  category === cat
                    ? 'bg-[#0F3D8A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {enriched.map(({ loc, pred, cong }) => (
            <div
              key={loc.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4"
            >
              <div className="sm:w-36 h-32 sm:h-auto rounded-xl overflow-hidden shrink-0">
                <LocationImage
                  src={loc.imageUrl}
                  alt={loc.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900 truncate">
                      {loc.name}
                    </h3>
                    <span className="font-mono-num text-sm font-bold text-[#0F3D8A] shrink-0">
                      {pred.isAvailable ? `~${pred.estimatedMinutes} min` : 'Closed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {loc.building} · {loc.operatingHours}
                  </p>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">{loc.description}</p>
                </div>

                <CongestionIndicator meta={cong} queueCount={loc.queueCount} showBar={false} />

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('student_location_details', { locationId: loc.id })}
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    disabled={!loc.isOpen || pred.activeCountersCount === 0}
                    onClick={() => navigate('student_join_queue', { locationId: loc.id })}
                    className="flex-1 inline-flex items-center justify-center gap-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    <span>Join Queue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </StudentShell>
  );
};
