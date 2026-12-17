import React, { useMemo, useState } from 'react';
import { Ticket, History, QrCode, ArrowRight } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';

export const MyTokensPage: React.FC = () => {
  const { db, currentUser, navigate } = useQueueLess();
  const [tab, setTab] = useState<'active' | 'history'>('active');

  const myTokens = useMemo(() => {
    if (!currentUser) return [];
    return Object.values(db.queueTokens || {})
      .filter((t) => t.studentUid === currentUser.uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.queueTokens, currentUser]);

  const activeTokens = myTokens.filter((t) =>
    ['Waiting', 'Approaching', 'Called', 'Serving'].includes(t.status)
  );
  const historyTokens = myTokens.filter((t) =>
    ['Completed', 'Cancelled', 'Missed'].includes(t.status)
  );

  const visible = tab === 'active' ? activeTokens : historyTokens;

  return (
    <StudentShell title="My Tokens">
      <div className="space-y-5 animate-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                tab === 'active'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Active Tokens ({activeTokens.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                tab === 'history'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Token History ({historyTokens.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('student_qr')}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <QrCode className="w-4 h-4 text-[#0F3D8A]" />
            <span>QR Display & Scanner</span>
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              {tab === 'active' ? 'No Active Virtual Tokens' : 'No Past Tokens Yet'}
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {tab === 'active'
                ? 'Join a queue from the Home dashboard or Smart Recommendations to obtain your digital token.'
                : 'Completed and cancelled tokens will appear here for your service history.'}
            </p>
            {tab === 'active' && (
              <button
                type="button"
                onClick={() => navigate('student_home')}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-sm font-semibold"
              >
                Explore Live Queues
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visible.map((tok) => (
              <div
                key={tok.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-teal-700">{tok.status}</p>
                    <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                      {tok.locationName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Issued {new Date(tok.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="font-mono-num text-xl font-bold text-[#0F3D8A]">
                    {tok.tokenNumber}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <span className="text-slate-600">
                    {tok.position > 0
                      ? `Position #${tok.position} · ~${tok.estimatedWaitMin}m wait`
                      : tok.counterName || 'Counter service'}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('student_ticket', { tokenId: tok.id })}
                    className="inline-flex items-center gap-1 font-semibold text-[#0F3D8A] hover:underline min-h-[36px]"
                  >
                    <span>Open Ticket</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentShell>
  );
};
