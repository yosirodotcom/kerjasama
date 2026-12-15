'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Filter, Globe2, MapPin, Maximize2, Search, X } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import type * as LeafletNS from 'leaflet';
import type { JoinedMitra, StatsWilayah } from '@/types';
import { resolveMitraCoords } from '@/lib/mitraCoordinates';

export interface MitraMapPoint {
  key: string;
  label: string;
  lat: number;
  lng: number;
  count: number;
  isInternational: boolean;
  filterType: 'kabKota' | 'provinsi' | 'negara';
  filterValue: string;
}

export interface SelectedMitraLocation {
  filterType: 'kabKota' | 'provinsi' | 'negara';
  filterValue: string;
}

interface MitraMapCardProps {
  mitras: JoinedMitra[];
  activeWilayah?: StatsWilayah;
  activeLocations?: { kabKota: string[]; provinsi: string[]; negara: string[] };
  hasActiveLocationFilter?: boolean;
  onSelectLocation?: (loc: SelectedMitraLocation) => void;
  onClearLocation?: () => void;
}

type PresetKey = 'kalbar' | 'indonesia' | 'world';

const PRESETS: Record<PresetKey, { label: string; center: [number, number]; zoom: number }> = {
  kalbar: { label: 'Kalbar', center: [0.15, 111.1], zoom: 7 },
  indonesia: { label: 'ID', center: [-2.5, 118.0], zoom: 4 },
  world: { label: 'Dunia', center: [15.0, 30.0], zoom: 2 },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function MitraMapCard({
  mitras,
  activeWilayah = 'all',
  activeLocations,
  hasActiveLocationFilter = false,
  onSelectLocation,
  onClearLocation,
}: MitraMapCardProps) {
  const defaultPreset: PresetKey = activeWilayah === 'INTERNASIONAL' ? 'world' : 'indonesia';
  const defaultView = useMemo(
    () => ({ ...PRESETS[defaultPreset], preset: defaultPreset }),
    [defaultPreset]
  );
  const [cardViewOverride, setCardViewOverride] = useState<{
    wilayah: StatsWilayah;
    view: { center: [number, number]; zoom: number; preset?: PresetKey };
  } | null>(null);
  const [popoutViewOverride, setPopoutViewOverride] = useState<{
    wilayah: StatsWilayah;
    view: { center: [number, number]; zoom: number; preset?: PresetKey };
  } | null>(null);

  const cardView =
    cardViewOverride && cardViewOverride.wilayah === activeWilayah
      ? cardViewOverride.view
      : defaultView;
  const popoutView =
    popoutViewOverride && popoutViewOverride.wilayah === activeWilayah
      ? popoutViewOverride.view
      : defaultView;

  const setCardView = (view: { center: [number, number]; zoom: number; preset?: PresetKey }) =>
    setCardViewOverride({ wilayah: activeWilayah, view });
  const setPopoutView = (view: { center: [number, number]; zoom: number; preset?: PresetKey }) =>
    setPopoutViewOverride({ wilayah: activeWilayah, view });

  const [isPopoutOpen, setIsPopoutOpen] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isPopoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPopoutOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPopoutOpen]);

  const { points, unmappedCount, domesticCount, intlCount } = useMemo(() => {
    const map = new Map<string, MitraMapPoint>();
    let unmapped = 0;
    let domestic = 0;
    let intl = 0;

    for (const m of mitras) {
      const resolved = resolveMitraCoords(m);
      if (!resolved) {
        unmapped++;
        continue;
      }
      if (resolved.isInternational) intl++;
      else domestic++;

      const existing = map.get(resolved.key);
      if (existing) {
        existing.count++;
      } else {
        map.set(resolved.key, {
          ...resolved,
          count: 1,
        });
      }
    }

    const sortedPoints = Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'id')
    );

    return {
      points: sortedPoints,
      unmappedCount: unmapped,
      domesticCount: domestic,
      intlCount: intl,
    };
  }, [mitras]);

  const filteredLocations = useMemo(() => {
    const q = locationSearch.trim().toLowerCase();
    return q ? points.filter((p) => p.label.toLowerCase().includes(q)) : points;
  }, [points, locationSearch]);

  const activeLocationKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!activeLocations) return keys;
    const activeByType = {
      kabKota: new Set(activeLocations.kabKota.map((v) => v.trim().toUpperCase())),
      provinsi: new Set(activeLocations.provinsi.map((v) => v.trim().toUpperCase())),
      negara: new Set(activeLocations.negara.map((v) => v.trim().toUpperCase())),
    };
    for (const p of points) {
      if (activeByType[p.filterType].has(p.filterValue.trim().toUpperCase())) {
        keys.add(p.key);
      }
    }
    return keys;
  }, [points, activeLocations]);

  const handleOpenPopout = () => {
    setPopoutView(cardView);
    setFocusedKey(null);
    setIsPopoutOpen(true);
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-sky-100 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
        {/* Card Header */}
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2">
          <div>
            <span className="text-xs font-bold text-sky-800 uppercase tracking-wider block">
              Peta Sebaran Mitra
            </span>
            <span className="text-[11px] text-slate-500 font-medium">
              {points.length} lokasi terpetakan ({domesticCount} dalam negeri · {intlCount} luar negeri)
              {unmappedCount > 0 ? ` · ${unmappedCount} belum lengkap` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center bg-slate-100/80 p-0.5 rounded-lg border border-slate-200/80">
              {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCardView({ ...PRESETS[key], preset: key })}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                    cardView.preset === key
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-sky-700'
                  }`}
                >
                  {PRESETS[key].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleOpenPopout}
              title="Perbesar peta (Pop-out)"
              aria-label="Perbesar peta"
              className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 hover:border-sky-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Embedded Interactive Map */}
        <div className="relative w-full h-[215px] rounded-xl overflow-hidden border border-slate-200/90 bg-slate-50">
          <LeafletBubbleMap
            points={points}
            viewTarget={cardView}
            activeKeys={activeLocationKeys}
            onSelectLocation={(p) =>
              onSelectLocation?.({ filterType: p.filterType, filterValue: p.filterValue })
            }
          />
        </div>

        {/* Footer Legend & Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-2 mt-2 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600 border border-white shadow-2xs" />
              <span>Kab/Kota (ID)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 border border-white shadow-2xs" />
              <span>Negara (LN)</span>
            </span>
          </div>
          {hasActiveLocationFilter && onClearLocation ? (
            <button
              type="button"
              onClick={onClearLocation}
              className="text-rose-600 hover:text-rose-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>✕ Reset Lokasi</span>
            </button>
          ) : (
            <span className="text-sky-600 font-medium">Klik titik untuk filter tabel</span>
          )}
        </div>
      </div>

      {/* Pop-Out Map Window Modal */}
      {isPopoutOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setIsPopoutOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-sky-100 max-w-6xl w-[95vw] h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-sky-100 bg-gradient-to-r from-sky-50/80 to-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
                  <Globe2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Peta Sebaran Mitra POLNEP
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {mitras.length} mitra pada {points.length} titik lokasi ({domesticCount} Kab/Kota Indonesia · {intlCount} Luar Negeri)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="hidden sm:flex items-center gap-3 text-xs text-slate-600 mr-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                    Kab/Kota
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                    Luar Negeri
                  </span>
                </div>

                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setFocusedKey(null);
                        setPopoutView({ ...PRESETS[key], preset: key });
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        popoutView.preset === key
                          ? 'bg-sky-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-sky-700'
                      }`}
                    >
                      {key === 'indonesia' ? 'Indonesia' : PRESETS[key].label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsPopoutOpen(false)}
                  aria-label="Tutup peta pop-out"
                  className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body: Large Map + Location List Sidebar */}
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
              <div className="flex-1 min-h-[280px] relative bg-slate-50">
                <LeafletBubbleMap
                  points={points}
                  viewTarget={popoutView}
                  focusedKey={focusedKey}
                  activeKeys={activeLocationKeys}
                  onSelectLocation={(p) => {
                    onSelectLocation?.({ filterType: p.filterType, filterValue: p.filterValue });
                    setIsPopoutOpen(false);
                  }}
                />
              </div>

              <aside className="w-full lg:w-72 h-56 lg:h-auto shrink-0 border-t lg:border-t-0 lg:border-l border-sky-100 bg-slate-50/60 flex flex-col">
                <div className="p-3 border-b border-slate-200/80 bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Daftar Lokasi ({filteredLocations.length})
                    </span>
                    {hasActiveLocationFilter && onClearLocation && (
                      <button
                        type="button"
                        onClick={onClearLocation}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                      >
                        ✕ Reset
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={locationSearch}
                      onChange={(e) => setLocationSearch(e.target.value)}
                      placeholder="Cari kota atau negara..."
                      className="w-full pl-8 pr-6 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:bg-white focus:border-sky-400 focus:outline-none"
                    />
                    {locationSearch && (
                      <button
                        type="button"
                        onClick={() => setLocationSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px] cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                  {filteredLocations.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">Lokasi tidak ditemukan</p>
                  ) : (
                    filteredLocations.map((loc) => {
                      const isFocused = focusedKey === loc.key;
                      const isActive = activeLocationKeys.has(loc.key);
                      return (
                        <div
                          key={loc.key}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs transition-colors ${
                            isFocused
                              ? 'bg-sky-50 border-sky-300 text-sky-900'
                              : isActive
                              ? 'bg-sky-50/70 border-sky-300 text-sky-900'
                              : 'bg-white border-slate-200/70 hover:border-sky-200 text-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setFocusedKey(loc.key);
                              setPopoutView({
                                center: [loc.lat, loc.lng],
                                zoom: loc.isInternational ? 5 : 9,
                              });
                            }}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                            title="Fokus peta ke lokasi ini"
                          >
                            <MapPin
                              className={`w-3.5 h-3.5 shrink-0 ${
                                loc.isInternational ? 'text-orange-500' : 'text-sky-600'
                              }`}
                            />
                            <span className="truncate font-semibold">{loc.label}</span>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px] tabular-nums">
                              {loc.count}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectLocation?.({
                                  filterType: loc.filterType,
                                  filterValue: loc.filterValue,
                                });
                                setIsPopoutOpen(false);
                              }}
                              title={
                                isActive
                                  ? `Klik lagi untuk reset filter ${loc.label}`
                                  : `Filter tabel untuk ${loc.label}`
                              }
                              className={`p-1 rounded-md transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-sky-600 text-white hover:bg-rose-600'
                                  : 'bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white'
                              }`}
                            >
                              <Filter className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function LeafletBubbleMap({
  points,
  viewTarget,
  focusedKey,
  activeKeys,
  onSelectLocation,
}: {
  points: MitraMapPoint[];
  viewTarget: { center: [number, number]; zoom: number };
  focusedKey?: string | null;
  activeKeys?: Set<string>;
  onSelectLocation?: (point: MitraMapPoint) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const layerGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const onSelectRef = useRef(onSelectLocation);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const init = async () => {
      const mod = await import('leaflet');
      const L = (mod.default ?? mod) as typeof LeafletNS;
      if (cancelled || !containerRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: viewTarget.center,
        zoom: viewTarget.zoom,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
      setIsReady(true);

      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(containerRef.current);
      timer = setTimeout(() => map.invalidateSize(), 200);
    };

    init();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      layerGroupRef.current = null;
      setIsReady(false);
    };
    // Only initialize map once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isReady || !mapRef.current) return;
    mapRef.current.setView(viewTarget.center, viewTarget.zoom, { animate: true });
  }, [isReady, viewTarget]);

  useEffect(() => {
    const L = leafletRef.current;
    const group = layerGroupRef.current;
    if (!isReady || !L || !group) return;

    group.clearLayers();
    const maxCount = Math.max(1, ...points.map((p) => p.count));

    for (const point of points) {
      const isFocused = focusedKey === point.key;
      const isActive = Boolean(activeKeys?.has(point.key));
      const isHighlighted = isFocused || isActive;
      const radius = Math.max(6, Math.min(22, 6 + Math.sqrt(point.count / maxCount) * 16));
      const fillColor = point.isInternational ? '#F97316' : '#0284C7';

      const marker = L.circleMarker([point.lat, point.lng], {
        radius: isHighlighted ? radius + 3 : radius,
        color: isHighlighted ? '#0F172A' : '#FFFFFF',
        weight: isHighlighted ? 2.5 : 1.5,
        fillColor,
        fillOpacity: isHighlighted ? 0.95 : 0.82,
      });

      marker.bindTooltip(
        `<div style="font-size:11px;line-height:1.35"><b>${escapeHtml(point.label)}</b><br/>${point.count} Mitra · ${isActive ? 'Klik lagi untuk reset filter' : 'Klik untuk filter'}</div>`,
        { direction: 'top', offset: [0, -4] }
      );

      marker.on('click', () => {
        onSelectRef.current?.(point);
      });

      marker.addTo(group);
    }
  }, [isReady, points, focusedKey, activeKeys]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
}
