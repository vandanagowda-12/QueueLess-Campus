import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Edit3, Power, MonitorCheck } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CampusLocation } from '../models/types';
import { dataService } from '../services/dataService';

export const AdminLocationsPage: React.FC = () => {
  const { db, adminLocTab, setAdminLocTab, showToast } = useQueueLess();
  const locations = useMemo(() => Object.values(db.locations || {}), [db.locations]);
  const counters = useMemo(() => Object.values(db.serviceCounters || {}), [db.serviceCounters]);

  const [tab, setTab] = useState<'locations' | 'counters'>(adminLocTab);
  const [editingLoc, setEditingLoc] = useState<CampusLocation | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<CampusLocation | null>(null);

  useEffect(() => {
    setTab(adminLocTab);
  }, [adminLocTab]);

  const handleTabSwitch = (nextTab: 'locations' | 'counters') => {
    setTab(nextTab);
    setAdminLocTab(nextTab);
  };

  // Location form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<CampusLocation['category']>('Campus Service');
  const [building, setBuilding] = useState('');
  const [hours, setHours] = useState('09:00 AM – 05:00 PM');
  const [avgTime, setAvgTime] = useState(2.5);
  const [desc, setDesc] = useState('');

  // Counter form state
  const [counterLocId, setCounterLocId] = useState(locations[0]?.id || 'canteen');
  const [counterName, setCounterName] = useState('');
  const [counterStaff, setCounterStaff] = useState('');

  const startEdit = (loc: CampusLocation) => {
    setEditingLoc(loc);
    setName(loc.name);
    setCode(loc.code);
    setCategory(loc.category);
    setBuilding(loc.building);
    setHours(loc.operatingHours);
    setAvgTime(loc.avgServiceTimeMin);
    setDesc(loc.description);
    setShowAddForm(true);
  };

  const resetForm = () => {
    setEditingLoc(null);
    setName('');
    setCode('');
    setCategory('Campus Service');
    setBuilding('');
    setHours('09:00 AM – 05:00 PM');
    setAvgTime(2.5);
    setDesc('');
    setShowAddForm(false);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    const id =
      editingLoc?.id ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    await dataService.upsertLocation({
      id,
      name: name.trim(),
      code: code.trim().toUpperCase().slice(0, 4),
      category,
      building: building.trim() || 'Main Campus Block',
      description: desc.trim() || `${name.trim()} campus service counter.`,
      operatingHours: hours.trim(),
      queueCount: editingLoc?.queueCount ?? 0,
      avgServiceTimeMin: Math.max(0.5, avgTime),
      isOpen: editingLoc?.isOpen ?? true,
      imageUrl: editingLoc?.imageUrl,
      dataSourceMode: 'manual-admin',
    });
    showToast(
      editingLoc ? 'Location Updated' : 'Location Added',
      `${name.trim()} has been saved.`,
      'success'
    );
    resetForm();
  };

  const handleAddCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterName.trim()) return;
    const validLocId = db.locations[counterLocId] ? counterLocId : locations[0]?.id;
    if (!validLocId) {
      showToast('No Location', 'Create a campus location first before adding counters.', 'warning');
      return;
    }
    const id = `cnt-${Date.now()}`;
    await dataService.upsertCounter({
      id,
      locationId: validLocId,
      name: counterName.trim(),
      staffName: counterStaff.trim() || 'Duty Staff',
      isActive: true,
      serviceSpeedMultiplier: 1.0,
      currentTokenId: null,
      currentTokenNumber: null,
      updatedAt: Date.now(),
    });
    setCounterName('');
    setCounterStaff('');
    showToast('Counter Added', 'New service counter is now active.', 'success');
  };

  return (
    <AdminShell title="Locations & Counters">
      <div className="space-y-6 animate-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => handleTabSwitch('locations')}
              className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                tab === 'locations'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Location Management ({locations.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('counters')}
              className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                tab === 'counters'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Counter Management ({counters.length})
            </button>
          </div>

          {tab === 'locations' && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAddForm((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Campus Location</span>
            </button>
          )}
        </div>

        {tab === 'locations' ? (
          <>
            {showAddForm && (
              <form
                onSubmit={handleSaveLocation}
                className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-slate-900">
                  {editingLoc ? `Edit ${editingLoc.name}` : 'Add New Campus Location'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Location Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Health Clinic"
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Token Prefix Code
                    </label>
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="e.g. HLT"
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Avg Service Time (min)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      value={avgTime}
                      onChange={(e) => setAvgTime(Number(e.target.value))}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as CampusLocation['category'])
                      }
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="Dining">Dining</option>
                      <option value="Printing">Printing</option>
                      <option value="Administration">Administration</option>
                      <option value="Academic">Academic</option>
                      <option value="Finance">Finance</option>
                      <option value="Campus Service">Campus Service</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Building / Wing
                    </label>
                    <input
                      type="text"
                      value={building}
                      onChange={(e) => setBuilding(e.target.value)}
                      placeholder="Block A · Ground Floor"
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Operating Hours
                    </label>
                    <input
                      type="text"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="Services handled at this facility..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold"
                  >
                    {editingLoc ? 'Save Changes' : 'Create Location'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {locations.map((loc) => {
                const locCounters = counters.filter((c) => c.locationId === loc.id);
                return (
                  <div
                    key={loc.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-teal-700">
                          {loc.code} · {loc.category}
                        </p>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {loc.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {loc.building} · {locCounters.filter((c) => c.isActive).length}/
                          {locCounters.length} active counters
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void dataService.toggleLocationOpen(loc.id, !loc.isOpen)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold ${
                          loc.isOpen
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{loc.isOpen ? 'Open' : 'Closed'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-600">
                      <span>
                        Avg service time:{' '}
                        <strong className="font-mono-num text-slate-900">
                          {loc.avgServiceTimeMin} min
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        Queue:{' '}
                        <strong className="font-mono-num text-slate-900">
                          {loc.queueCount}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => startEdit(loc)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(loc)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={handleAddCounter}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row gap-3 items-end"
            >
              <div className="w-full sm:w-52">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location
                </label>
                <select
                  value={counterLocId}
                  onChange={(e) => setCounterLocId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 w-full">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Counter Name
                </label>
                <input
                  type="text"
                  required
                  value={counterName}
                  onChange={(e) => setCounterName(e.target.value)}
                  placeholder="e.g. Counter 4 (Express)"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex-1 w-full">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Staff Name
                </label>
                <input
                  type="text"
                  value={counterStaff}
                  onChange={(e) => setCounterStaff(e.target.value)}
                  placeholder="Staff member name"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] whitespace-nowrap"
              >
                Add Counter
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
              {counters.map((counter) => {
                const loc = db.locations[counter.locationId];
                return (
                  <div
                    key={counter.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <MonitorCheck
                        className={`w-5 h-5 ${
                          counter.isActive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {loc?.name || counter.locationId} — {counter.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Staff: {counter.staffName} ·{' '}
                          {counter.currentTokenNumber
                            ? `Serving ${counter.currentTokenNumber}`
                            : 'Idle'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="text-xs text-slate-600 flex items-center gap-1.5">
                        <span>Speed:</span>
                        <select
                          value={counter.serviceSpeedMultiplier}
                          onChange={(e) =>
                            void dataService.upsertCounter({
                              ...counter,
                              serviceSpeedMultiplier: Number(e.target.value),
                            })
                          }
                          className="min-h-[36px] px-2 rounded-lg border border-slate-200 text-xs font-mono-num bg-white"
                        >
                          <option value={0.75}>0.75x (Slow)</option>
                          <option value={1}>1.0x (Normal)</option>
                          <option value={1.25}>1.25x (Fast)</option>
                          <option value={1.5}>1.5x (Express)</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          void dataService.upsertCounter({
                            ...counter,
                            isActive: !counter.isActive,
                          })
                        }
                        className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold ${
                          counter.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {counter.isActive ? 'Active (Disable)' : 'Disabled (Enable)'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={`Remove ${removeTarget?.name}?`}
        description="This removes the campus service location and its counters from live monitoring."
        confirmLabel="Remove Location"
        tone="danger"
        onConfirm={() => {
          if (removeTarget) {
            void dataService.removeLocation(removeTarget.id);
          }
          setRemoveTarget(null);
        }}
        onCancel={() => setRemoveTarget(null)}
      />
    </AdminShell>
  );
};
