import React, { useEffect, useState } from 'react';
import { Sliders, Database, RotateCcw, Save, Radio } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { dataService } from '../services/dataService';

export const AdminSettingsPage: React.FC = () => {
  const { db, isFirebaseMode, resetDemoData, showToast } = useQueueLess();

  const [lowMax, setLowMax] = useState(db.settings.thresholds.lowMax);
  const [moderateMax, setModerateMax] = useState(db.settings.thresholds.moderateMax);
  const [highMax, setHighMax] = useState(db.settings.thresholds.highMax);
  const [resetConfirm, setResetConfirm] = useState(false);

  useEffect(() => {
    setLowMax(db.settings.thresholds.lowMax);
    setModerateMax(db.settings.thresholds.moderateMax);
    setHighMax(db.settings.thresholds.highMax);
  }, [db.settings.thresholds]);

  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeLow = Math.max(1, lowMax);
    const safeMod = Math.max(safeLow + 1, moderateMax);
    const safeHigh = Math.max(safeMod + 1, highMax);

    await dataService.updateSettings({
      ...db.settings,
      thresholds: {
        lowMax: safeLow,
        moderateMax: safeMod,
        highMax: safeHigh,
      },
    });
    setLowMax(safeLow);
    setModerateMax(safeMod);
    setHighMax(safeHigh);
    showToast('Thresholds Saved', 'Congestion levels across all screens updated.', 'success');
  };

  return (
    <AdminShell title="Admin Settings">
      <div className="max-w-4xl space-y-6 animate-enter">
        {/* Congestion Thresholds */}
        <form
          onSubmit={handleSaveThresholds}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0F3D8A] flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Congestion Monitoring Thresholds
              </h2>
              <p className="text-xs text-slate-500">
                Configure queue-count cutoffs for Low, Moderate, High, and Critical indicators.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-emerald-700 mb-1.5">
                Low Congestion Max (Green)
              </label>
              <input
                type="number"
                min={1}
                value={lowMax}
                onChange={(e) => setLowMax(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-amber-700 mb-1.5">
                Moderate Max (Yellow)
              </label>
              <input
                type="number"
                min={2}
                value={moderateMax}
                onChange={(e) => setModerateMax(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-orange-700 mb-1.5">
                High Max (Orange; above is Red)
              </label>
              <input
                type="number"
                min={3}
                value={highMax}
                onChange={(e) => setHighMax(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono-num"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
          >
            <Save className="w-4 h-4" />
            <span>Save Thresholds</span>
          </button>
        </form>

        {/* Database & Future Sensor Integration Readiness */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-[#0F3D8A]" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Database & Demo Persistence
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Active backend:{' '}
              <strong>
                {isFirebaseMode
                  ? 'Firebase Realtime Database (Live)'
                  : 'Persistent LocalStorage Demonstration Mode'}
              </strong>
              . All admin changes sync immediately across Student and Admin views.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetConfirm(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Demo Data</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <Radio className="w-5 h-5 text-teal-600" />
              <h3 className="font-display text-base font-bold text-slate-900">
                External Sensor Integration Readiness
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Status: <strong>No physical cameras or people-counting sensors are connected.</strong>{' '}
              Each campus location includes a `dataSourceMode` field (`manual-admin` vs.
              `future-sensor-ready`) so future IoT counters or occupancy feeds can update
              `locations/{'{id}'}/queueCount` securely.
            </p>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetConfirm}
        title="Reset Demonstration Dataset?"
        description="Restores Canteen (18), Xerox Shop (7), Administrative Office (12), Library (5), and Fees Counter (10), along with sample tokens, reports, and analytics."
        confirmLabel="Confirm Reset"
        tone="danger"
        onConfirm={() => {
          setResetConfirm(false);
          void resetDemoData();
        }}
        onCancel={() => setResetConfirm(false)}
      />
    </AdminShell>
  );
};
