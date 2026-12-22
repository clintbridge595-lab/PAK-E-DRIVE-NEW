import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { CarCard } from '../components/CarCard';
import { Car } from '../types';
import {
  Search,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Navigation,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  MapPin,
  Play,
  Car as CarIcon,
  X,
  Compass,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Tag
} from 'lucide-react';
import { PAKISTAN_FAQS } from '../data/pakistanFaqsAndPromos';

export const HomeScreen: React.FC = () => {
  const {
    fleet,
    routes,
    selectedCity,
    userProfile,
    setShowCitySelector,
    setShowDriverPartnerDialog,
    setShowLiveTracking,
    setShowFaqSupport,
    setShowPromoVouchers,
    activePromoCode,
    setBookingCar,
    setDetailCar,
    setActiveTab
  } = useApp();

  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [expandedHomeFaqId, setExpandedHomeFaqId] = useState<string>('faq_10hr_duty');
  const homePreviewFaqs = PAKISTAN_FAQS.filter((f) =>
    ['faq_10hr_duty', 'faq_fuel_local_vs_drop', 'faq_toll_responsibility', 'faq_toll_estimates'].includes(f.id)
  );

  // Top Brands list matching reference image
  const topBrands = [
    { id: 'All', name: 'All Brands', count: fleet.length },
    { id: 'Toyota', name: 'Toyota', count: fleet.filter(c => c.make === 'Toyota' && !c.category.includes('Bullet Proof')).length },
    { id: 'Honda', name: 'Honda', count: fleet.filter(c => c.make === 'Honda').length },
    { id: 'Audi', name: 'Audi VIP', count: fleet.filter(c => c.make === 'Audi').length },
    { id: 'Armored', name: 'Bullet Proof', count: fleet.filter(c => c.category.includes('Bullet Proof') || c.name.toLowerCase().includes('bullet proof')).length },
    { id: 'Suzuki', name: 'Suzuki', count: fleet.filter(c => c.make === 'Suzuki').length },
    { id: 'Changan', name: 'Changan', count: fleet.filter(c => c.make === 'Changan').length }
  ];

  // Featured Promo Vehicle: Changan Oshan X7 FutureSense 300T
  const featuredPromoCar = fleet.find(c => c.id === 'car_oshan_x7_black') || fleet[0];

  // 3D Carousel state for Intercity Highway Routes
  const routesContainerRef = useRef<HTMLDivElement>(null);
  const [routesScrollX, setRoutesScrollX] = useState(0);
  const [containerWidth, setContainerWidth] = useState(640);
  const [isDraggingRoutes, setIsDraggingRoutes] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragInitialScroll, setDragInitialScroll] = useState(0);
  const [hasDraggedRoutes, setHasDraggedRoutes] = useState(false);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);

  useEffect(() => {
    const updateWidth = () => {
      if (routesContainerRef.current) {
        setContainerWidth(routesContainerRef.current.clientWidth);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const handleRoutesScroll = () => {
    if (routesContainerRef.current) {
      setRoutesScrollX(routesContainerRef.current.scrollLeft);
    }
  };

  const scrollRoutes = (direction: 'left' | 'right') => {
    if (routesContainerRef.current) {
      const scrollAmount = direction === 'left' ? -260 : 260;
      routesContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const handleRoutesMouseDown = (e: React.MouseEvent) => {
    if (!routesContainerRef.current) return;
    setIsDraggingRoutes(true);
    setHasDraggedRoutes(false);
    setDragStartX(e.pageX - routesContainerRef.current.offsetLeft);
    setDragInitialScroll(routesContainerRef.current.scrollLeft);
  };

  const handleRoutesMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRoutes || !routesContainerRef.current) return;
    e.preventDefault();
    const x = e.pageX - routesContainerRef.current.offsetLeft;
    const walk = (x - dragStartX) * 1.5;
    if (Math.abs(walk) > 4) {
      setHasDraggedRoutes(true);
    }
    routesContainerRef.current.scrollLeft = dragInitialScroll - walk;
    setRoutesScrollX(routesContainerRef.current.scrollLeft);
  };

  const handleRoutesMouseUp = () => {
    setIsDraggingRoutes(false);
  };

  const handleRoutesMouseLeave = () => {
    setIsDraggingRoutes(false);
  };

  const handleRouteClick = (fromCity: string) => {
    if (hasDraggedRoutes) return;
    const matched = fleet.find(c => c.fromCity.toLowerCase() === fromCity.toLowerCase()) || fleet[0];
    if (matched) setBookingCar(matched);
  };

  // Filter cars by city, brand, and search term
  const filteredCars = fleet.filter(car => {
    // City filter
    if (selectedCity !== 'All Cities') {
      const cityMatch =
        car.fromCity.toLowerCase() === selectedCity.toLowerCase() ||
        car.toCity.toLowerCase() === selectedCity.toLowerCase() ||
        car.routeSnippet.toLowerCase().includes(selectedCity.toLowerCase());
      if (!cityMatch) return false;
    }

    // Brand filter
    if (selectedBrand === 'Armored') {
      if (!car.category.includes('Bullet Proof') && !car.name.toLowerCase().includes('bullet proof')) return false;
    } else if (selectedBrand !== 'All') {
      if (car.make.toLowerCase() !== selectedBrand.toLowerCase()) return false;
    }

    // Search query
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const textMatch =
        car.name.toLowerCase().includes(q) ||
        car.make.toLowerCase().includes(q) ||
        car.variant.toLowerCase().includes(q) ||
        car.category.toLowerCase().includes(q) ||
        car.fromCity.toLowerCase().includes(q) ||
        car.toCity.toLowerCase().includes(q) ||
        car.routeSnippet.toLowerCase().includes(q);
      if (!textMatch) return false;
    }

    return true;
  });

  return (
    <div className="pb-28 bg-[#F4F5F9] min-h-screen">
      {/* 1. CURVED ROYAL PURPLE HERO SECTION (Exact Reference Image Style) */}
      <div className="relative bg-gradient-to-b from-[#5038ED] via-[#482DDF] to-[#3B20D0] text-white px-5 pt-3 pb-8 rounded-b-[38px] shadow-[0_16px_32px_rgba(80,56,237,0.25)] overflow-hidden">
        {/* Subtle Abstract Wave Vector Art in Background */}
        <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 500 300" fill="none" preserveAspectRatio="none">
            <path
              d="M-50 80 C 100 10, 220 180, 550 50"
              stroke="white"
              strokeWidth="42"
              strokeLinecap="round"
              fill="none"
              opacity="0.3"
            />
            <path
              d="M-30 220 C 150 140, 300 290, 520 160"
              stroke="white"
              strokeWidth="32"
              strokeLinecap="round"
              fill="none"
              opacity="0.2"
            />
          </svg>
        </div>

        {/* Hero Title Matching Reference: "Locate your chosen vehicle." */}
        <div className="relative z-10 pt-2 pb-4">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-[1.15]">
            Locate your <br />
            <span className="text-white/95">chosen vehicle.</span>
          </h1>
          <p className="text-[11px] text-purple-200/90 font-medium mt-1">
            Pakistan's #1 verified chauffeur fleet • 48+ Cities
          </p>
        </div>

        {/* Floating Search Bar Matching Reference: [ 🔍 Search vehicle.. ] */}
        <div className="relative z-10 mt-1">
          <div className="bg-white rounded-2xl p-1.5 shadow-[0_8px_25px_rgba(0,0,0,0.12)] flex items-center gap-2 border border-white/20 transition-all focus-within:ring-2 focus-within:ring-white">
            <div className="pl-3 text-gray-400">
              <Search className="w-5 h-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search vehicle, brand, city..."
              className="w-full text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 bg-transparent outline-hidden font-medium py-1.5"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setActiveTab(2)}
              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors shrink-0 cursor-pointer"
              title="Filter Fleet"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 max-w-5xl mx-auto space-y-6 -mt-2">
        {/* 2. PROMO BANNER: Changan Oshan X7 Featured Board */}
        {featuredPromoCar && (
          <div className="mt-4 bg-[#2d3d86] rounded-3xl p-4 sm:p-5 text-[#3886af] shadow-[0_12px_28px_rgba(80,56,237,0.22)] relative overflow-hidden border border-white/10 group">
            {/* Background vector glow */}
            <div className="absolute -right-8 -bottom-8 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0 space-y-1.5">
                <h3 className="text-base sm:text-lg font-black tracking-tight leading-tight text-white">
                  {featuredPromoCar.name}
                </h3>
                <p className="text-[11px] text-purple-100/95 font-semibold leading-snug">
                  {featuredPromoCar.engineSpec} • {featuredPromoCar.transmission}
                </p>
                <p className="text-[10px] text-purple-200/90 font-medium leading-snug">
                  {Math.max(1, featuredPromoCar.seats - 1)} Person with Driver ({featuredPromoCar.seats} Person) • Panoramic Skyroof
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setBookingCar(featuredPromoCar)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#8f9e2b] hover:bg-[#7b8923] text-white text-xs font-black shadow-md active:scale-95 transition-all cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-white text-white" />
                    <span>Book {featuredPromoCar.priceDisplay}</span>
                  </button>
                  <button
                    onClick={() => setDetailCar(featuredPromoCar)}
                    className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Full Details
                  </button>
                </div>
              </div>

              {/* Changan Oshan X7 Photo */}
              <div
                onClick={() => setDetailCar(featuredPromoCar)}
                className="w-[42%] max-w-[195px] h-28 sm:h-32 rounded-2xl overflow-hidden border border-white/20 shadow-[0_10px_22px_rgba(0,0,0,0.38)] shrink-0 bg-black/25 cursor-pointer"
              >
                <img
                  src={featuredPromoCar.imageUrl}
                  alt={`${featuredPromoCar.name} ${featuredPromoCar.variant}`}
                  className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            </div>
          </div>
        )}

        {/* 2b. PAKISTANI FESTIVAL VOUCHERS & PROMO CODES */}
        <button
          type="button"
          onClick={() => setShowPromoVouchers(true)}
          className="w-full text-left bg-gradient-to-r from-emerald-700 via-teal-700 to-[#132238] rounded-2xl p-3.5 text-white shadow-md hover:shadow-lg transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  Eid • Azadi • Ramzan • Shadi
                </span>
              </div>
              <p className="text-xs sm:text-sm font-black truncate">
                {activePromoCode
                  ? `Voucher Active: ${activePromoCode}`
                  : 'Save up to 20% with Festival Vouchers'}
              </p>
              <p className="text-[10px] text-emerald-100 truncate">
                Codes: EID20 • PAKDAY14 • RAMZAN15 • WEDDING10
              </p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-white text-emerald-900 text-[11px] font-black shrink-0 flex items-center gap-1">
            <span>Offers</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>

        {/* 3. "TOP BRANDS" CATEGORY SECTION (Reference Image Style) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-gray-900 tracking-tight">
              Top Brands
            </h2>
            <button
              onClick={() => {
                setSelectedBrand('All');
                setSearchTerm('');
              }}
              className="text-xs font-bold text-[#5038ED] hover:text-[#3B20D0] cursor-pointer"
            >
              See All
            </button>
          </div>

          {/* Horizontal Brand Squircles */}
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
            {topBrands.map((brand, idx) => {
              const isSelected = selectedBrand === brand.id;
              return (
                <button
                  key={brand.id}
                  onClick={() => setSelectedBrand(brand.id)}
                  className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                    idx === 0 && isSelected
                      ? 'bg-[#2c547b] text-white shadow-[0_6px_16px_rgba(44,84,123,0.35)] scale-102'
                      : isSelected
                      ? 'bg-[#5038ED] text-white shadow-[0_6px_16px_rgba(80,56,237,0.35)] scale-102'
                      : 'bg-white text-gray-700 border border-gray-200/80 hover:bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-xl flex items-center justify-center text-[11px] font-black ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {brand.name[0]}
                  </div>
                  <span>{brand.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. "IDENTIFY THE CLOSEST VEHICLE" INTERACTIVE CARD (Exact Reference Image Style) */}
        <div
          onClick={() => setShowLiveTracking(true)}
          className="bg-gradient-to-r from-[#17143A] to-[#251D5A] text-white rounded-3xl p-3.5 sm:p-4 shadow-md flex items-center justify-between gap-3 cursor-pointer hover:shadow-lg transition-all group border border-white/5"
        >
          {/* Mini Map Graphic on Left */}
          <div className="flex items-center gap-3.5">
            <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-slate-800 border border-white/10 shrink-0 flex items-center justify-center">
              {/* Stylized street grid lines */}
              <div className="absolute inset-0 opacity-30">
                <div className="w-full h-full border-t border-b border-l border-r border-dashed border-white/40" />
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white/40" />
                <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/40" />
              </div>
              <div className="w-7 h-7 rounded-full bg-[#5038ED] text-white flex items-center justify-center shadow-lg relative z-10 animate-bounce">
                <MapPin className="w-4 h-4 text-emerald-300" />
              </div>
            </div>

            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-white group-hover:text-purple-200 transition-colors">
                Identify the closest vehicle
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5 font-medium">
                Live GPS radar & nearest verified chauffeurs
              </p>
            </div>
          </div>

          {/* Right Purple Circular Arrow Button matching reference */}
          <div className="w-9 h-9 rounded-2xl bg-[#5445d2] group-hover:bg-[#6247FC] text-white flex items-center justify-center shrink-0 shadow-md transition-colors">
            <ChevronRight className="w-5 h-5 stroke-[2.5]" />
          </div>
        </div>

        {/* 5. "AVAILABLE NEAR YOU" FLEET SECTION (Reference Image Style) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-gray-900 tracking-tight">
                Available Near You
              </h2>
              <p className="text-[11px] text-gray-500 font-medium">
                Verified cars with 10-hour duty in {selectedCity}
              </p>
            </div>
            <button
              onClick={() => setActiveTab(2)}
              className="text-xs font-bold text-[#5038ED] hover:text-[#3B20D0] cursor-pointer"
            >
              See All
            </button>
          </div>

          {filteredCars.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center space-y-3 border border-gray-200/80">
              <CarIcon className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-gray-800">No vehicles match this filter</p>
              <p className="text-xs text-gray-500">
                Try selecting "All Brands" or changing the service location.
              </p>
              <button
                onClick={() => {
                  setSelectedBrand('All');
                  setSearchTerm('');
                }}
                className="px-4 py-2 bg-[#5038ED] text-white text-xs font-bold rounded-xl"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {filteredCars.map((car) => (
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

        {/* 6. INTERCITY HIGHWAY ROUTES - 3D PERSPECTIVE SCROLLING TRACK */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-purple-100 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#5038ED]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-gray-900 tracking-tight">
                  Intercity Highway Routes
                </h3>
                <p className="text-[10px] text-gray-500 font-medium">
                  3D perspective scroll • Direct fixed rates
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollRoutes('left')}
                className="w-7 h-7 rounded-full bg-white border border-gray-200 shadow-2xs flex items-center justify-center text-gray-600 hover:text-black hover:border-gray-400 active:scale-90 transition-all cursor-pointer"
                title="Previous Routes"
                aria-label="Previous Routes"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollRoutes('right')}
                className="w-7 h-7 rounded-full bg-white border border-gray-200 shadow-2xs flex items-center justify-center text-gray-600 hover:text-black hover:border-gray-400 active:scale-90 transition-all cursor-pointer"
                title="Next Routes"
                aria-label="Next Routes"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3D Scrolling Track */}
          <div
            ref={routesContainerRef}
            onScroll={handleRoutesScroll}
            onMouseDown={handleRoutesMouseDown}
            onMouseMove={handleRoutesMouseMove}
            onMouseUp={handleRoutesMouseUp}
            onMouseLeave={handleRoutesMouseLeave}
            style={{
              perspective: '1200px',
              perspectiveOrigin: 'center 45%',
              cursor: isDraggingRoutes ? 'grabbing' : 'grab'
            }}
            className="relative flex gap-4 overflow-x-auto no-scrollbar py-3 px-2 select-none scroll-smooth preserve-3d"
          >
            {routes.map((route, idx) => {
              const cardWidth = 216;
              const cardGap = 16;
              const cardCenter = idx * (cardWidth + cardGap) + cardWidth / 2 + 8;
              const viewportCenter = routesScrollX + (containerWidth > 0 ? containerWidth : 640) / 2;
              const offset = (cardCenter - viewportCenter) / ((containerWidth || 640) * 0.48);
              const clamped = Math.max(-1.4, Math.min(1.4, offset));
              const isHovered = hoveredRouteId === route.id;

              const rotateY = isHovered ? -2 : clamped * -18;
              const rotateX = isHovered ? 3 : Math.abs(clamped) * 1.5;
              const translateZ = isHovered ? 38 : Math.max(-50, (1 - Math.min(1, Math.abs(clamped) * 0.85)) * 24);
              const translateY = isHovered ? -7 : 0;
              const scale = isHovered ? 1.05 : Math.max(0.92, 1.02 - Math.abs(clamped) * 0.07);
              const opacity = Math.max(0.78, 1 - Math.abs(clamped) * 0.12);

              const highwayCode = route.highwayName.split(' ')[0] || 'M-2';

              return (
                <div
                  key={route.id}
                  onClick={() => handleRouteClick(route.fromCity)}
                  onMouseEnter={() => setHoveredRouteId(route.id)}
                  onMouseLeave={() => setHoveredRouteId(null)}
                  style={{
                    transform: `perspective(1000px) rotateY(${rotateY.toFixed(1)}deg) rotateX(${rotateX.toFixed(1)}deg) translateZ(${translateZ.toFixed(0)}px) translateY(${translateY}px) scale(${scale.toFixed(3)})`,
                    opacity,
                    transformStyle: 'preserve-3d',
                    transition: isDraggingRoutes
                      ? 'none'
                      : 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease, opacity 0.2s ease',
                    willChange: 'transform'
                  }}
                  className="shrink-0 w-[216px] bg-white rounded-2xl p-3.5 border border-gray-200/90 shadow-[0_8px_20px_-6px_rgba(80,56,237,0.12)] hover:shadow-[0_20px_36px_-8px_rgba(80,56,237,0.25)] hover:border-[#5038ED]/50 cursor-pointer relative overflow-hidden group transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="px-2 py-0.5 bg-[#5038ED] text-white text-[10px] font-black rounded-md shadow-2xs tracking-wider">
                      {highwayCode}
                    </div>
                    <div className="text-[10px] font-semibold text-gray-400">
                      {route.distanceKm} km
                    </div>
                  </div>

                  <div className="my-2">
                    <div className="flex items-center gap-1.5 text-xs font-black text-gray-900">
                      <p className="truncate">{route.fromCity}</p>
                      <p className="text-[#5038ED] text-xs font-black shrink-0">➔</p>
                      <p className="truncate">{route.toCity}</p>
                    </div>
                    <p className="text-[10px] text-gray-500 truncate mt-0.5 font-medium">
                      {route.highwayName}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-2 mt-3 pt-2 border-t border-gray-100">
                    <div className="min-w-0">
                      <p className="text-[9px] text-gray-400 block uppercase font-bold leading-none">
                        Starts From
                      </p>
                      <p className="text-xs font-black text-[#5038ED] mt-0.5">
                        Rs. {route.startingRate.toLocaleString()}
                      </p>
                      {route.rateNote && (
                        <p className="text-[9px] font-semibold text-emerald-700 leading-tight mt-0.5">
                          {route.rateNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 text-center py-1 bg-gray-900 group-hover:bg-[#5038ED] text-white text-[10px] font-bold rounded-xl transition-colors flex items-center justify-center gap-1 shadow-2xs">
                    <span>Select Car</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7. DRIVER PARTNER & CAR LISTING BANNER */}
        <div className="bg-white border border-gray-200/90 rounded-3xl p-4 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#5038ED] text-white flex items-center justify-center shrink-0 shadow-sm">
              <CarIcon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-gray-900">
                Are you a Driver or Car Owner?
              </h4>
              <p className="text-[11px] text-gray-500 line-clamp-1">
                List your vehicle on PAK E DRIVE with identity & license verification
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowDriverPartnerDialog(true)}
            className="shrink-0 bg-[#5038ED] hover:bg-[#4323DF] text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer active:scale-95"
          >
            Join Portal
          </button>
        </div>

        {/* 8. PAKISTAN RENTAL TERMS, FUEL & TOLL TAXES FAQ SECTION */}
        <div className="bg-white border border-gray-200/90 rounded-3xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#132238] text-white flex items-center justify-center shrink-0">
                <HelpCircle className="w-4 h-4 text-emerald-300" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900 leading-tight">
                  Rental Terms, Fuel &amp; Toll Tax FAQs
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Clear policies for 10-hr duty, Petrol/Diesel, &amp; NHA M-Tag tolls across Pakistan
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowFaqSupport(true)}
              className="shrink-0 text-[11px] font-bold text-[#5038ED] hover:text-[#3B20D0] bg-indigo-50 px-3 py-1.5 rounded-xl cursor-pointer transition-colors"
            >
              View All ({PAKISTAN_FAQS.length})
            </button>
          </div>

          <div className="space-y-2">
            {homePreviewFaqs.map((faq) => {
              const isOpen = expandedHomeFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl border border-gray-200/80 bg-[#F8F9FA] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedHomeFaqId(isOpen ? '' : faq.id)}
                    className="w-full p-3 text-left flex items-center justify-between gap-2 hover:bg-gray-100/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="shrink-0 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-white border border-gray-200 text-[#5038ED]">
                        {faq.category}
                      </span>
                      <span className="text-xs font-bold text-gray-900 truncate">
                        {faq.question}
                      </span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#5038ED] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-3 pb-3 text-[11px] text-gray-700 leading-relaxed border-t border-gray-200/60 bg-white pt-2">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
