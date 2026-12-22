import React, { useState } from 'react';
import { PAKISTAN_PROMO_CODES, PromoCodeDefinition } from '../data/pakistanFaqsAndPromos';
import { useApp } from '../context/AppContext';
import { X, Tag, Copy, Check, CheckCircle2, Calendar, ArrowRight } from 'lucide-react';

interface PromoVouchersDialogProps {
  onDismiss: () => void;
}

const ACCENT_CLASSES: Record<
  PromoCodeDefinition['accent'],
  { header: string; badge: string; border: string; btn: string }
> = {
  emerald: {
    header: 'from-emerald-700 to-teal-600',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    border: 'border-emerald-200',
    btn: 'bg-emerald-600 hover:bg-emerald-700'
  },
  teal: {
    header: 'from-teal-700 to-cyan-700',
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    border: 'border-teal-200',
    btn: 'bg-teal-600 hover:bg-teal-700'
  },
  amber: {
    header: 'from-amber-600 to-orange-600',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    border: 'border-amber-200',
    btn: 'bg-amber-600 hover:bg-amber-700'
  },
  rose: {
    header: 'from-rose-700 to-pink-600',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    border: 'border-rose-200',
    btn: 'bg-rose-600 hover:bg-rose-700'
  },
  sky: {
    header: 'from-sky-700 to-blue-700',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    border: 'border-sky-200',
    btn: 'bg-sky-600 hover:bg-sky-700'
  },
  indigo: {
    header: 'from-[#5038ED] to-[#391EC9]',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    border: 'border-indigo-200',
    btn: 'bg-[#5038ED] hover:bg-[#3d25d1]'
  }
};

export const PromoVouchersDialog: React.FC<PromoVouchersDialogProps> = ({
  onDismiss
}) => {
  const { activePromoCode, setActivePromoCode, setActiveTab } = useApp();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      setCopiedCode(null);
    }
  };

  const handleUseVoucher = (code: string) => {
    setActivePromoCode(code);
  };

  const handleBrowseWithVoucher = (code: string) => {
    setActivePromoCode(code);
    onDismiss();
    setActiveTab(2);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="bg-gray-50 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl border border-gray-200 flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#132238] via-[#273d66] to-[#5038ED] text-white p-5 shrink-0 relative">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close vouchers dialog"
            className="absolute right-3.5 top-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 text-amber-300 text-[10px] font-extrabold uppercase tracking-widest">
            <Tag className="w-3.5 h-3.5" />
            <span>Pakistani Festival Vouchers</span>
          </div>
          <h3 className="text-lg font-black mt-1 leading-tight">
            Promo Codes &amp; Discount Vouchers
          </h3>
          <p className="text-xs text-slate-200 mt-0.5">
            Tap any voucher to auto-apply it on your next car booking checkout.
          </p>
        </div>

        {/* Voucher List */}
        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          {activePromoCode && (
            <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-bold truncate">
                  Active for next booking: <span className="font-mono">{activePromoCode}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePromoCode(null)}
                className="text-[11px] font-bold text-emerald-800 hover:underline shrink-0 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          {PAKISTAN_PROMO_CODES.map((voucher) => {
            const style = ACCENT_CLASSES[voucher.accent];
            const isSelected = activePromoCode === voucher.code;
            const isCopied = copiedCode === voucher.code;

            return (
              <div
                key={voucher.code}
                className={`bg-white rounded-2xl border overflow-hidden shadow-xs transition-all ${
                  isSelected ? 'border-[#5038ED] ring-2 ring-[#5038ED]/20' : style.border
                }`}
              >
                <div className={`bg-gradient-to-r ${style.header} px-4 py-2.5 text-white flex items-center justify-between gap-2`}>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-white/85 block">
                      {voucher.festivalTag}
                    </span>
                    <h4 className="text-sm font-black truncate">{voucher.title}</h4>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-white text-gray-900 font-black text-xs shrink-0 shadow-xs">
                    {voucher.badgeText}
                  </span>
                </div>

                {/* Perforated divider */}
                <div className="relative flex items-center">
                  <div className="w-3 h-5 rounded-r-full bg-gray-50 border-y border-r border-gray-200 -ml-px shrink-0" />
                  <div className="flex-1 border-t border-dashed border-gray-200" />
                  <div className="w-3 h-5 rounded-l-full bg-gray-50 border-y border-l border-gray-200 -mr-px shrink-0" />
                </div>

                <div className="p-3.5 space-y-2.5 text-xs">
                  <p className="text-gray-600 leading-relaxed text-[11px]">
                    {voucher.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-gray-400" />
                      {voucher.validUntil}
                    </span>
                    {voucher.minSubtotal ? (
                      <span className="font-semibold text-gray-700">
                        Min fare: Rs. {voucher.minSubtotal.toLocaleString()}
                      </span>
                    ) : voucher.maxDiscount ? (
                      <span className="font-semibold text-gray-700">
                        Max off: Rs. {voucher.maxDiscount.toLocaleString()}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(voucher.code)}
                      className={`px-3 py-2 rounded-xl border text-[11px] font-mono font-black flex items-center gap-1.5 cursor-pointer transition-colors ${style.badge}`}
                      title="Copy voucher code"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied' : voucher.code}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        isSelected ? handleBrowseWithVoucher(voucher.code) : handleUseVoucher(voucher.code)
                      }
                      className={`flex-1 py-2 px-3 rounded-xl text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${style.btn}`}
                    >
                      <span>{isSelected ? 'Applied • Book Now' : 'Apply Voucher'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3.5 bg-white border-t border-gray-200 shrink-0">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full py-2.5 rounded-xl bg-[#132238] hover:bg-black text-white text-xs font-bold cursor-pointer"
          >
            Close Vouchers
          </button>
        </div>
      </div>
    </div>
  );
};
