import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, Search, MapPin, Check } from 'lucide-react';

interface CitySelectorModalProps {
  onDismiss: () => void;
}

export const CitySelectorModal: React.FC<CitySelectorModalProps> = ({ onDismiss }) => {
  const { cities, selectedCity, setSelectedCity } = useApp();
  const [query, setQuery] = useState("");

  const filtered = cities.filter(c =>
    c.toLowerCase().includes(query.toLowerCase().trim())
  );

  const handleSelect = (city: string) => {
    setSelectedCity(city);
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[85vh] overflow-hidden shadow-2xl border border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 leading-tight">
              Select City / Region
            </h3>
            <p className="text-xs text-gray-500">
              PAK E DRIVE services 48+ cities across Pakistan
            </p>
          </div>
          <button onClick={onDismiss} className="p-1 rounded-full text-gray-400 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-3 border-b border-gray-100">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city e.g. Karachi, Lahore, Pindi..."
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#132238]"
              autoFocus
            />
          </div>
        </div>

        {/* Cities Grid List */}
        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-1.5 text-xs">
          {filtered.map(city => {
            const isSelected = selectedCity === city;
            return (
              <button
                key={city}
                onClick={() => handleSelect(city)}
                className={`p-2.5 rounded-xl text-left flex items-center justify-between font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#132238] text-white shadow-xs'
                    : 'bg-gray-50 text-gray-800 hover:bg-gray-100'
                }`}
              >
                <span className="truncate">{city}</span>
                {isSelected && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
