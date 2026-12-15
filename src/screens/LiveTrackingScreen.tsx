import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus
} from '@vis.gl/react-google-maps';
import {
  ArrowLeft,
  Calculator,
  Navigation,
  Phone,
  MessageCircle,
  AlertTriangle,
  Gauge,
  Clock,
  TrendingUp,
  ExternalLink,
  X
} from 'lucide-react';

interface LiveTrackingScreenProps {
  onBack: () => void;
}

interface LatLngLiteral {
  lat: number;
  lng: number;
}

interface ComputedRouteStats {
  distanceKm: number;
  durationMinutes: number;
}

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const DEFAULT_PAKISTAN_VIEW = {
  center: { lat: 30.3753, lng: 69.3451 },
  zoom: 5
};

function useAdvancedMarkerRef() {
  const [marker, setMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  const refCallback = useCallback(
    (m: google.maps.marker.AdvancedMarkerElement | null) => {
      setMarker(m);
    },
    []
  );

  return [refCallback, marker] as const;
}

interface RouteMapLayerProps {
  originCity: string;
  destinationCity: string;
  driverSpeed: number;
  etaMinutes: number;
  onRouteStats: (stats: ComputedRouteStats | null) => void;
  onRouteError: (err: string | null) => void;
}

const RouteMapLayer: React.FC<RouteMapLayerProps> = ({
  originCity,
  destinationCity,
  driverSpeed,
  etaMinutes,
  onRouteStats,
  onRouteError
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const [routePath, setRoutePath] = useState<LatLngLiteral[]>([]);
  const [originPoint, setOriginPoint] = useState<LatLngLiteral | null>(null);
  const [destinationPoint, setDestinationPoint] = useState<LatLngLiteral | null>(null);
  const [vehicleIndex, setVehicleIndex] = useState(0);
  const [infoOpen, setInfoOpen] = useState(false);

  const [vehicleMarkerRef, vehicleMarker] = useAdvancedMarkerRef();

  useEffect(() => {
    if (!routesLib || !map || !originCity || !destinationCity) return;

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    onRouteError(null);

    const request = {
      origin: `${originCity}, Pakistan`,
      destination: `${destinationCity}, Pakistan`,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport']
    };

    let cancelled = false;

    (routesLib.Route as unknown as {
      computeRoutes: (req: typeof request) => Promise<{
        routes?: Array<{
          distanceMeters?: number;
          durationMillis?: number;
          viewport?: google.maps.LatLngBounds;
          createPolylines: () => google.maps.Polyline[];
        }>;
      }>;
    })
      .computeRoutes(request)
      .then((response) => {
        if (cancelled) return;
        const routes = response?.routes;
        if (!routes || routes.length === 0) {
          onRouteError('No driving route returned for this city pair.');
          onRouteStats(null);
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        const extractedPoints: LatLngLiteral[] = [];

        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#5038ED',
            strokeWeight: 6,
            strokeOpacity: 0.9
          });
          polyline.setMap(map);

          const pathArray = polyline.getPath().getArray();
          pathArray.forEach((pt) => {
            extractedPoints.push({ lat: pt.lat(), lng: pt.lng() });
          });
        });

        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        if (extractedPoints.length > 0) {
          setOriginPoint(extractedPoints[0]);
          setDestinationPoint(extractedPoints[extractedPoints.length - 1]);
          setRoutePath(extractedPoints);
          setVehicleIndex(Math.floor(extractedPoints.length * 0.25));
        }

        const distanceKm = primaryRoute.distanceMeters
          ? Math.round(primaryRoute.distanceMeters / 1000)
          : 0;
        const durationMinutes = primaryRoute.durationMillis
          ? Math.round(primaryRoute.durationMillis / 60000)
          : 0;

        onRouteStats(
          distanceKm > 0 || durationMinutes > 0
            ? { distanceKm, durationMinutes }
            : null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const errMsg = err instanceof Error ? err.message : String(err);
        if (
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('OVER_QUERY_LIMIT') ||
          errMsg.includes('429') ||
          errMsg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteError('Unable to load live route from Google Maps.');
        onRouteStats(null);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [routesLib, map, originCity, destinationCity, onRouteStats, onRouteError]);

  useEffect(() => {
    if (routePath.length < 2) return;
    const step = Math.max(1, Math.floor(routePath.length / 40));
    const timer = setInterval(() => {
      setVehicleIndex((prev) => {
        const next = prev + step;
        return next >= routePath.length ? 0 : next;
      });
    }, 1500);
    return () => clearInterval(timer);
  }, [routePath]);

  const vehiclePosition =
    routePath.length > 0 ? routePath[Math.min(vehicleIndex, routePath.length - 1)] : null;

  return (
    <>
      {originPoint && (
        <AdvancedMarker position={originPoint} title={`Pickup: ${originCity}`}>
          <Pin background="#10B981" borderColor="#047857" glyphColor="#FFFFFF" />
        </AdvancedMarker>
      )}

      {destinationPoint && (
        <AdvancedMarker position={destinationPoint} title={`Drop-off: ${destinationCity}`}>
          <Pin background="#EF4444" borderColor="#B91C1C" glyphColor="#FFFFFF" />
        </AdvancedMarker>
      )}

      {vehiclePosition && (
        <>
          <AdvancedMarker
            ref={vehicleMarkerRef}
            position={vehiclePosition}
            title="PAK E DRIVE Chauffeur (PED-786)"
            onClick={() => setInfoOpen(true)}
          >
            <div className="bg-[#5038ED] text-white px-2.5 py-1 rounded-full shadow-lg border-2 border-white flex items-center gap-1 text-[10px] font-black">
              <Navigation className="w-3 h-3 fill-white" />
              <span>PED-786</span>
            </div>
          </AdvancedMarker>

          {infoOpen && vehicleMarker && (
            <InfoWindow anchor={vehicleMarker} onCloseClick={() => setInfoOpen(false)}>
              <div className="text-xs text-gray-900 space-y-0.5 p-0.5">
                <p className="font-bold">Muhammad Aslam • PED-786</p>
                <p className="text-[11px] text-gray-600">
                  {originCity} ➔ {destinationCity}
                </p>
                <p className="text-[11px] font-semibold text-emerald-700">
                  {driverSpeed} km/h • ETA {etaMinutes} min
                </p>
              </div>
            </InfoWindow>
          )}
        </>
      )}
    </>
  );
};

interface MapContainerContentProps {
  originCity: string;
  destinationCity: string;
  driverSpeed: number;
  etaMinutes: number;
  googleMapsDirectUrl: string;
  onRouteStats: (stats: ComputedRouteStats | null) => void;
  onRouteError: (err: string | null) => void;
}

const MapContainerContent: React.FC<MapContainerContentProps> = ({
  originCity,
  destinationCity,
  driverSpeed,
  etaMinutes,
  googleMapsDirectUrl,
  onRouteStats,
  onRouteError
}) => {
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 p-4 text-center space-y-2">
        <p className="text-xs font-bold text-gray-800">
          Google Maps embedded view could not authenticate.
        </p>
        <a
          href={googleMapsDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5038ED] text-white text-xs font-bold shadow-sm hover:bg-[#3B20D0]"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Open Route Directly in Google Maps</span>
        </a>
      </div>
    );
  }

  return (
    <GoogleMap
      defaultCenter={DEFAULT_PAKISTAN_VIEW.center}
      defaultZoom={DEFAULT_PAKISTAN_VIEW.zoom}
      mapId="DEMO_MAP_ID"
      gestureHandling="greedy"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      className="w-full h-full"
    >
      <RouteMapLayer
        originCity={originCity}
        destinationCity={destinationCity}
        driverSpeed={driverSpeed}
        etaMinutes={etaMinutes}
        onRouteStats={onRouteStats}
        onRouteError={onRouteError}
      />
    </GoogleMap>
  );
};

export const LiveTrackingScreen: React.FC<LiveTrackingScreenProps> = ({ onBack }) => {
  const { cities } = useApp();
  const cityOptions = cities.filter((c) => c !== 'All Cities');

  const [driverSpeed, setDriverSpeed] = useState(64);
  const [etaMinutes, setEtaMinutes] = useState(14);

  const [selectedOrigin, setSelectedOrigin] = useState('Karachi');
  const [selectedDestination, setSelectedDestination] = useState('Lahore');
  const [showFareCalculator, setShowFareCalculator] = useState(false);
  const [liveRouteStats, setLiveRouteStats] = useState<ComputedRouteStats | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const popularRoutes = [
    { origin: 'Karachi', destination: 'Hyderabad', distanceKm: 165, hours: 2.2, tolls: 450, baseFare: 7500, motorway: 'M-9 Super Highway' },
    { origin: 'Karachi', destination: 'Lahore', distanceKm: 1210, hours: 14.0, tolls: 4200, baseFare: 50000, motorway: 'M-5 Sukkur-Multan & M-4' },
    { origin: 'Karachi', destination: 'Islamabad', distanceKm: 1410, hours: 16.0, tolls: 5100, baseFare: 70000, motorway: 'M-5, M-4, M-2 Motorway' },
    { origin: 'Karachi', destination: 'Multan', distanceKm: 915, hours: 10.5, tolls: 3200, baseFare: 40000, motorway: 'M-5 Sukkur-Multan Motorway' },
    { origin: 'Karachi', destination: 'Faisalabad', distanceKm: 1120, hours: 13.0, tolls: 3800, baseFare: 50000, motorway: 'M-5 & M-4 Motorway' },
    { origin: 'Lahore', destination: 'Islamabad', distanceKm: 375, hours: 4.0, tolls: 1100, baseFare: 22000, motorway: 'M-2 Motorway' },
    { origin: 'Islamabad', destination: 'Peshawar', distanceKm: 180, hours: 2.0, tolls: 650, baseFare: 15000, motorway: 'M-1 Motorway' },
    { origin: 'Lahore', destination: 'Faisalabad', distanceKm: 185, hours: 2.5, tolls: 600, baseFare: 14000, motorway: 'M-3 Motorway' }
  ];

  useEffect(() => {
    setLiveRouteStats(null);
  }, [selectedOrigin, selectedDestination]);

  useEffect(() => {
    const interval = setInterval(() => {
      setDriverSpeed(Math.floor(58 + Math.random() * 14));
      setEtaMinutes((prev) => (prev <= 1 ? 14 : prev - 1));
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const matchedRoute = popularRoutes.find(
    (r) =>
      (r.origin === selectedOrigin && r.destination === selectedDestination) ||
      (r.origin === selectedDestination && r.destination === selectedOrigin)
  );

  const isSameCity = selectedOrigin === selectedDestination;
  const fallbackDistanceKm = isSameCity ? 35 : 320;
  const displayDistanceKm = liveRouteStats?.distanceKm || matchedRoute?.distanceKm || fallbackDistanceKm;
  const displayHours = liveRouteStats?.durationMinutes
    ? (liveRouteStats.durationMinutes / 60).toFixed(1)
    : matchedRoute
    ? matchedRoute.hours.toString()
    : (displayDistanceKm / 78).toFixed(1);
  const estimatedTolls = matchedRoute
    ? matchedRoute.tolls
    : isSameCity
    ? 0
    : Math.round((displayDistanceKm * 3.5) / 50) * 50;
  const estimatedFare = matchedRoute
    ? matchedRoute.baseFare
    : isSameCity
    ? 6000
    : Math.max(7500, Math.round((displayDistanceKm * 48) / 500) * 500);

  const googleMapsDirectUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    `${selectedOrigin}, Pakistan`
  )}&destination=${encodeURIComponent(`${selectedDestination}, Pakistan`)}&travelmode=driving`;

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-y-auto">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-xs gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg text-gray-700 hover:bg-gray-100 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-gray-900 leading-tight truncate">
              Google Maps Live Tracking
            </h2>
            <p className="text-[11px] text-gray-500 truncate">
              {selectedOrigin} ➔ {selectedDestination} • Motorway Route
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={googleMapsDirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#5038ED] hover:bg-[#3B20D0] text-white text-xs font-bold transition-colors shadow-xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open Google Maps</span>
            <span className="sm:hidden">Google Maps</span>
          </a>

          <button
            onClick={() => setShowFareCalculator(!showFareCalculator)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              showFareCalculator
                ? 'bg-[#132238] text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Fare Engine</span>
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-4xl mx-auto w-full p-4 space-y-4">
        {/* Live Interactive Google Map */}
        <div className="relative w-full h-72 sm:h-96 bg-gray-100 rounded-2xl overflow-hidden border border-gray-300 shadow-inner">
          {GOOGLE_MAPS_API_KEY ? (
            <APIProvider
              apiKey={GOOGLE_MAPS_API_KEY}
              libraries={['marker', 'routes']}
              language="en"
              region="PK"
            >
              <MapContainerContent
                originCity={selectedOrigin}
                destinationCity={selectedDestination}
                driverSpeed={driverSpeed}
                etaMinutes={etaMinutes}
                googleMapsDirectUrl={googleMapsDirectUrl}
                onRouteStats={setLiveRouteStats}
                onRouteError={setRouteError}
              />
            </APIProvider>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center space-y-2">
              <p className="text-xs font-bold text-gray-800">
                Google Maps API key not detected in this build.
              </p>
              <a
                href={googleMapsDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5038ED] text-white text-xs font-bold shadow-sm hover:bg-[#3B20D0]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Route in Google Maps</span>
              </a>
            </div>
          )}

          {/* Floating live speed & ETA overlays */}
          <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs rounded-xl border border-gray-200 px-3 py-1.5 shadow-md flex items-center gap-3 pointer-events-none">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
              <Gauge className="w-4 h-4 text-[#5038ED]" />
              <span>{driverSpeed} km/h</span>
            </div>
            <div className="h-4 w-px bg-gray-200" />
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>
                {displayDistanceKm} km • {displayHours} hrs
              </span>
            </div>
          </div>

          {routeError && (
            <div className="absolute bottom-14 left-3 right-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-1.5 text-[11px] font-semibold shadow-sm">
              {routeError}
            </div>
          )}

          <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-xs rounded-xl border border-gray-200 p-2.5 shadow-md flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="font-bold text-gray-900 truncate">
                {selectedOrigin} ➔ {selectedDestination} • Changan Oshan X7 (PED-786)
              </span>
            </div>
            <a
              href={googleMapsDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-[#5038ED] hover:underline shrink-0 flex items-center gap-1"
            >
              <span>Navigate</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Route Switcher Bar */}
        <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-xs grid grid-cols-2 gap-2.5 text-xs">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">Origin City</label>
            <select
              value={selectedOrigin}
              onChange={(e) => setSelectedOrigin(e.target.value)}
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-900"
            >
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-gray-700 block mb-1">Destination City</label>
            <select
              value={selectedDestination}
              onChange={(e) => setSelectedDestination(e.target.value)}
              className="w-full p-2 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-gray-900"
            >
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chauffeur Details and Direct Calling */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#132238] text-white flex items-center justify-center font-bold text-sm">
              MA
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-gray-900">
                  Muhammad Aslam
                </h4>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                  Senior Chauffeur
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Toyota HiAce / Oshan X7 • License Verified
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="tel:+923152292493"
              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800"
              title="Call Driver"
            >
              <Phone className="w-4 h-4" />
            </a>
            <a
              href="https://wa.me/923152292493?text=Salam%20Aslam%20Bhai,%20I%20am%20tracking%20the%20ride."
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
              title="WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Intercity Fares Engine Calculator */}
        {showFareCalculator && (
          <div className="bg-white rounded-2xl border border-purple-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#5038ED]" />
                <h4 className="text-sm font-bold text-gray-900">
                  Nationwide Intercity Toll & Fuel Fare Estimator
                </h4>
              </div>
              <button
                onClick={() => setShowFareCalculator(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              <div>
                <span className="text-[10px] text-gray-400 font-bold block uppercase">Distance</span>
                <span className="font-bold text-gray-900">{displayDistanceKm} km</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-bold block uppercase">Est. Time</span>
                <span className="font-bold text-gray-900">{displayHours} Hours</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-bold block uppercase">Motorway Tolls</span>
                <span className="font-bold text-emerald-700">Rs. {estimatedTolls.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-bold block uppercase">Chauffeur Fare</span>
                <span className="font-black text-gray-900">Rs. {estimatedFare.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}

        {/* SOS Emergency Helpline */}
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-center justify-between text-xs text-rose-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Motorway Police 130 & PAK E DRIVE 24/7 Security Escort Helpline</span>
          </div>
          <a
            href="tel:+923152292493"
            className="shrink-0 bg-rose-600 text-white font-bold px-3 py-1 rounded-lg hover:bg-rose-700"
          >
            Emergency SOS
          </a>
        </div>
      </div>
    </div>
  );
};
