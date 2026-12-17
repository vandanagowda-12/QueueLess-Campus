import React, { useMemo, useState } from 'react';
import { ArrowLeft, XCircle, QrCode, Clock, CheckCircle2 } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { QRCodeDisplay } from '../components/QRCodeDisplay';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { dataService } from '../services/dataService';

export const DigitalTicketPage: React.FC = () => {
  const { db, selectedTokenId, currentUser, navigate, showToast } = useQueueLess();
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const token = useMemo(() => {
    if (selectedTokenId && db.queueTokens[selectedTokenId]) {
      return db.queueTokens[selectedTokenId];
    }
    if (!currentUser) return null;
    return (
      Object.values(db.queueTokens || {})
        .filter((t) => t.studentUid === currentUser.uid)
        .sort((a, b) => b.createdAt - a.createdAt)[0] || null
    );
  }, [db.queueTokens, selectedTokenId, currentUser]);

  if (!token) {
    return (
      <StudentShell title="Digital Token Ticket">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">No Digital Token Selected</p>
          <p className="text-sm text-slate-500">
            Join any open campus queue to generate a digital token ticket.
          </p>
          <button
            type="button"
            onClick={() => navigate('student_home')}
            className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold"
          >
            Browse Campus Queues
          </button>
        </div>
      </StudentShell>
    );
  }

  const isActive = ['Waiting', 'Approaching', 'Called', 'Serving'].includes(token.status);

  const statusStyles: Record<string, string> = {
    Waiting: 'bg-blue-50 text-[#0F3D8A] border-blue-200',
    Approaching: 'bg-amber-50 text-amber-800 border-amber-200',
    Called: 'bg-teal-50 text-teal-800 border-teal-200',
    Serving: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Completed: 'bg-slate-100 text-slate-700 border-slate-200',
    Cancelled: 'bg-red-50 text-red-700 border-red-200',
    Missed: 'bg-red-50 text-red-700 border-red-200',
  };

  const handleCancelToken = async () => {
    setConfirmCancelOpen(false);
    await dataService.updateTokenStatus(token.id, 'Cancelled');
    showToast('Token Cancelled', `${token.tokenNumber} has been cancelled.`, 'info');
  };

  return (
    <StudentShell title="Digital Token Ticket">
      <div className="max-w-xl mx-auto space-y-5 animate-enter">
        <button
          type="button"
          onClick={() => navigate('student_tokens')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Tokens</span>
        </button>

        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          {/* Ticket Header */}
          <div className="bg-gradient-to-r from-[#0F3D8A] to-[#0D9488] px-6 py-5 text-white flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-teal-200">QueueLess Campus</p>
              <h2 className="font-display text-xl font-bold mt-0.5">{token.locationName}</h2>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-blue-100">Token Number</p>
              <p className="font-mono-num text-2xl font-bold">{token.tokenNumber}</p>
            </div>
          </div>

          {/* Ticket Body */}
          <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Student</p>
                <p className="text-sm font-semibold text-slate-900">
                  {token.studentName} ·{' '}
                  <span className="font-mono-num text-slate-600">{token.studentId}</span>
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-lg border text-xs font-semibold ${
                  statusStyles[token.status] || statusStyles.Waiting
                }`}
              >
                Status: {token.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Queue Position</p>
                <p className="font-mono-num text-xl font-bold text-slate-900 mt-0.5">
                  {token.position > 0 ? `#${token.position}` : 'Counter'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Est. Wait</p>
                <p className="font-mono-num text-xl font-bold text-[#0F3D8A] mt-0.5">
                  {isActive ? `${token.estimatedWaitMin}m` : 'Done'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Assigned Counter</p>
                <p className="text-xs font-semibold text-slate-900 mt-1.5 truncate">
                  {token.counterName || 'Next available'}
                </p>
              </div>
            </div>

            {/* QR Code Verification */}
            <div className="flex flex-col items-center text-center space-y-2 pt-2">
              <QRCodeDisplay
                value={JSON.stringify({
                  tokenId: token.tokenNumber,
                  verificationCode: token.verificationCode,
                })}
                displayText={`${token.tokenNumber} · ${token.verificationCode}`}
                size={168}
                label={`Token ${token.tokenNumber}`}
              />
              <p className="text-xs text-slate-500 max-w-xs">
                Present this QR code at {token.locationName} for staff verification. Only your
                token ID and verification code are stored inside the QR code.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-3 border-t border-slate-100">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Issued {new Date(token.createdAt).toLocaleString()}</span>
              </span>
              {token.status === 'Called' && (
                <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Proceed to counter now</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('student_qr', { tokenId: token.id })}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <QrCode className="w-4 h-4" />
                <span>Full-Screen QR</span>
              </button>
              {isActive ? (
                <button
                  type="button"
                  onClick={() => setConfirmCancelOpen(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Cancel Token</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('student_profile')}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
                >
                  <span>Rate Experience</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancelOpen}
        title="Cancel Virtual Token?"
        description={`Are you sure you want to cancel token ${token.tokenNumber} for ${token.locationName}? Your queue spot will be released immediately.`}
        confirmLabel="Yes, Cancel Token"
        tone="danger"
        onConfirm={() => void handleCancelToken()}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </StudentShell>
  );
};
