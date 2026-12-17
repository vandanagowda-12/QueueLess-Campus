import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Play, Megaphone, XCircle } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { AdminShell } from '../components/AdminShell';
import { QRScannerWidget } from '../components/QRScannerWidget';
import { QueueToken, TokenStatus } from '../models/types';
import { dataService } from '../services/dataService';

export const AdminVerifyTokenPage: React.FC = () => {
  const { db, showToast } = useQueueLess();
  const [matchedTokenId, setMatchedTokenId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCounterId, setSelectedCounterId] = useState<string>('');

  const matchedToken: QueueToken | null = matchedTokenId
    ? db.queueTokens[matchedTokenId] || dataService.findTokenByIdentifier(matchedTokenId)
    : null;

  const activeLocationCounters = useMemo(() => {
    if (!matchedToken) return [];
    return Object.values(db.serviceCounters || {}).filter(
      (c) => c.locationId === matchedToken.locationId && c.isActive
    );
  }, [db.serviceCounters, matchedToken]);

  const activeTokensInDb = useMemo(() => {
    return Object.values(db.queueTokens || {})
      .filter((t) => ['Waiting', 'Approaching', 'Called', 'Serving'].includes(t.status))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.queueTokens]);

  const handleVerify = (rawCode: string) => {
    const match = dataService.findTokenByIdentifier(rawCode);
    if (match) {
      setMatchedTokenId(match.id);
      setErrorMsg(null);
      const countersForLoc = Object.values(db.serviceCounters || {}).filter(
        (c) => c.locationId === match.locationId && c.isActive
      );
      setSelectedCounterId(match.counterId || countersForLoc[0]?.id || '');
      showToast(
        'Token Verified',
        `Verified ${match.tokenNumber} (${match.locationName}).`,
        'success'
      );
    } else {
      setMatchedTokenId(null);
      setErrorMsg(`Token "${rawCode.trim()}" not found in active or historical records.`);
    }
  };

  const handleStatusUpdate = async (status: TokenStatus) => {
    if (!matchedToken) return;
    const counterToAssign =
      status === 'Called' || status === 'Serving'
        ? selectedCounterId || activeLocationCounters[0]?.id || null
        : matchedToken.counterId || null;

    await dataService.updateTokenStatus(matchedToken.id, status, counterToAssign);
    showToast(
      `Token ${matchedToken.tokenNumber} Updated`,
      `Status changed to ${status}. Student dashboard updated.`,
      'success'
    );
  };

  return (
    <AdminShell title="QR Token Verification">
      <div className="max-w-3xl mx-auto space-y-6 animate-enter">
        <QRScannerWidget
          title="Admin Counter QR Verification"
          onVerifyCode={handleVerify}
        />

        {matchedToken && (
          <div className="bg-white rounded-2xl border border-emerald-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                <span>Verified Token Record</span>
              </div>
              <div className="text-right">
                <span className="font-mono-num text-xl font-bold text-[#0F3D8A] block">
                  {matchedToken.tokenNumber}
                </span>
                <span className="font-mono-num text-[11px] text-slate-500">
                  {matchedToken.verificationCode}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100 text-xs">
              <div>
                <p className="text-slate-500">Student Name</p>
                <p className="font-semibold text-slate-900 mt-0.5">{matchedToken.studentName}</p>
              </div>
              <div>
                <p className="text-slate-500">Student ID</p>
                <p className="font-mono-num font-semibold text-slate-900 mt-0.5">
                  {matchedToken.studentId}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Service Location</p>
                <p className="font-semibold text-slate-900 mt-0.5">{matchedToken.locationName}</p>
              </div>
              <div>
                <p className="text-slate-500">Queue Position</p>
                <p className="font-mono-num font-semibold text-slate-900 mt-0.5">
                  {matchedToken.position > 0 ? `#${matchedToken.position}` : 'At Counter'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Current Token Status</p>
                <p className="font-semibold text-teal-700 mt-0.5">{matchedToken.status}</p>
              </div>
              <div>
                <p className="text-slate-500">Issued Date & Time</p>
                <p className="text-slate-700 mt-0.5">
                  {new Date(matchedToken.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Counter selector + Status update controls */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <label className="text-xs font-semibold text-slate-700 shrink-0">
                  Assign Counter:
                </label>
                <select
                  value={selectedCounterId || activeLocationCounters[0]?.id || ''}
                  onChange={(e) => setSelectedCounterId(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                >
                  {activeLocationCounters.length === 0 ? (
                    <option value="">No active counters available</option>
                  ) : (
                    activeLocationCounters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.staffName})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleStatusUpdate('Called')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                >
                  <Megaphone className="w-4 h-4" />
                  <span>Call Token</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusUpdate('Serving')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
                >
                  <Play className="w-4 h-4" />
                  <span>Mark Serving</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusUpdate('Completed')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Completed</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusUpdate('Cancelled')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Cancel Token</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Live Active Tokens currently stored in DB */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Active Virtual Tokens in Database ({activeTokensInDb.length})
            </h3>
            <span className="text-xs text-slate-500">Tap any live token to inspect & verify</span>
          </div>
          {activeTokensInDb.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              No active virtual tokens are currently in the queue.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeTokensInDb.map((tok) => (
                <div
                  key={tok.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      <span className="font-mono-num text-[#0F3D8A]">{tok.tokenNumber}</span> ·{' '}
                      {tok.studentName} ({tok.studentId})
                    </p>
                    <p className="text-slate-500">
                      {tok.locationName} · {tok.status} ·{' '}
                      {tok.position > 0 ? `Pos #${tok.position}` : 'At Counter'} ·{' '}
                      <span className="font-mono-num">{tok.verificationCode}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVerify(tok.tokenNumber)}
                    className="px-3 py-1.5 min-h-[36px] rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold text-slate-800 whitespace-nowrap"
                  >
                    Select & Verify
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
};
