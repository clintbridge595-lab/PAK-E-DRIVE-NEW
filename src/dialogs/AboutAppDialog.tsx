import React from 'react';
import { X, Phone, Mail, MessageCircle } from 'lucide-react';
import {
  OFFICIAL_EMAIL,
  OFFICIAL_PHONE_DISPLAY,
  OFFICIAL_TEL_URL,
  buildWhatsAppUrl
} from '../utils/security';

interface AboutAppDialogProps {
  onDismiss: () => void;
}

export const AboutAppDialog: React.FC<AboutAppDialogProps> = ({ onDismiss }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-200 text-center">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close about dialog"
            className="p-1 rounded-full text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-20 h-20 mx-auto bg-black rounded-2xl border border-gray-300 overflow-hidden shadow-md flex items-center justify-center">
          <img
            src="/pwa-512x512.png"
            alt="PAK E DRIVE Logo"
            className="w-full h-full object-cover"
          />
        </div>

        <div>
          <h2 className="text-xl font-black text-gray-900">PAK E DRIVE</h2>
          <p className="text-xs text-gray-500 font-semibold mt-0.5">Rent A Car Pakistan</p>
          <span className="inline-block mt-1 text-[10px] font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
            Version 2.4.0 (Enterprise Fleet)
          </span>
        </div>

        <p className="text-xs text-gray-600 leading-relaxed max-w-xs mx-auto">
          Pakistan's premier chauffeur-driven car rental platform. Providing reliable intercity travel, wapsi cars, airport protocol, and certified B6+ armored escorts across Karachi, Lahore, Islamabad, and 48+ cities.
        </p>

        <div className="p-3 bg-gray-50 rounded-2xl border border-gray-200 text-xs text-gray-700 space-y-2">
          <p className="font-bold text-gray-900">24/7 National Operations Helpline</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={buildWhatsAppUrl('Assalam-o-Alaikum PAK E DRIVE! I want to book a car.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href={OFFICIAL_TEL_URL}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-900 font-mono font-bold text-[11px]"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-700" />
              <span>{OFFICIAL_PHONE_DISPLAY}</span>
            </a>
          </div>
          <a
            href={`mailto:${OFFICIAL_EMAIL}`}
            className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#5038ED] hover:underline"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{OFFICIAL_EMAIL}</span>
          </a>
          <p className="text-[10px] text-gray-400">Karachi • Lahore • Islamabad • Peshawar • Quetta</p>
          <p className="text-[10px] text-gray-500 pt-1.5 border-t border-gray-200 font-medium">
            React 19 • TypeScript • Tailwind CSS • Node.js • REST &amp; GraphQL API
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="w-full py-2.5 rounded-xl bg-[#111827] text-white text-xs font-bold cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};
