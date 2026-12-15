import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatGoogleAuthError } from '../firebase';
import { DriverVerificationSubmission } from '../types';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Sparkles,
  Search,
  ZoomIn,
  Loader2,
  Lock,
  FileText
} from 'lucide-react';

interface AdminPanelDialogProps {
  onDismiss: () => void;
}

type StatusFilter = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

function isPendingStatus(status: DriverVerificationSubmission['status']): boolean {
  return status === 'Pending Admin Approval' || status === 'Pending Admin Verification';
}

function isRenderableImageUrl(url: string): boolean {
  return (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('data:image/')
  );
}

function formatReadableError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || fallback);
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string; path?: string; operationType?: string };
      if (parsed?.error) {
        return parsed.path
          ? `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path})`
          : parsed.error;
      }
    } catch {}
  }
  return raw || fallback;
}

export const AdminPanelDialog: React.FC<AdminPanelDialogProps> = ({ onDismiss }) => {
  const {
    isAdmin,
    firebaseUser,
    driverVerifications,
    approveDriverVerification,
    rejectDriverVerification,
    signInWithGoogle
  } = useApp();

  const [filter, setFilter] = useState<StatusFilter>('PENDING');
  const [searchTerm, setSearchTerm] = useState('');
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<{ label: string; url: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const counts = useMemo(() => {
    const pending = driverVerifications.filter((v) => isPendingStatus(v.status)).length;
    const approved = driverVerifications.filter((v) => v.status === 'Approved').length;
    const rejected = driverVerifications.filter((v) => v.status === 'Rejected').length;
    return { pending, approved, rejected, all: driverVerifications.length };
  }, [driverVerifications]);

  const filteredList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return driverVerifications.filter((item) => {
      const matchesStatus =
        filter === 'ALL' ||
        (filter === 'PENDING' && isPendingStatus(item.status)) ||
        (filter === 'APPROVED' && item.status === 'Approved') ||
        (filter === 'REJECTED' && item.status === 'Rejected');
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.cnicNumber.toLowerCase().includes(q) ||
        item.licenseNumber.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [driverVerifications, filter, searchTerm]);

  const handleApprove = async (item: DriverVerificationSubmission) => {
    setActionError(null);
    setActionSuccess(null);
    setProcessingId(item.id);
    try {
      await approveDriverVerification(item);
      setActionSuccess(`Approved driver verification for ${item.fullName}.`);
    } catch (err) {
      setActionError(formatReadableError(err, 'Failed to approve driver.'));
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (item: DriverVerificationSubmission) => {
    setActionError(null);
    setActionSuccess(null);
    setProcessingId(item.id);
    try {
      const note = rejectionNotes[item.id] || '';
      await rejectDriverVerification(item, note);
      setActionSuccess(`Rejected driver verification for ${item.fullName}.`);
    } catch (err) {
      setActionError(formatReadableError(err, 'Failed to reject driver.'));
    } finally {
      setProcessingId(null);
    }
  };

  const handleAdminSignIn = async () => {
    setAuthError(null);
    setActionError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs">
      <div className="bg-[#F8F9FA] rounded-3xl max-w-3xl w-full max-h-[93vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden">
        {/* cPanel Header */}
        <div className="bg-[#132238] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                PAK E DRIVE Admin cPanel
              </h2>
              <p className="text-[11px] text-gray-300">
                Driver Verifications Queue • AI Pre-Check & Final Manual Approval
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-full text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {!isAdmin ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-3 max-w-md mx-auto my-6">
              <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-gray-900">
                Admin Access Required
              </h3>
              <p className="text-xs text-gray-600">
                {firebaseUser
                  ? `Signed in as ${firebaseUser.email || firebaseUser.uid}. Sign in with the authorized PAK E DRIVE administrator account to inspect documents and approve or reject drivers.`
                  : 'Sign in with the authorized PAK E DRIVE administrator Google account to manage the Driver Verifications queue.'}
              </p>
              <button
                type="button"
                onClick={handleAdminSignIn}
                disabled={authLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#132238] hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{authLoading ? 'Connecting...' : 'Sign in with Admin Google Account'}</span>
              </button>
              {authError && (
                <p className="text-[11px] text-rose-600 font-semibold break-words">{authError}</p>
              )}
            </div>
          ) : (
            <>
              {/* Filter Tabs & Search */}
              <div className="bg-white rounded-2xl border border-gray-200 p-3 space-y-3 shadow-xs">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilter('PENDING')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      filter === 'PENDING'
                        ? 'bg-amber-600 text-white'
                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Pending Admin Approval ({counts.pending})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('APPROVED')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      filter === 'APPROVED'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approved ({counts.approved})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('REJECTED')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      filter === 'REJECTED'
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Rejected ({counts.rejected})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('ALL')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      filter === 'ALL'
                        ? 'bg-[#132238] text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    All ({counts.all})
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search driver by name, CNIC, license number, or ID..."
                    className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#132238]"
                  />
                </div>
              </div>

              {actionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2 min-w-0">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="break-words min-w-0 flex-1">{actionError}</span>
                </div>
              )}

              {actionSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="break-words min-w-0 flex-1">{actionSuccess}</span>
                </div>
              )}

              {/* Driver Verifications List */}
              {filteredList.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-2">
                  <FileText className="w-8 h-8 text-gray-300 mx-auto" />
                  <p className="text-sm font-bold text-gray-700">
                    No driver verifications in this queue
                  </p>
                  <p className="text-xs text-gray-500">
                    New driver submissions with CNIC, Driving License, Selfie, and AI Pre-Check findings will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredList.map((item) => {
                    const isBusy = processingId === item.id;
                    const pending = isPendingStatus(item.status);
                    const docs: { label: string; url: string }[] = [
                      { label: 'CNIC Front', url: item.cnicFrontUrl },
                      { label: 'CNIC Back', url: item.cnicBackUrl },
                      { label: 'License Front', url: item.licenseFrontUrl },
                      { label: 'License Back', url: item.licenseBackUrl },
                      { label: 'Driver Selfie', url: item.selfieUrl }
                    ];

                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-3"
                      >
                        {/* Top Header Row */}
                        <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-gray-100">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm font-extrabold text-gray-900">
                                {item.fullName}
                              </h3>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  item.status === 'Approved'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : item.status === 'Rejected'
                                    ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {pending ? 'Pending Admin Approval' : item.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 mt-0.5 font-mono">
                              ID: {item.id} • Submitted{' '}
                              {new Date(item.submittedAtMs).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {/* Entered Driver Credentials Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="bg-gray-50 rounded-xl p-2 border border-gray-100">
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">
                              CNIC Number
                            </span>
                            <span className="font-mono font-bold text-gray-900">
                              {item.cnicNumber}
                            </span>
                          </div>
                          <div className="bg-gray-50 rounded-xl p-2 border border-gray-100">
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">
                              CNIC Expiry
                            </span>
                            <span className="font-mono font-bold text-gray-900">
                              {item.cnicExpiryDate || 'N/A'}
                            </span>
                          </div>
                          <div className="bg-gray-50 rounded-xl p-2 border border-gray-100">
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">
                              License No.
                            </span>
                            <span className="font-mono font-bold text-gray-900">
                              {item.licenseNumber}
                            </span>
                          </div>
                          <div className="bg-gray-50 rounded-xl p-2 border border-gray-100">
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">
                              License Expiry
                            </span>
                            <span className="font-mono font-bold text-gray-900">
                              {item.licenseExpiryDate || 'N/A'}
                            </span>
                          </div>
                        </div>

                        {/* Uploaded Photos Strip */}
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold text-gray-700">
                            Uploaded Documents & Live Selfie (tap to zoom)
                          </p>
                          <div className="grid grid-cols-5 gap-2">
                            {docs.map((docItem) => {
                              const renderable = isRenderableImageUrl(docItem.url);
                              return (
                                <button
                                  key={docItem.label}
                                  type="button"
                                  disabled={!renderable}
                                  onClick={() =>
                                    renderable && setZoomedImage(docItem)
                                  }
                                  className="group relative rounded-xl overflow-hidden border border-gray-200 bg-gray-100 text-left cursor-pointer disabled:cursor-default"
                                >
                                  {renderable ? (
                                    <div className="relative h-20">
                                      <img
                                        src={docItem.url}
                                        alt={docItem.label}
                                        className="w-full h-full object-cover"
                                      />
                                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                        <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100" />
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="h-20 flex items-center justify-center p-1 text-[9px] text-gray-400 text-center">
                                      Preview unavailable
                                    </div>
                                  )}
                                  <div className="px-1 py-1 bg-white text-[9px] font-bold text-gray-700 truncate text-center border-t border-gray-100">
                                    {docItem.label}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Gemini AI Pre-Check Findings Box */}
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2 text-[11px]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-indigo-950 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#5038ED]" />
                              <span>Gemini AI Pre-Check Findings (Helper Only)</span>
                            </span>
                            <div className="flex flex-wrap gap-1">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  item.aiIsClear && item.aiIsValid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {item.aiIsClear && item.aiIsValid ? 'Legible & Valid' : 'Quality Warning'}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  item.aiIsNotExpired
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {item.aiIsNotExpired ? 'Not Expired' : 'Expired Document Flag'}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  item.aiDetailsMatch
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {item.aiDetailsMatch ? 'Details Match' : 'Mismatch Flag'}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  item.aiFaceMatchConfirmed
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {item.aiFaceMatchConfirmed ? 'Face Signal OK' : 'Check Selfie Face'}
                              </span>
                            </div>
                          </div>

                          <p className="text-gray-700">{item.aiSummary}</p>
                          {item.aiFaceMatchNote && (
                            <p className="text-indigo-900 font-medium">{item.aiFaceMatchNote}</p>
                          )}

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] bg-white/80 rounded-lg p-2 border border-indigo-100">
                            <div>
                              <span className="text-gray-400 block">AI CNIC:</span>
                              <span className="font-mono font-bold text-gray-800">
                                {item.aiExtractedCnic || '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400 block">AI CNIC Exp:</span>
                              <span className="font-mono font-bold text-gray-800">
                                {item.aiExtractedCnicExpiry || '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400 block">AI License:</span>
                              <span className="font-mono font-bold text-gray-800">
                                {item.aiExtractedLicenseNumber || '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400 block">AI License Exp:</span>
                              <span className="font-mono font-bold text-gray-800">
                                {item.aiExtractedLicenseExpiry || '—'}
                              </span>
                            </div>
                          </div>

                          {item.aiFlags.length > 0 && (
                            <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-amber-900 space-y-0.5">
                              <p className="font-bold flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                <span>AI Warnings / Flags:</span>
                              </p>
                              {item.aiFlags.map((flag, idx) => (
                                <p key={idx}>• {flag}</p>
                              ))}
                            </div>
                          )}
                        </div>

                        {item.status === 'Rejected' && item.rejectionReason && (
                          <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800">
                            <span className="font-bold">Rejection Reason: </span>
                            <span>{item.rejectionReason}</span>
                          </div>
                        )}

                        {/* Admin Approve / Reject Actions */}
                        <div className="pt-2 border-t border-gray-100 space-y-2">
                          <input
                            type="text"
                            value={rejectionNotes[item.id] || ''}
                            onChange={(e) =>
                              setRejectionNotes((prev) => ({
                                ...prev,
                                [item.id]: e.target.value
                              }))
                            }
                            placeholder="Optional rejection reason note (shown to driver if rejected)..."
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#132238]"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleApprove(item)}
                              disabled={isBusy}
                              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              {isBusy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4" />
                              )}
                              <span>Approve Driver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(item)}
                              disabled={isBusy}
                              className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              {isBusy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <XCircle className="w-4 h-4" />
                              )}
                              <span>Reject Driver</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Image Zoom Lightbox Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 bg-[#132238] text-white flex items-center justify-between">
              <span className="text-xs font-bold">{zoomedImage.label}</span>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={zoomedImage.url}
                alt={zoomedImage.label}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
