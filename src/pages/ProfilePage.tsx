import React, { useEffect, useMemo, useState } from 'react';
import {
  User,
  Star,
  History,
  LogOut,
  RotateCcw,
  Save,
} from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';
import { StudentShell } from '../components/StudentShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { dataService } from '../services/dataService';

export const ProfilePage: React.FC = () => {
  const {
    db,
    currentUser,
    studentProfileSection,
    updateCurrentProfile,
    logout,
    resetDemoData,
    showToast,
  } = useQueueLess();

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [department, setDepartment] = useState(
    currentUser?.department || 'Computer Science & Engineering'
  );
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName);
      setDepartment(currentUser.department || 'Computer Science & Engineering');
    }
  }, [currentUser]);

  useEffect(() => {
    if (studentProfileSection === 'feedback' && typeof document !== 'undefined') {
      const el = document.getElementById('student-feedback-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [studentProfileSection]);

  // Feedback form state
  const completedTokens = useMemo(() => {
    if (!currentUser) return [];
    return Object.values(db.queueTokens || {})
      .filter((t) => t.studentUid === currentUser.uid && t.status === 'Completed')
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.queueTokens, currentUser]);

  const myFeedback = useMemo(() => {
    if (!currentUser) return [];
    return Object.values(db.feedback || {})
      .filter((f) => f.studentUid === currentUser.uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.feedback, currentUser]);

  const unratedTokens = completedTokens.filter(
    (tok) => !myFeedback.some((f) => f.tokenId === tok.id)
  );

  const [selectedFeedbackTokenId, setSelectedFeedbackTokenId] = useState(
    unratedTokens[0]?.id || completedTokens[0]?.id || ''
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    await updateCurrentProfile({
      fullName: fullName.trim(),
      department: department.trim(),
    });
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const tok = db.queueTokens[selectedFeedbackTokenId] || completedTokens[0];
    if (!tok) {
      showToast('No Completed Visit', 'Complete a virtual token visit before submitting feedback.', 'warning');
      return;
    }
    await dataService.submitFeedback({
      token: tok,
      student: currentUser,
      rating,
      comment: comment || 'Smooth campus queue experience.',
    });
    setComment('');
    showToast('Feedback Submitted', 'Thank you for rating your campus service experience.', 'success');
  };

  return (
    <StudentShell title="Student Profile & History">
      <div className="space-y-6 animate-enter">
        {/* Profile Details */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0F3D8A] text-white flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Student Profile
                </h2>
                <p className="text-xs text-slate-500">
                  {currentUser?.email} · ID: <span className="font-mono-num">{currentUser?.studentId}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170]"
              >
                <Save className="w-4 h-4" />
                <span>Save Profile</span>
              </button>
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Demo Data</span>
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </form>

          {/* 5-Star Feedback Screen */}
          <form
            id="student-feedback-section"
            onSubmit={handleFeedbackSubmit}
            className={`lg:col-span-5 bg-white rounded-2xl border p-6 space-y-4 transition-colors ${
              studentProfileSection === 'feedback'
                ? 'border-teal-500 ring-2 ring-teal-500/20'
                : 'border-slate-200'
            }`}
          >
            <h3 className="font-display text-base font-bold text-slate-900">
              Rate Completed Service
            </h3>
            {completedTokens.length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete a campus visit token to unlock 5-star service feedback.
              </p>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Completed Visit
                  </label>
                  <select
                    value={selectedFeedbackTokenId || completedTokens[0]?.id}
                    onChange={(e) => setSelectedFeedbackTokenId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {completedTokens.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tokenNumber} — {t.locationName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Your Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-amber-50"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= rating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Feedback Comment
                  </label>
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share counter speed or experience notes..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                >
                  Submit Feedback
                </button>
              </>
            )}
          </form>
        </section>

        {/* Service History & Submitted Feedback */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#0F3D8A]" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Service Visit History ({completedTokens.length})
              </h3>
            </div>
            {completedTokens.length === 0 ? (
              <p className="text-xs text-slate-500">No completed visits recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {completedTokens.map((tok) => (
                  <div key={tok.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {tok.locationName} ·{' '}
                        <span className="font-mono-num text-[#0F3D8A]">{tok.tokenNumber}</span>
                      </p>
                      <p className="text-slate-500">
                        {new Date(tok.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="font-mono-num font-semibold text-emerald-700">
                      {tok.actualWaitMin ? `${tok.actualWaitMin}m wait` : 'Completed'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              My Submitted Reviews ({myFeedback.length})
            </h3>
            {myFeedback.length === 0 ? (
              <p className="text-xs text-slate-500">You have not submitted any reviews yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myFeedback.map((fb) => (
                  <div key={fb.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {fb.locationName} ({fb.tokenNumber})
                      </span>
                      <span className="font-mono-num font-bold text-amber-600">
                        {fb.rating}/5 Stars
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{fb.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset Demonstration Data?"
        description="This restores initial queue counts (Canteen 18, Xerox 7, Office 12, Library 5, Fees 10), counters, sample reports, and analytics."
        confirmLabel="Reset Demo Data"
        tone="danger"
        onConfirm={() => {
          setResetOpen(false);
          void resetDemoData();
        }}
        onCancel={() => setResetOpen(false)}
      />
    </StudentShell>
  );
};
