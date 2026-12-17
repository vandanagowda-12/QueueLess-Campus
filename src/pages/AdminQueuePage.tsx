import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Minus, Megaphone, CheckCircle2, XCircle, Play } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { TokenStatus } from '../models/types';
import { dataService } from '../services/dataService';
import { calculateWaitingTime } from '../utils/queueCalculations';

export const AdminQueuePage: React.FC = () => {
  const { db, adminQueueTab, showToast } = useQueueLess();
  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const counters = useMemo(() => Object.values(db.serviceCounters || {}), [db.serviceCounters]);
  const tokens = useMemo(
    () =>
      Object.values(db.queueTokens || {}).sort((a, b) => b.createdAt - a.createdAt),
    [db.queueTokens]
  );

  const [selectedLocId, setSelectedLocId] = useState<string>('all');
  const [selectedCounterMap, setSelectedCounterMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (adminQueueTab === 'tokens' && typeof document !== 'undefined') {
      const el = document.getElementById('token-management-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [adminQueueTab]);

  const visibleTokens = useMemo(() => {
    if (selectedLocId === 'all') return tokens;
    return tokens.filter((t) => t.locationId === selectedLocId);
  }, [tokens, selectedLocId]);

  const handleCallNext = async (locationId: string) => {
    const locCounters = counters.filter((c) => c.locationId === locationId && c.isActive);
    const idleCounter = locCounters.find((c) => !c.currentTokenId);
    const chosenCounterId =
      selectedCounterMap[locationId] || idleCounter?.id || locCounters[0]?.id;
    if (!chosenCounterId) {
      showToast('No Active Counter', 'Enable at least one counter before calling tokens.', 'warning');
      return;
    }
    const called = await dataService.callNextToken(locationId, chosenCounterId);
    if (!called) {
      showToast('Queue Empty', 'No waiting virtual tokens in this location right now.', 'info');
      return;
    }
    showToast(
      `Called ${called.tokenNumber}`,
      `${called.studentName} has been notified to proceed to ${called.counterName}.`,
      'success'
    );
  };

  return (
    <AdminShell title="Queue & Token Management">
      <div className="space-y-6 animate-enter">
        {/* Per-Location Queue Controls */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {locations.map((loc) => {
            const locCounters = counters.filter((c) => c.locationId === loc.id && c.isActive);
            const pred = calculateWaitingTime(
              loc.queueCount,
              loc.avgServiceTimeMin,
              locCounters,
              loc.isOpen
            );
            const waitingTokensCount = tokens.filter(
              (t) =>
                t.locationId === loc.id &&
                (t.status === 'Waiting' || t.status === 'Approaching')
            ).length;

            return (
              <div
                key={loc.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {loc.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Est. Wait:{' '}
                      <span className="font-mono-num font-semibold text-[#0F3D8A]">
                        {pred.isAvailable ? `${pred.estimatedMinutes} min` : 'Closed'}
                      </span>{' '}
                      · {waitingTokensCount} virtual waiting
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void dataService.toggleLocationOpen(loc.id, !loc.isOpen)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      loc.isOpen
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {loc.isOpen ? 'Open' : 'Closed'}
                  </button>
                </div>

                {/* Adjust Queue Count */}
                <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
                  <span className="text-xs font-semibold text-slate-600">Queue Count</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void dataService.adjustLocationQueueCount(loc.id, -1)}
                      className="min-w-[38px] min-h-[38px] rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                      aria-label={`Decrease ${loc.name} count`}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono-num text-xl font-bold text-slate-900 w-10 text-center">
                      {loc.queueCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => void dataService.adjustLocationQueueCount(loc.id, 1)}
                      className="min-w-[38px] min-h-[38px] rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                      aria-label={`Increase ${loc.name} count`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Call Next Token */}
                <div className="flex items-center gap-2">
                  <select
                    value={
                      selectedCounterMap[loc.id] ||
                      locCounters.find((c) => !c.currentTokenId)?.id ||
                      locCounters[0]?.id ||
                      ''
                    }
                    onChange={(e) =>
                      setSelectedCounterMap((prev) => ({ ...prev, [loc.id]: e.target.value }))
                    }
                    className="flex-1 min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    {locCounters.length === 0 ? (
                      <option value="">No active counters</option>
                    ) : (
                      locCounters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="button"
                    disabled={locCounters.length === 0 || waitingTokensCount === 0}
                    onClick={() => void handleCallNext(loc.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Call Next</span>
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Active & Recent Tokens Table */}
        <section
          id="token-management-section"
          className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              Token Management · Virtual Token Queue ({visibleTokens.length})
            </h2>
            <select
              value={selectedLocId}
              onChange={(e) => setSelectedLocId(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            >
              <option value="all">All Locations</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Counter</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTokens.map((tok) => {
                  const locCounters = counters.filter(
                    (c) => c.locationId === tok.locationId && c.isActive
                  );
                  return (
                    <tr key={tok.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono-num font-bold text-[#0F3D8A]">
                        {tok.tokenNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{tok.studentName}</p>
                        <p className="font-mono-num text-xs text-slate-500">{tok.studentId}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{tok.locationName}</td>
                      <td className="py-3 px-4">
                        <select
                          value={tok.status}
                          onChange={(e) =>
                            void dataService.updateTokenStatus(
                              tok.id,
                              e.target.value as TokenStatus,
                              tok.counterId || locCounters[0]?.id || null
                            )
                          }
                          className="min-h-[34px] px-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                        >
                          {(['Waiting', 'Approaching', 'Called', 'Serving', 'Completed', 'Cancelled', 'Missed'] as TokenStatus[]).map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {tok.counterName || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void dataService.updateTokenStatus(
                                tok.id,
                                'Serving',
                                tok.counterId || locCounters[0]?.id || null
                              )
                            }
                            className="p-2 min-h-[34px] rounded-lg bg-blue-50 text-[#0F3D8A] hover:bg-blue-100"
                            title="Serve Token"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void dataService.updateTokenStatus(tok.id, 'Completed')
                            }
                            className="p-2 min-h-[34px] rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            title="Complete Token"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void dataService.updateTokenStatus(tok.id, 'Cancelled')
                            }
                            className="p-2 min-h-[34px] rounded-lg bg-red-50 text-red-700 hover:bg-red-100"
                            title="Cancel Token"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
};
