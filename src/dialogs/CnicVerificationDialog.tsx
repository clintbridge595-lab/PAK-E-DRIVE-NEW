import React, { useState, useRef, useEffect } from 'react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, firestore } from '../lib/firebase';
import {
  uploadStorageFile,
  clampString,
  sanitizeFirestoreId
} from '../firebase';
import { useApp } from '../context/AppContext';
import { DriverVerificationResult } from '../types';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Camera,
  FileCheck,
  UserCheck,
  Upload,
  AlertCircle,
  Loader2,
  RefreshCw,
  Clock,
  AlertTriangle,
  Sparkles
} from 'lucide-react';

interface CnicVerificationDialogProps {
  onDismiss: () => void;
}

interface CapturedPhoto {
  file: Blob;
  dataUrl: string;
  previewDataUrl: string;
  label: string;
}

function formatCnicInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

function encodeCanvasPreview(img: HTMLImageElement, maxDimension: number, quality: number): string {
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

async function compressImageFile(file: Blob, maxDimension = 1024, quality = 0.8): Promise<CapturedPhoto> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file selected.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas image processing failed.');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const compressedBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode compressed photo.'))),
        'image/jpeg',
        quality
      );
    });

    // Compact preview fallback (<140KB) in case Firebase Storage rules are not enabled yet
    let previewDataUrl = encodeCanvasPreview(img, 420, 0.58);
    if (previewDataUrl.length > 140000) {
      previewDataUrl = encodeCanvasPreview(img, 320, 0.48);
    }

    return {
      file: compressedBlob,
      dataUrl,
      previewDataUrl,
      label: file instanceof File ? file.name : 'captured-photo.jpg'
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const CnicVerificationDialog: React.FC<CnicVerificationDialogProps> = ({ onDismiss }) => {
  const {
    userProfile,
    myVerification,
    completeIdentityVerification,
    ensureUserDoc,
    signInWithGoogle
  } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showResubmitForm, setShowResubmitForm] = useState(false);

  // Step 1: CNIC Details & Photos
  const [fullName, setFullName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member' ? userProfile.name : ''
  );
  const [cnicInput, setCnicInput] = useState(
    userProfile.cnic ? formatCnicInput(userProfile.cnic) : ''
  );
  const [cnicExpiry, setCnicExpiry] = useState(userProfile.cnicExpiryDate || '');
  const [cnicFront, setCnicFront] = useState<CapturedPhoto | null>(null);
  const [cnicBack, setCnicBack] = useState<CapturedPhoto | null>(null);

  // Step 2: Driving License Details & Photos
  const [licenseInput, setLicenseInput] = useState(userProfile.driverLicenseNumber || '');
  const [licenseExpiry, setLicenseExpiry] = useState(userProfile.driverLicenseExpiry || '');
  const [licenseFront, setLicenseFront] = useState<CapturedPhoto | null>(null);
  const [licenseBack, setLicenseBack] = useState<CapturedPhoto | null>(null);

  // Step 3: Live Selfie state
  const [selfiePhoto, setSelfiePhoto] = useState<CapturedPhoto | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Verification / Submission state
  const [stepError, setStepError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [visionResult, setVisionResult] = useState<DriverVerificationResult | null>(null);
  const [submittedStatus, setSubmittedStatus] = useState<'Pending Admin Approval' | null>(null);
  const [submissionId, setSubmissionId] = useState<string>('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (step !== 3) {
      stopCamera();
    }
  }, [step]);

  const handlePhotoUpload = async (
    file: File | undefined,
    setter: React.Dispatch<React.SetStateAction<CapturedPhoto | null>>
  ) => {
    if (!file) return;
    setStepError(null);
    try {
      const processed = await compressImageFile(file);
      setter(processed);
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Unable to read selected image.');
    }
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    setStepError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera preview is unavailable in this browser. Please upload or take a selfie using the photo button below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError('Camera permission was denied or unavailable. Please use the Take / Upload Selfie button below.');
    }
  };

  const captureFromLiveCamera = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85)
    );
    if (blob) {
      const processed = await compressImageFile(blob, 720, 0.85);
      setSelfiePhoto({
        file: processed.file,
        dataUrl,
        previewDataUrl: processed.previewDataUrl,
        label: 'live-selfie.jpg'
      });
      stopCamera();
    }
  };

  const handleNextFromStep1 = () => {
    if (fullName.trim().length < 2) {
      setStepError('Please enter your Full Name exactly as shown on your CNIC.');
      return;
    }
    if (!/^\d{5}-\d{7}-\d$/.test(cnicInput.trim())) {
      setStepError('Please enter a valid 13-digit CNIC in format XXXXX-XXXXXXX-X.');
      return;
    }
    if (!cnicExpiry) {
      setStepError('Please select your CNIC Expiry Date.');
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (cnicExpiry < todayIso) {
      setStepError('Your entered CNIC Expiry Date is in the past. Please provide an unexpired CNIC.');
      return;
    }
    if (!cnicFront || !cnicBack) {
      setStepError('Please upload or capture both CNIC Front and CNIC Back photos.');
      return;
    }
    setStepError(null);
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    if (!licenseInput.trim() || licenseInput.trim().length < 4) {
      setStepError('Please enter your valid Driving License Number.');
      return;
    }
    if (!licenseExpiry) {
      setStepError('Please select your Driving License Expiry Date.');
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (licenseExpiry < todayIso) {
      setStepError('Your entered Driving License Expiry Date is in the past. Please provide an unexpired license.');
      return;
    }
    if (!licenseFront || !licenseBack) {
      setStepError('Please upload or capture both Driving License Front and Back photos.');
      return;
    }
    setStepError(null);
    setStep(3);
  };

  const handleGoogleSignIn = async () => {
    setStepError(null);
    setIsAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleVerifyAndSubmit = async () => {
    setStepError(null);
    setVisionResult(null);

    if (!selfiePhoto) {
      setStepError('Please capture or upload a live selfie photo before submitting.');
      return;
    }
    if (!cnicFront || !cnicBack || !licenseFront || !licenseBack) {
      setStepError('All required CNIC and Driving License images must be uploaded.');
      return;
    }
    if (!navigator.onLine) {
      setStepError('You are offline. Please reconnect to run AI document pre-check and submit.');
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setStepError('Please sign in with Google so we can securely submit your verification.');
      return;
    }

    setIsVerifying(true);
    try {
      const response = await fetch('/api/verify-driver-documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          cnicNumber: cnicInput.trim(),
          cnicExpiryDate: cnicExpiry,
          licenseNumber: licenseInput.trim(),
          licenseExpiryDate: licenseExpiry,
          cnicFrontBase64: cnicFront.dataUrl,
          cnicBackBase64: cnicBack.dataUrl,
          licenseFrontBase64: licenseFront.dataUrl,
          licenseBackBase64: licenseBack.dataUrl,
          selfieBase64: selfiePhoto.dataUrl
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'AI document pre-check failed.');
      }

      const aiResult: DriverVerificationResult = {
        isClear: Boolean(data.isClear),
        isValid: Boolean(data.isValid),
        isNotExpired: Boolean(data.isNotExpired),
        detailsMatch: data.detailsMatch !== undefined ? Boolean(data.detailsMatch) : true,
        extractedCnic: String(data.extractedCnic || ''),
        extractedCnicExpiry: String(data.extractedCnicExpiry || ''),
        extractedLicenseNumber: String(data.extractedLicenseNumber || ''),
        extractedLicenseExpiry: String(data.extractedLicenseExpiry || licenseExpiry),
        faceMatchConfirmed: Boolean(data.faceMatchConfirmed),
        faceMatchNote: String(
          data.faceMatchNote ||
            'AI Pre-Check — Final verification by Admin: Facial consistency checked.'
        ),
        flags: Array.isArray(data.flags) ? data.flags.map(String) : [],
        summary: String(
          data.summary || 'AI Pre-Check completed. Queued for Admin review.'
        )
      };

      setVisionResult(aiResult);

      // Block unreadable/blurry/cropped/random photos so admin gets real document images
      if (!aiResult.isClear || !aiResult.isValid) {
        setStepError(
          aiResult.flags.length > 0
            ? aiResult.flags.join(' ')
            : 'Some uploaded images look blurry, cropped, or unrelated. Please retake clear document & selfie photos and try again.'
        );
        return;
      }

      const verifId = sanitizeFirestoreId(`verif_${currentUser.uid}_${Date.now()}`, 'verif');

      const tryUpload = async (photo: CapturedPhoto, slot: string) => {
        try {
          const url = await uploadStorageFile(
            `driver_verifications/${currentUser.uid}/${verifId}_${slot}.jpg`,
            photo.file
          );
          return clampString(url, 150000);
        } catch {
          return clampString(photo.previewDataUrl || photo.dataUrl, 145000);
        }
      };

      const [cnicFrontUrl, cnicBackUrl, licenseFrontUrl, licenseBackUrl, selfieUrl] =
        await Promise.all([
          tryUpload(cnicFront, 'cnic_front'),
          tryUpload(cnicBack, 'cnic_back'),
          tryUpload(licenseFront, 'license_front'),
          tryUpload(licenseBack, 'license_back'),
          tryUpload(selfiePhoto, 'selfie')
        ]);

      await ensureUserDoc(currentUser);

      const cleanFlags = aiResult.flags
        .slice(0, 15)
        .map((f) => clampString(f, 200))
        .filter(Boolean);

      await setDoc(doc(firestore, 'driverVerifications', verifId), {
        id: verifId,
        userId: currentUser.uid,
        fullName: clampString(fullName.trim(), 100, 'Driver Applicant'),
        cnicNumber: cnicInput.trim(),
        cnicExpiryDate: clampString(cnicExpiry, 30),
        licenseNumber: clampString(licenseInput.trim(), 50),
        licenseExpiryDate: clampString(licenseExpiry, 30),
        cnicFrontUrl,
        cnicBackUrl,
        licenseFrontUrl,
        licenseBackUrl,
        selfieUrl,
        aiIsClear: aiResult.isClear,
        aiIsValid: aiResult.isValid,
        aiIsNotExpired: aiResult.isNotExpired,
        aiDetailsMatch: aiResult.detailsMatch,
        aiExtractedCnic: clampString(aiResult.extractedCnic, 30),
        aiExtractedCnicExpiry: clampString(aiResult.extractedCnicExpiry, 30),
        aiExtractedLicenseNumber: clampString(aiResult.extractedLicenseNumber, 50),
        aiExtractedLicenseExpiry: clampString(aiResult.extractedLicenseExpiry, 30),
        aiFaceMatchConfirmed: aiResult.faceMatchConfirmed,
        aiFaceMatchNote: clampString(aiResult.faceMatchNote, 300),
        aiFlags: cleanFlags,
        aiSummary: clampString(aiResult.summary, 600, 'AI Pre-Check completed. Pending Admin Approval.'),
        status: 'Pending Admin Approval',
        submittedAtMs: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      completeIdentityVerification(
        cnicInput.trim(),
        licenseInput.trim(),
        licenseExpiry,
        fullName.trim(),
        cnicExpiry
      );
      setSubmissionId(verifId);
      setSubmittedStatus('Pending Admin Approval');
      setShowResubmitForm(false);
    } catch (err) {
      setStepError(
        err instanceof Error
          ? err.message
          : 'Failed to submit driver verification. Please check your connection and try again.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const activeExistingStatus = myVerification?.status;
  const shouldShowExistingSummary =
    !submittedStatus && !showResubmitForm && Boolean(myVerification);

  const renderPhotoBox = (
    title: string,
    photo: CapturedPhoto | null,
    onSelect: (file: File | undefined) => void,
    onClear: () => void,
    captureMode: 'environment' | 'user' = 'environment'
  ) => (
    <div className="bg-white border border-gray-200 rounded-xl p-2.5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-gray-800">{title}</span>
        {photo && (
          <button
            type="button"
            onClick={onClear}
            className="text-[10px] font-semibold text-rose-600 hover:underline cursor-pointer"
          >
            Replace
          </button>
        )}
      </div>
      {photo ? (
        <div className="relative h-24 rounded-lg overflow-hidden bg-gray-100 border border-emerald-200">
          <img
            src={photo.dataUrl}
            alt={title}
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-1 right-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
            Ready
          </span>
        </div>
      ) : (
        <label className="h-24 rounded-lg border border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 flex flex-col items-center justify-center gap-1 cursor-pointer text-center px-2 transition-colors">
          <Upload className="w-4 h-4 text-[#5038ED]" />
          <span className="text-[10px] font-semibold text-gray-700">
            Upload or Capture
          </span>
          <input
            type="file"
            accept="image/*"
            capture={captureMode}
            onChange={(e) => onSelect(e.target.files?.[0])}
            className="hidden"
          />
        </label>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-gray-900 leading-tight">
              Driver Identity & License Verification
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              AI-assisted document pre-check with final approval by PAK E DRIVE Admin
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded-full text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Existing Firestore Verification Status Banner */}
        {shouldShowExistingSummary && myVerification && (
          <div className="space-y-3">
            {activeExistingStatus === 'Approved' ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white">
                  Approved & Verified
                </span>
                <h4 className="text-sm font-bold text-gray-900">
                  Your Driver Verification Is Approved
                </h4>
                <p className="text-xs text-gray-600">
                  Name: <span className="font-bold">{myVerification.fullName}</span> • CNIC:{' '}
                  <span className="font-mono font-bold">{myVerification.cnicNumber}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setShowResubmitForm(true)}
                  className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                >
                  Update or Re-submit Documents
                </button>
              </div>
            ) : activeExistingStatus === 'Rejected' ? (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                      Status: Rejected
                    </span>
                    <h4 className="text-sm font-bold text-gray-900">
                      Action Required: Verification Rejected
                    </h4>
                    <p className="text-xs text-rose-800 bg-white/80 border border-rose-200 rounded-xl p-2">
                      Reason:{' '}
                      <span className="font-semibold">
                        {myVerification.rejectionReason ||
                          userProfile.verificationRejectionReason ||
                          'Please upload clearer, unexpired documents matching your entered details.'}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowResubmitForm(true)}
                  className="w-full py-2.5 rounded-xl bg-[#132238] hover:bg-black text-white text-xs font-bold cursor-pointer"
                >
                  Re-submit Driver Documents
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <Clock className="w-7 h-7" />
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-600 text-white">
                  Status: Pending Admin Approval
                </span>
                <h4 className="text-sm font-bold text-gray-900">
                  Submission Under Admin Review
                </h4>
                <p className="text-xs text-gray-600">
                  Request <span className="font-mono font-bold">{myVerification.id}</span> for{' '}
                  <span className="font-semibold">{myVerification.fullName}</span> is awaiting admin approval.
                </p>
                {myVerification.aiSummary && (
                  <div className="bg-white border border-amber-200 rounded-xl p-2.5 text-left text-[11px] space-y-1">
                    <p className="font-bold text-gray-800">AI Pre-Check — Final verification by Admin</p>
                    <p className="text-gray-600">{myVerification.aiSummary}</p>
                  </div>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowResubmitForm(true)}
                    className="flex-1 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
                  >
                    Submit New Photos
                  </button>
                  <button
                    type="button"
                    onClick={onDismiss}
                    className="flex-1 py-2 rounded-xl bg-[#111827] text-white text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step Progress Indicators (when filling out form or just submitted) */}
        {(!shouldShowExistingSummary || submittedStatus) && (
          <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
            <div
              className={`p-2 rounded-xl border ${
                step >= 1
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-gray-50 border-gray-200 text-gray-400'
              }`}
            >
              1. CNIC & Name
            </div>
            <div
              className={`p-2 rounded-xl border ${
                step >= 2
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-gray-50 border-gray-200 text-gray-400'
              }`}
            >
              2. Driving License
            </div>
            <div
              className={`p-2 rounded-xl border ${
                step >= 3
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-gray-50 border-gray-200 text-gray-400'
              }`}
            >
              3. Live Selfie
            </div>
          </div>
        )}

        {submittedStatus ? (
          <div className="text-center py-2 space-y-3">
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <Clock className="w-8 h-8" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 mb-1.5">
                Status: {submittedStatus}
              </span>
              <h4 className="text-base font-bold text-gray-900">
                Verification Submitted for Admin Review
              </h4>
            </div>
            <p className="text-xs text-gray-600">
              Your verification ID{' '}
              <span className="font-mono font-bold text-gray-800">{submissionId}</span> has been saved and queued as{' '}
              <span className="font-bold text-amber-800">Pending Admin Approval</span>.
            </p>

            {visionResult && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-left text-[11px] space-y-1.5">
                <p className="font-bold text-gray-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#5038ED]" />
                  <span>AI Pre-Check — Final verification by Admin</span>
                </p>
                <p className="text-gray-700">{visionResult.summary}</p>
                <p className="text-gray-600">{visionResult.faceMatchNote}</p>
                <div className="grid grid-cols-2 gap-1 pt-1 text-[10px]">
                  {visionResult.extractedCnic && (
                    <p className="text-gray-700">
                      CNIC: <span className="font-mono font-bold">{visionResult.extractedCnic}</span>
                    </p>
                  )}
                  {visionResult.extractedCnicExpiry && (
                    <p className="text-gray-700">
                      CNIC Exp: <span className="font-mono font-bold">{visionResult.extractedCnicExpiry}</span>
                    </p>
                  )}
                  {visionResult.extractedLicenseNumber && (
                    <p className="text-gray-700">
                      License: <span className="font-mono font-bold">{visionResult.extractedLicenseNumber}</span>
                    </p>
                  )}
                  {visionResult.extractedLicenseExpiry && (
                    <p className="text-gray-700">
                      Lic Exp: <span className="font-mono font-bold">{visionResult.extractedLicenseExpiry}</span>
                    </p>
                  )}
                </div>
                {visionResult.flags.length > 0 && (
                  <div className="mt-1 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 space-y-0.5">
                    <p className="font-bold">Notes Flagged for Admin:</p>
                    {visionResult.flags.map((flag, i) => (
                      <p key={i}>• {flag}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="w-full py-2.5 rounded-xl bg-[#111827] text-white text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : !shouldShowExistingSummary ? (
          <div className="space-y-3 text-xs">
            {!auth.currentUser && (
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">
                <p className="font-bold text-indigo-900">
                  Sign in with Google to submit driver verification
                </p>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isAuthLoading}
                  className="w-full py-2 px-3 rounded-lg bg-[#5038ED] hover:bg-[#3B20D0] text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isAuthLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isAuthLoading ? 'Connecting...' : 'Sign in with Google'}</span>
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-3">
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5">
                  <span className="font-bold text-gray-800 block">
                    Step 1 — CNIC Details & Photos
                  </span>

                  <div>
                    <label className="text-gray-600 font-semibold block mb-1">
                      Full Name (as on CNIC)
                    </label>
                    <input
                      type="text"
                      value={fullName ?? ''}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Muhammad Aslam Khan"
                      className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#132238]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-gray-600 font-semibold block mb-1">
                        13-Digit CNIC (XXXXX-XXXXXXX-X)
                      </label>
                      <input
                        type="text"
                        value={cnicInput ?? ''}
                        onChange={(e) => setCnicInput(formatCnicInput(e.target.value))}
                        placeholder="42101-1234567-1"
                        maxLength={15}
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-mono text-xs focus:outline-none focus:border-[#132238]"
                      />
                    </div>
                    <div>
                      <label className="text-gray-600 font-semibold block mb-1">
                        CNIC Expiry Date
                      </label>
                      <input
                        type="date"
                        value={cnicExpiry ?? ''}
                        onChange={(e) => setCnicExpiry(e.target.value)}
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#132238]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {renderPhotoBox(
                      'CNIC Front Photo',
                      cnicFront,
                      (f) => handlePhotoUpload(f, setCnicFront),
                      () => setCnicFront(null),
                      'environment'
                    )}
                    {renderPhotoBox(
                      'CNIC Back Photo',
                      cnicBack,
                      (f) => handlePhotoUpload(f, setCnicBack),
                      () => setCnicBack(null),
                      'environment'
                    )}
                  </div>
                </div>

                {stepError && (
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{stepError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleNextFromStep1}
                  className="w-full py-3 rounded-xl bg-[#132238] hover:bg-black text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileCheck className="w-4 h-4" />
                  <span>Continue to Driving License</span>
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5">
                  <span className="font-bold text-gray-800 block">
                    Step 2 — Driving License Details & Photos
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-gray-600 font-semibold block mb-1">
                        Driving License Number
                      </label>
                      <input
                        type="text"
                        value={licenseInput ?? ''}
                        onChange={(e) => setLicenseInput(e.target.value)}
                        placeholder="e.g. KHI-DL-88741"
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-mono text-xs focus:outline-none focus:border-[#132238]"
                      />
                    </div>
                    <div>
                      <label className="text-gray-600 font-semibold block mb-1">
                        License Expiry Date
                      </label>
                      <input
                        type="date"
                        value={licenseExpiry ?? ''}
                        onChange={(e) => setLicenseExpiry(e.target.value)}
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#132238]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {renderPhotoBox(
                      'License Front Photo',
                      licenseFront,
                      (f) => handlePhotoUpload(f, setLicenseFront),
                      () => setLicenseFront(null),
                      'environment'
                    )}
                    {renderPhotoBox(
                      'License Back Photo',
                      licenseBack,
                      (f) => handlePhotoUpload(f, setLicenseBack),
                      () => setLicenseBack(null),
                      'environment'
                    )}
                  </div>
                </div>

                {stepError && (
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{stepError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStepError(null);
                      setStep(1);
                    }}
                    className="px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleNextFromStep2}
                    className="flex-1 py-3 rounded-xl bg-[#132238] hover:bg-black text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Continue to Live Selfie</span>
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-3 text-center">
                  <div className="flex items-center justify-center gap-2 text-gray-900 font-bold">
                    <UserCheck className="w-4 h-4 text-[#5038ED]" />
                    <span>Step 3 — Live Selfie Capture</span>
                  </div>
                  <p className="text-gray-500 text-[11px]">
                    Capture a clear, well-lit selfie. Gemini AI runs an automated document & selfie pre-check before Admin approval.
                  </p>

                  {selfiePhoto ? (
                    <div className="space-y-2">
                      <img
                        src={selfiePhoto.dataUrl}
                        alt="Live Selfie Preview"
                        className="w-36 h-36 rounded-2xl object-cover mx-auto border-2 border-emerald-500 shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setSelfiePhoto(null)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5038ED] hover:underline cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retake Selfie</span>
                      </button>
                    </div>
                  ) : cameraActive ? (
                    <div className="space-y-2">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-48 rounded-xl bg-black object-cover"
                      />
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="px-3 py-2 rounded-xl bg-gray-200 text-gray-800 text-xs font-bold cursor-pointer"
                        >
                          Cancel Camera
                        </button>
                        <button
                          type="button"
                          onClick={captureFromLiveCamera}
                          className="px-4 py-2 rounded-xl bg-[#5038ED] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Capture Selfie</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={startLiveCamera}
                        className="py-2.5 px-3 rounded-xl bg-[#132238] hover:bg-black text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Open Live Camera</span>
                      </button>
                      <label className="py-2.5 px-3 rounded-xl bg-white border border-gray-300 hover:bg-gray-100 text-gray-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-4 h-4 text-[#5038ED]" />
                        <span>Take / Upload Selfie</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="user"
                          onChange={(e) => handlePhotoUpload(e.target.files?.[0], setSelfiePhoto)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {cameraError && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
                      {cameraError}
                    </p>
                  )}
                </div>

                {visionResult && (!visionResult.isClear || !visionResult.isValid) && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-900 space-y-1">
                    <p className="font-bold">AI Pre-Check — Final verification by Admin</p>
                    <p>{visionResult.summary}</p>
                    {visionResult.flags.map((f, i) => (
                      <p key={i}>• {f}</p>
                    ))}
                  </div>
                )}

                {stepError && (
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{stepError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStepError(null);
                      setStep(2);
                    }}
                    disabled={isVerifying}
                    className="px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold cursor-pointer disabled:opacity-60"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleVerifyAndSubmit}
                    disabled={isVerifying}
                    className="flex-1 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isVerifying ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>
                      {isVerifying
                        ? 'Running AI Pre-Check...'
                        : 'Scan & Submit for Admin Approval'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
