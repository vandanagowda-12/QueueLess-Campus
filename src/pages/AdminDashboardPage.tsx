import React, { useMemo } from 'react';
import {
  MapPin,
  MonitorCheck,
  Users,
  Ticket,
  FileWarning,
  CheckCircle2,
  ArrowRight,
  Plus,
  Minus,
} from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { dataService } from '../services/dataService';
import { calculateWaitingTime, getCongestionMeta } from '../utils/queueCalculations';

export const AdminDashboardPage: React.FC = () => {
  const { db, navigate } = useQueueLess();

  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const counters = useMemo(() => Object.values(db.serviceCounters || {}), [db.serviceCounters]);
  const tokens = useMemo(() => Object.values(db.queueTokens || {}), [db.queueTokens]);
  const reports = useMemo(() => Object.values(db.queueReports || {}), [db.queueReports]);

  const activeCounters = counters.filter((c) => c.isActive).length;
  const totalWaiting = locations.reduce((s, l) => s + (l.isOpen ? l.queueCount : 0), 0);
  const activeTokens = tokens.filter((t) =>
    ['Waiting', 'Approaching', 'Called', 'Serving'].includes(t.status)
  ).length;
  const pendingReports = reports.filter((r) => r.status === 'Pending').length;
  const completedTokens = tokens.filter((t) => t.status === 'Completed').length;

  const summaryCards = [
    {
      label: 'Campus Locations',
      value: locations.length,
      icon: MapPin,
      action: () => navigate('admin_locations', { adminLocTab: 'locations' }),
    },
    {
      label: 'Active Service Counters',
      value: activeCounters,
      icon: MonitorCheck,
      action: () => navigate('admin_locations', { adminLocTab: 'counters' }),
    },
    {
      label: 'People Waiting Now',
      value: totalWaiting,
      icon: Users,
      action: () => navigate('admin_queue', { adminQueueTab: 'queues' }),
    },
    {
      label: 'Active Virtual Tokens',
      value: activeTokens,
      icon: Ticket,
      action: () => navigate('admin_queue', { adminQueueTab: 'tokens' }),
    },
    {
      label: 'Pending Student Reports',
      value: pendingReports,
      icon: FileWarning,
      action: () => navigate('admin_reports'),
    },
    {
      label: 'Completed Tokens',
      value: completedTokens,
      icon: CheckCircle2,
      action: () => navigate('admin_analytics'),
    },
  ];

  return (
    <AdminShell title="Admin Control Centre">
      <div className="space-y-6 animate-enter">
        {/* 6 KPI Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={card.action}
                className="bg-white rounded-2xl border border-slate-200 p-4 text-left hover:border-[#0F3D8A]/40 transition-colors"
              >
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <Icon className="w-4 h-4 text-[#0F3D8A]" />
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <p className="font-mono-num text-2xl font-bold text-slate-900">{card.value}</p>
                <p className="text-xs text-slate-500 mt-1">{card.label}</p>
              </button>
            );
          })}
        </section>

        {/* Quick Live Queue Controls */}
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Live Queue Control Overview
              </h2>
              <p className="text-xs text-slate-500">
                Changes made here update the student home dashboard and Smart Recommendations
                immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('admin_queue')}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
            >
              Open Full Queue Manager
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Queue Count</th>
                  <th className="py-3 px-4 text-right">Est. Wait</th>
                  <th className="py-3 px-4">Congestion</th>
                  <th className="py-3 px-4 text-right">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locations.map((loc) => {
                  const locCounters = counters.filter((c) => c.locationId === loc.id);
                  const pred = calculateWaitingTime(
                    loc.queueCount,
                    loc.avgServiceTimeMin,
                    locCounters,
                    loc.isOpen
                  );
                  const cong = getCongestionMeta(
                    loc.queueCount,
                    db.settings.thresholds,
                    loc.isOpen
                  );
                  return (
                    <tr key={loc.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">{loc.name}</td>
                      <td className="py-3 px-4">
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
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900">
                        {loc.queueCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#0F3D8A] font-semibold">
                        {pred.isAvailable ? `${pred.estimatedMinutes} min` : '—'}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${cong.textClass}`}>
                        {cong.label}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void dataService.adjustLocationQueueCount(loc.id, -1)}
                            className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                            aria-label={`Decrease ${loc.name} queue`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void dataService.adjustLocationQueueCount(loc.id, 1)}
                            className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                            aria-label={`Increase ${loc.name} queue`}
                          >
                            <Plus className="w-3.5 h-3.5" />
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
