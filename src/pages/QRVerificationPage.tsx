import React, { useMemo } from 'react';
import { Ticket, Clock, MapPin, PlusCircle } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { QRCodeDisplay } from '../components/QRCodeDisplay';

export const QRVerificationPage: React.FC = () => {
  const { db, currentUser, selectedTokenId, setSelectedTokenId, navigate } = useQueueLess();

  const myActiveTokens = useMemo(() => {
    if (!currentUser) return [];
    return Object.values(db.queueTokens || {})
      .filter(
        (t) =>
          t.studentUid === currentUser.uid &&
          ['Waiting', 'Approaching', 'Called', 'Serving'].includes(t.status)
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.queueTokens, currentUser]);

  const activeToken = useMemo(() => {
    if (selectedTokenId && db.queueTokens[selectedTokenId]) {
      const candidate = db.queueTokens[selectedTokenId];
      if (!currentUser || candidate.studentUid === currentUser.uid) {
        return candidate;
      }
    }
    return myActiveTokens[0] || null;
  }, [db.queueTokens, selectedTokenId, currentUser, myActiveTokens]);

  return (
    <StudentShell title="Digital Token QR Code">
      <div className="max-w-2xl mx-auto space-y-6 animate-enter">
        {myActiveTokens.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {myActiveTokens.map((tok) => (
              <button
                key={tok.id}
                type="button"
                onClick={() => setSelectedTokenId(tok.id)}
                className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                  activeToken?.id === tok.id
                    ? 'bg-[#0F3D8A] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tok.tokenNumber} · {tok.locationName}
              </button>
            ))}
          </div>
        )}

        {activeToken ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 text-center space-y-5">
            <div>
              <p className="text-xs font-semibold text-teal-700">
                Digital Token QR Code · Status: {activeToken.status}
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                {activeToken.tokenNumber} — {activeToken.locationName}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Issued for {activeToken.studentName} ({activeToken.studentId})
              </p>
            </div>

            <div className="flex justify-center">
              <QRCodeDisplay
                value={JSON.stringify({
                  tokenId: activeToken.tokenNumber,
                  verificationCode: activeToken.verificationCode,
                })}
                displayText={`${activeToken.tokenNumber} · ${activeToken.verificationCode}`}
                size={220}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 text-center max-w-md mx-auto pt-2">
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>Position</span>
                </p>
                <p className="font-mono-num text-base font-bold text-slate-900 mt-0.5">
                  {activeToken.position > 0 ? `#${activeToken.position}` : 'At Counter'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Est. Wait</span>
                </p>
                <p className="font-mono-num text-base font-bold text-[#0F3D8A] mt-0.5">
                  {activeToken.estimatedWaitMin}m
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Counter</p>
                <p className="text-xs font-semibold text-slate-900 mt-1 truncate">
                  {activeToken.counterName || 'Next open'}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Present this QR code to campus counter staff when your turn is called. Only your
              token ID and verification code are stored inside the QR code.
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('student_ticket', { tokenId: activeToken.id })}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
              >
                <Ticket className="w-4 h-4" />
                <span>Open Full Ticket View</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('student_tokens')}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View My Tokens
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              No Active Digital Token QR Code
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Join any open campus facility queue to generate your personal virtual token and QR
              code.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('student_join_queue')}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold hover:bg-[#0C3170]"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Join Queue to Generate QR</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('student_home')}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Browse Live Queues
              </button>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
};
