'use client';

import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Compass,
  FileWarning,
} from 'lucide-react';
import type { PotensiKerjaSamaRow, PotensiStatus } from '@/types';

interface PotensiStatsOverviewProps {
  /** Rows filtered by all facets EXCEPT status (so KPI cards always show counts for all 3 statuses). */
  statusBaseRows: PotensiKerjaSamaRow[];
  activeStatus: PotensiStatus[];
  onToggleStatus: (status: PotensiStatus) => void;
  onClearStatus: () => void;
}

export default function PotensiStatsOverview({
  statusBaseRows,
  activeStatus,
  onToggleStatus,
  onClearStatus,
}: PotensiStatsOverviewProps) {
  const statusCounts = useMemo(() => {
    let potensi = 0;
    let terealisasi = 0;
    let tanpaMou = 0;
    for (const r of statusBaseRows) {
      if (r.status_potensi === 'Potensi') potensi += 1;
      else if (r.status_potensi === 'Terealisasi') terealisasi += 1;
      else tanpaMou += 1;
    }
    const totalMouPairs = potensi + terealisasi;
    const realisasiPct =
      totalMouPairs > 0 ? Math.round((terealisasi / totalMouPairs) * 100) : 0;
    return { potensi, terealisasi, tanpaMou, totalMouPairs, realisasiPct };
  }, [statusBaseRows]);

  const isStatusActive = (s: PotensiStatus) => activeStatus.includes(s);

  const cards: {
    status: PotensiStatus;
    title: string;
    count: number;
    subtitle: string;
    icon: React.ReactNode;
    activeRing: string;
    accentBar: string;
    iconBox: string;
    countText: string;
  }[] = [
    {
      status: 'Potensi',
      title: 'Potensi Belum Terlaksana',
      count: statusCounts.potensi,
      subtitle: 'Ada MoU aktif, belum ada kegiatan',
      icon: <Compass className="w-5 h-5" />,
      activeRing: 'border-amber-400 ring-2 ring-amber-400/30 bg-amber-50/40',
      accentBar: 'bg-amber-500',
      iconBox: 'bg-amber-50 text-amber-600 border-amber-200',
      countText: 'text-amber-700',
    },
    {
      status: 'Terealisasi',
      title: 'Sudah Terealisasi',
      count: statusCounts.terealisasi,
      subtitle:
        statusCounts.totalMouPairs > 0
          ? `${statusCounts.realisasiPct}% dari ${statusCounts.totalMouPairs} ruang lingkup MoU aktif`
          : 'Belum ada pasangan ruang lingkup MoU aktif',
      icon: <CheckCircle2 className="w-5 h-5" />,
      activeRing: 'border-emerald-400 ring-2 ring-emerald-400/30 bg-emerald-50/40',
      accentBar: 'bg-emerald-500',
      iconBox: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      countText: 'text-emerald-700',
    },
    {
      status: 'Tanpa MoU',
      title: 'Terlaksana Tanpa MoU',
      count: statusCounts.tanpaMou,
      subtitle: 'Sudah ada kegiatan tanpa MoU aktif',
      icon: <FileWarning className="w-5 h-5" />,
      activeRing: 'border-sky-400 ring-2 ring-sky-400/30 bg-sky-50/50',
      accentBar: 'bg-sky-500',
      iconBox: 'bg-sky-50 text-sky-600 border-sky-200',
      countText: 'text-sky-700',
    },
  ];

  return (
    <div className="space-y-4">
      {/* 3 Clickable KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card) => {
          const active = isStatusActive(card.status);
          return (
            <button
              key={card.status}
              type="button"
              onClick={() => onToggleStatus(card.status)}
              aria-pressed={active}
              className={`relative overflow-hidden text-left bg-white rounded-2xl border shadow-xs p-4 sm:p-5 transition-all cursor-pointer hover:shadow-sm ${
                active ? card.activeRing : 'border-sky-100 hover:border-sky-200'
              }`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 ${card.accentBar} ${
                  active ? 'opacity-100' : 'opacity-70'
                }`}
              />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                    {card.title}
                  </span>
                  <div className={`mt-2 text-3xl font-extrabold tabular-nums ${card.countText}`}>
                    {card.count}
                  </div>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBox}`}
                >
                  {card.icon}
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 font-medium leading-snug">
                  {card.subtitle}
                </span>
                {active && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 border border-slate-200 text-slate-700 shrink-0">
                    Filter Aktif
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {activeStatus.length > 0 && (
        <div className="flex items-center justify-end -mt-2">
          <button
            type="button"
            onClick={onClearStatus}
            className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
          >
            ✕ Tampilkan Semua Status Realisasi
          </button>
        </div>
      )}
    </div>
  );
}
