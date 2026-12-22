import React from 'react';
import { X, FileText, Phone, Mail } from 'lucide-react';
import {
  OFFICIAL_EMAIL,
  OFFICIAL_PHONE_DISPLAY,
  OFFICIAL_TEL_URL
} from '../utils/security';

interface PrivacyPolicyDialogProps {
  onDismiss: () => void;
}

export const PrivacyPolicyDialog: React.FC<PrivacyPolicyDialogProps> = ({ onDismiss }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-gray-200 p-5 space-y-4">
        <div className="flex items-start justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#132238]" />
            <h3 className="text-base font-bold text-gray-900">Privacy Policy & Rental Terms</h3>
          </div>
          <button onClick={onDismiss} className="p-1 rounded-full text-gray-400 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-gray-700 leading-relaxed">
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
            <h4 className="font-bold text-gray-900 mb-1">1. Legal & Regulatory Compliance</h4>
            <p>
              PAK E DRIVE operates in full compliance with the laws of the Islamic Republic of Pakistan, Punjab Motor Vehicles Ordinance, and Sindh Rent A Car regulations. All bookings require a verified Smart CNIC.
            </p>
          </div>

          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
            <h4 className="font-bold text-gray-900 mb-1">2. Chauffeur Standards & Protocol</h4>
            <p>
              Vehicles are strictly provided with company-verified commercial chauffeurs holding valid commercial driving licenses. Chauffeur duty is 10 hours for city tours. Outstation intercity travel includes standard night stay allowance.
            </p>
          </div>

          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
            <h4 className="font-bold text-gray-900 mb-1">3. Escrow Security Deposit & Refunds</h4>
            <p>
              Security deposits collected via JazzCash, EasyPaisa, or PayFast are locked in escrow and processed for automatic 100% refund immediately upon completion of vehicle inspection.
            </p>
          </div>

          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
            <h4 className="font-bold text-gray-900 mb-1">4. Data Protection & Identity Verification</h4>
            <p>
              Uploaded CNIC photos, driving licenses, and selfie verification records are encrypted and solely used by PAK E DRIVE administrators to verify driver and passenger safety.
            </p>
          </div>

          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
            <h4 className="font-bold text-gray-900 mb-1">5. Google Maps & Live Location Services</h4>
            <p>
              Route visualization and navigation integrate Google Maps Platform features and are subject to the{' '}
              <a
                href="https://maps.google.com/help/terms_maps/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-[#5038ED]"
              >
                Google Maps/Google Earth Additional Terms of Service
              </a>{' '}
              and{' '}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-[#5038ED]"
              >
                Google Privacy Policy
              </a>
              . Live GPS ride tracking requires explicit user permission and can be revoked anytime via device settings.
            </p>
          </div>

          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1">
            <h4 className="font-bold text-emerald-950">6. Official Contact &amp; Booking Dispatch</h4>
            <p className="text-emerald-900">
              For bookings, support, or privacy inquiries, reach our official 24/7 desk directly:
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 font-bold">
              <a
                href={OFFICIAL_TEL_URL}
                className="inline-flex items-center gap-1 text-emerald-800 hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{OFFICIAL_PHONE_DISPLAY}</span>
              </a>
              <a
                href={`mailto:${OFFICIAL_EMAIL}`}
                className="inline-flex items-center gap-1 text-[#5038ED] hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{OFFICIAL_EMAIL}</span>
              </a>
            </div>
          </div>
        </div>

        <button
          onClick={onDismiss}
          className="w-full py-2.5 rounded-xl bg-[#111827] text-white text-xs font-bold"
        >
          I Understand & Agree
        </button>
      </div>
    </div>
  );
};
