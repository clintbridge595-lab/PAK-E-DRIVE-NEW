import React, { useState, useMemo } from 'react';
import {
  X,
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Fuel,
  Milestone,
  FileText,
  ShieldCheck
} from 'lucide-react';
import { PAKISTAN_FAQS, FaqCategory } from '../data/pakistanFaqsAndPromos';

interface FaqSupportDialogProps {
  onDismiss: () => void;
}

const CATEGORIES: FaqCategory[] = [
  'All',
  'Rental Terms',
  'Fuel Policies',
  'Toll Taxes',
  'Payments & Safety'
];

export const FaqSupportDialog: React.FC<FaqSupportDialogProps> = ({ onDismiss }) => {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(PAKISTAN_FAQS[0]?.id || '');

  const filteredFaqs = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return PAKISTAN_FAQS.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      return (
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [selectedCategory, searchTerm]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#132238] text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
              <HelpCircle className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">
                Pakistan Car Rental FAQs &amp; Policies
              </h3>
              <p className="text-[11px] text-gray-300 mt-0.5">
                Rental terms, petrol/diesel fuel rules, M-Tag motorway tolls &amp; escrow safety
              </p>
            </div>
          </div>
          <button
            onClick={onDismiss}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close FAQs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Policy Summary Strip */}
        <div className="grid grid-cols-3 gap-2 px-4 pt-3 pb-2 bg-[#F8F9FA] border-b border-gray-200 text-left">
          <div className="bg-white rounded-xl p-2 border border-gray-200">
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#5038ED] uppercase">
              <FileText className="w-3 h-3 shrink-0" />
              <span className="truncate">Rental Duty</span>
            </div>
            <p className="text-[11px] font-bold text-gray-900 mt-0.5">10 Hrs / Day</p>
            <p className="text-[10px] text-gray-500 leading-tight">Chauffeur + CNIC</p>
          </div>
          <div className="bg-white rounded-xl p-2 border border-gray-200">
            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 uppercase">
              <Fuel className="w-3 h-3 shrink-0" />
              <span className="truncate">Fuel Policy</span>
            </div>
            <p className="text-[11px] font-bold text-gray-900 mt-0.5">Tank-to-Tank</p>
            <p className="text-[10px] text-gray-500 leading-tight">Included on Drop</p>
          </div>
          <div className="bg-white rounded-xl p-2 border border-gray-200">
            <div className="flex items-center gap-1 text-[10px] font-bold text-amber-700 uppercase">
              <Milestone className="w-3 h-3 shrink-0" />
              <span className="truncate">Toll Taxes</span>
            </div>
            <p className="text-[11px] font-bold text-gray-900 mt-0.5">NHA M-Tag</p>
            <p className="text-[10px] text-gray-500 leading-tight">Actual Receipt</p>
          </div>
        </div>

        {/* Search & Category Tabs */}
        <div className="px-4 pt-3 pb-2 space-y-2.5 border-b border-gray-100 bg-white">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search FAQs (e.g. M-Tag, petrol, 10 hours, night stay, Eid promo)..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5038ED]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#5038ED] text-white shadow-xs'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Accordion Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#F8F9FA]">
          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-1.5">
              <p className="text-xs font-bold text-gray-800">No matching FAQ found</p>
              <p className="text-[11px] text-gray-500">
                Try another keyword like &ldquo;M-Tag&rdquo;, &ldquo;Petrol&rdquo;, or &ldquo;CNIC&rdquo;.
              </p>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                    className="w-full p-3.5 text-left flex items-start justify-between gap-3 hover:bg-gray-50/70 transition-colors cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5038ED] bg-indigo-50 px-2 py-0.5 rounded-md">
                          {faq.category}
                        </span>
                        {faq.highlightBadge && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                            {faq.highlightBadge}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                        {faq.question}
                      </h4>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#5038ED] shrink-0 mt-1" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400 shrink-0 mt-1" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-3.5 pb-3.5 pt-0.5 text-xs text-gray-700 leading-relaxed border-t border-gray-100 bg-gray-50/50">
                      <p className="pt-2">{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-white border-t border-gray-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-gray-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Need custom corporate or wedding fleet rates? Call/WhatsApp +92 315 2292493 • pakedrive322@gmail.com</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="shrink-0 px-4 py-2 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
