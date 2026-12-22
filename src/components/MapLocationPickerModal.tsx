import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  X,
  Search,
  LocateFixed,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import {
  DEFAULT_BHILAI_CENTER,
  GeoPoint,
  buildGoogleMapsLink,
  requestCurrentGpsPosition,
  reverseGeocodeOsm,
  searchPlaceOsm,
  SearchPlaceResult,
} from '../utils/locationHelpers';

interface MapLocationPickerModalProps {
  isOpen: boolean;
  initialCoords?: GeoPoint | null;
  language: 'en' | 'hi';
  onClose: () => void;
  onConfirm: (result: {
    lat: number;
    lng: number;
    mapsUrl: string;
    address: string;
  }) => void;
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'sb-custom-map-pin',
    html: `<div style="width:36px;height:44px;display:flex;align-items:flex-start;justify-content:center;filter:drop-shadow(0 4px 6px rgba(15,23,42,0.35));">
      <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
        <path d="M18 0C8.06 0 0 8.06 0 18c0 12.6 18 26 18 26s18-13.4 18-26C36 8.06 27.94 0 18 0z" fill="#0f172a"/>
        <circle cx="18" cy="17" r="7" fill="#10b981"/>
        <circle cx="18" cy="17" r="3" fill="#ffffff"/>
      </svg>
    </div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
  });
}

const MapLocationPickerModal: React.FC<MapLocationPickerModalProps> = ({
  isOpen,
  initialCoords,
  language,
  onClose,
  onConfirm,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const geocodeSeqRef = useRef(0);

  const [selected, setSelected] = useState<GeoPoint>(
    initialCoords || DEFAULT_BHILAI_CENTER
  );
  const [address, setAddress] = useState('');
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchPlaceResult[]>([]);

  const resolvePointAddress = async (point: GeoPoint) => {
    const seq = ++geocodeSeqRef.current;
    setResolvingAddress(true);
    const addr = await reverseGeocodeOsm(point.lat, point.lng);
    if (seq === geocodeSeqRef.current) {
      setAddress(addr);
      setResolvingAddress(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const startPoint = initialCoords || DEFAULT_BHILAI_CENTER;
    setSelected(startPoint);
    setAddress('');
    setGpsError('');
    setSearchQuery('');
    setSearchResults([]);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    const container = mapContainerRef.current;
    if (container) {
      const map = L.map(container, {
        center: [startPoint.lat, startPoint.lng],
        zoom: initialCoords ? 16 : 13,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker([startPoint.lat, startPoint.lng], {
        draggable: true,
        icon: createPinIcon(),
      }).addTo(map);

      const handlePointUpdate = (pt: GeoPoint) => {
        setSelected(pt);
        setGpsError('');
        void resolvePointAddress(pt);
      };

      map.on('click', (e: L.LeafletMouseEvent) => {
        const pt = { lat: e.latlng.lat, lng: e.latlng.lng };
        marker.setLatLng([pt.lat, pt.lng]);
        handlePointUpdate(pt);
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        handlePointUpdate({ lat: pos.lat, lng: pos.lng });
      });

      mapRef.current = map;
      markerRef.current = marker;

      // Ensure tiles render cleanly after modal transition
      const resizeTimer = window.setTimeout(() => {
        map.invalidateSize();
      }, 150);

      if (initialCoords) {
        void resolvePointAddress(initialCoords);
      }

      return () => {
        window.clearTimeout(resizeTimer);
        window.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = prevOverflow;
        map.remove();
        mapRef.current = null;
        markerRef.current = null;
      };
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, initialCoords?.lat, initialCoords?.lng]);

  if (!isOpen) return null;

  const moveMapTo = (pt: GeoPoint, zoom = 16) => {
    setSelected(pt);
    if (markerRef.current) {
      markerRef.current.setLatLng([pt.lat, pt.lng]);
    }
    if (mapRef.current) {
      mapRef.current.setView([pt.lat, pt.lng], zoom, { animate: true });
    }
    void resolvePointAddress(pt);
  };

  const handleUseGpsInModal = async () => {
    setGpsError('');
    setLocatingGps(true);
    try {
      const pt = await requestCurrentGpsPosition();
      moveMapTo(pt, 17);
    } catch (err) {
      setGpsError(
        err instanceof Error
          ? err.message
          : 'Could not detect your current GPS location.'
      );
    } finally {
      setLocatingGps(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    const results = await searchPlaceOsm(searchQuery);
    setSearchResults(results);
    setSearching(false);
    if (results.length === 1) {
      moveMapTo({ lat: results[0].lat, lng: results[0].lng }, 16);
      setSearchResults([]);
    }
  };

  const handleConfirm = () => {
    onConfirm({
      lat: selected.lat,
      lng: selected.lng,
      mapsUrl: buildGoogleMapsLink(selected.lat, selected.lng),
      address,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pick business location on map"
    >
      <div
        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-brand-navy px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <MapPin className="h-5 w-5 text-brand-green flex-shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-black uppercase tracking-wider truncate">
                {language === 'hi' ? 'मैप पर लोकेशन चुनें' : 'Pick Location on Map'}
              </h3>
              <p className="text-[10px] text-white/70 font-medium truncate">
                {language === 'hi'
                  ? 'मैप पर टैप करें या पिन को ड्रैग करें'
                  : 'Tap anywhere on the map or drag the pin'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            aria-label="Close map picker"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + Locate */}
        <div className="p-3 border-b border-slate-100 bg-slate-50 space-y-2 relative z-20">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === 'hi'
                    ? 'एरिया या जगह खोजें (जैसे Civic Centre, Supela)...'
                    : 'Search area (e.g. Civic Centre, Supela, Sector 10)...'
                }
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-brand-green"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-3.5 py-2.5 bg-brand-navy text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:opacity-90 disabled:opacity-60 flex items-center gap-1.5"
            >
              {searching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <span>{language === 'hi' ? 'खोजें' : 'Search'}</span>
              )}
            </button>
            <button
              type="button"
              onClick={handleUseGpsInModal}
              disabled={locatingGps}
              title="Use my current GPS location"
              className="px-3 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-[10px] font-black hover:bg-emerald-100 disabled:opacity-60 flex items-center justify-center"
            >
              {locatingGps ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="h-4 w-4" />
              )}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto divide-y divide-slate-100">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.lat}-${res.lng}-${idx}`}
                  type="button"
                  onClick={() => {
                    moveMapTo({ lat: res.lat, lng: res.lng }, 16);
                    setSearchResults([]);
                  }}
                  className="w-full text-left px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 transition-colors"
                >
                  {res.label}
                </button>
              ))}
            </div>
          )}

          {gpsError && (
            <p className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              {gpsError}
            </p>
          )}
        </div>

        {/* Interactive Leaflet Map */}
        <div className="relative flex-1 min-h-[280px] sm:min-h-[340px] w-full bg-slate-200 z-10">
          <div ref={mapContainerRef} className="w-full h-full min-h-[280px] sm:min-h-[340px]" />
        </div>

        {/* Selected Location Preview & Actions */}
        <div className="p-4 bg-white border-t border-slate-100 space-y-3">
          <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {language === 'hi' ? 'चुनी हुई लोकेशन' : 'Selected Coordinates'}
              </span>
              <span className="font-mono text-[10px] font-bold text-brand-navy">
                {selected.lat.toFixed(6)}, {selected.lng.toFixed(6)}
              </span>
            </div>
            <p className="text-[11px] font-bold text-slate-700 leading-snug min-h-[1.25rem]">
              {resolvingAddress ? (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {language === 'hi' ? 'पता खोजा जा रहा है...' : 'Fetching address...'}
                </span>
              ) : address ? (
                address
              ) : (
                <span className="text-slate-400 font-medium">
                  {language === 'hi'
                    ? 'Google Maps लिंक सेव करने के लिए Confirm दबाएं'
                    : 'Tap Confirm to save this Google Maps pin link'}
                </span>
              )}
            </p>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-black text-[11px] uppercase tracking-wider hover:bg-slate-200 transition-colors"
            >
              {language === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 py-3 bg-brand-green text-white rounded-xl font-black text-[11px] uppercase tracking-wider shadow-lg shadow-emerald-900/20 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              {language === 'hi' ? 'यह लोकेशन सेव करें' : 'Confirm Location'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapLocationPickerModal;
