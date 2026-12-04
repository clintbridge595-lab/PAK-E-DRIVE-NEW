import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { CarCard } from '../components/CarCard';
import { Search, X, ArrowUpDown, Filter, Car } from 'lucide-react';

export const SearchScreen: React.FC = () => {
  const {
    fleet,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    setDetailCar,
    setBookingCar
  } = useApp();

  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | 'none'>('none');

  const categories = [
    "All",
    "Sedan",
    "SUV",
    "Hatchback",
    "Van",
    "Luxury Wedding",
    "Bullet Proof B6+"
  ];

  const filteredCars = useMemo(() => {
    let result = fleet.filter(car => {
      const matchCat =
        selectedCategory === "All" ||
        car.category.toLowerCase() === selectedCategory.toLowerCase() ||
        (selectedCategory === "7-Seater" && car.seats >= 7);

      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        car.name.toLowerCase().includes(q) ||
        car.make.toLowerCase().includes(q) ||
        car.variant.toLowerCase().includes(q) ||
        car.category.toLowerCase().includes(q) ||
        car.fromCity.toLowerCase().includes(q) ||
        car.toCity.toLowerCase().includes(q) ||
        car.description.toLowerCase().includes(q);

      return matchCat && matchQuery;
    });

    if (sortOrder === 'asc') {
      result = [...result].sort((a, b) => a.tenHourRate - b.tenHourRate);
    } else if (sortOrder === 'desc') {
      result = [...result].sort((a, b) => b.tenHourRate - a.tenHourRate);
    }

    return result;
  }, [fleet, selectedCategory, searchQuery, sortOrder]);

  return (
    <div className="pb-24 px-3 sm:px-4 max-w-5xl mx-auto space-y-4 pt-2">
      {/* Header section matching Android */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-gray-900 leading-tight">
            Fleet Catalog & Rates
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Transparent pricing with verified chauffeur service included
          </p>
        </div>

        {/* Search input with lead icon & clear button */}
        <div className="relative mt-3">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4 text-[#132238]" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type car name, seating, or city..."
            className="w-full pl-9 pr-9 py-2.5 bg-[#F7F9FC] border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#132238] focus:bg-white transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter chips horizontal row */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3">
          {categories.map(cat => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#132238] text-white shadow-xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Sort & summary toolbar */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
          <span>Showing {filteredCars.length} vehicles</span>
          <button
            onClick={() => {
              if (sortOrder === 'none') setSortOrder('asc');
              else if (sortOrder === 'asc') setSortOrder('desc');
              else setSortOrder('none');
            }}
            className="flex items-center gap-1.5 font-semibold text-gray-700 hover:text-gray-900"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>
              {sortOrder === 'asc'
                ? 'Price: Low to High'
                : sortOrder === 'desc'
                ? 'Price: High to Low'
                : 'Sort by Price'}
            </span>
          </button>
        </div>
      </div>

      {/* Grid or Empty */}
      {filteredCars.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400">
            <Car className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-gray-800">No cars found</p>
          <p className="text-xs text-gray-500 max-w-xs mx-auto">
            Try adjusting your search query or selecting a different category.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="text-xs font-bold text-[#132238] underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3.5">
          {filteredCars.map(car => (
            <CarCard
              key={car.id}
              car={car}
              onViewDetails={(c) => setDetailCar(c)}
              onBookNow={(c) => setBookingCar(c)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
