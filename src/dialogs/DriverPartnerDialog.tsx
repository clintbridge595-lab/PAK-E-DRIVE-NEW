import React from 'react';
import { DriverOwnerRegistrationForm } from '../components/DriverOwnerRegistrationForm';
import { Car as CarIcon, X } from 'lucide-react';

interface DriverPartnerDialogProps {
  onDismiss: () => void;
}

export const DriverPartnerDialog: React.FC<DriverPartnerDialogProps> = ({ onDismiss }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-[#132238] text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
              <CarIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">
                Driver &amp; Car Owner Portal
              </h3>
              <p className="text-[11px] text-gray-300">
                CNIC, Driving License, Selfie &amp; Vehicle Photo Registration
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

        {/* Shared 3-Step Registration Form */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <DriverOwnerRegistrationForm
            onSuccess={onDismiss}
            onDoneLabel="Go to Fleet"
          />
        </div>
      </div>
    </div>
  );
};
