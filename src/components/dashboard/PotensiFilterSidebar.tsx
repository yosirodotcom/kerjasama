'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { PotensiFilter, PotensiStatus } from '@/types';
import { getDefaultPotensiFilter } from '@/lib/potensiFilter';

interface PotensiFilterSidebarProps {
  filter: PotensiFilter;
  onChange: (next: PotensiFilter) => void;
  ruangLingkupOptions: string[];
  statusCounts: Record<PotensiStatus, number>;
  ruangLingkupCounts: Record<string, number>;
  resultCount: number;
  onClose?: () => void;
  onResetAll?: () => void;
}

const STATUS_OPTIONS: { value: PotensiStatus; label: string; dotClass: string }[] = [
  { value: 'Potensi', label: 'Potensi (Belum Terlaksana)', dotClass: 'bg-amber-500' },
  { value: 'Terealisasi', label: 'Sudah Terealisasi', dotClass: 'bg-emerald-500' },
  { value: 'Tanpa MoU', label: 'Tanpa MoU', dotClass: 'bg-sky-500' },
];

type SectionKey = 'status' | 'ruangLingkup';

export default function PotensiFilterSidebar({
  filter,
  onChange,
  ruangLingkupOptions,
  statusCounts,
  ruangLingkupCounts,
  resultCount,
  onClose,
  onResetAll,
}: PotensiFilterSidebarProps) {
  const [collapsed, setCollapsed] = useState<Record<SectionKey, boolean>>({
    status: false,
    ruangLingkup: false,
  });
  const [rlSearch, setRlSearch] = useState('');

  const update = (patch: Partial<PotensiFilter>) => onChange({ ...filter, ...patch });
  const toggleSection = (key: SectionKey) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleStatus = (status: PotensiStatus) => {
    const exists = filter.status.includes(status);
    update({
      status: exists
        ? filter.status.filter((s) => s !== status)
        : [...filter.status, status],
    });
  };

  const toggleRuangLingkup = (rl: string) => {
    const target = rl.trim().toLowerCase();
    const exists = filter.ruangLingkup.some((x) => x.trim().toLowerCase() === target);
    update({
      ruangLingkup: exists
        ? filter.ruangLingkup.filter((x) => x.trim().toLowerCase() !== target)
        : [...filter.ruangLingkup, rl],
    });
  };

  const isDefault =
    filter.status.length === 0 &&
    filter.ruangLingkup.length === 0;

  const handleReset = () => {
    if (onResetAll) onResetAll();
    else onChange(getDefaultPotensiFilter());
  };

  const filteredRl = useMemo(() => {
    const q = rlSearch.trim().toLowerCase();
    const list = q
      ? ruangLingkupOptions.filter((r) => r.toLowerCase().includes(q))
      : [...ruangLingkupOptions];
    return list.sort(
      (a, b) =>
        (ruangLingkupCounts[b] ?? 0) - (ruangLingkupCounts[a] ?? 0) ||
        a.localeCompare(b, 'id')
    );
  }, [ruangLingkupOptions, ruangLingkupCounts, rlSearch]);

  const summaryParts: string[] = [];
  if (filter.status.length > 0) summaryParts.push(`${filter.status.length} Status`);
  if (filter.ruangLingkup.length > 0)
    summaryParts.push(`${filter.ruangLingkup.length} Ruang Lingkup`);
  const activeFiltersSummary =
    summaryParts.length > 0 ? summaryParts.join(' · ') : 'Semua data ditampilkan';

  return (
    <aside
      id="potensi-filter-sidebar"
      aria-label="Filter potensi kerja sama"
      className="relative bg-white rounded-2xl border border-sky-100 shadow-xs overflow-hidden"
    >
      <div className="pointer-events-none h-1 w-full bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-500" />

      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs px-4 py-3 border-b border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-800 leading-tight">
                Filter Potensi
              </h2>
              <p className="text-[11px] text-slate-500 truncate">{activeFiltersSummary}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!isDefault && (
              <button
                type="button"
                onClick={handleReset}
                title="Reset filter"
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panel filter"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="divide-y divide-slate-100">
        {/* Status Realisasi */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => toggleSection('status')}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-700 uppercase tracking-wider cursor-pointer"
          >
            <span>Status Realisasi</span>
            {collapsed.status ? (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
          {!collapsed.status && (
            <div className="mt-2.5 space-y-1">
              {STATUS_OPTIONS.map((opt) => {
                const checked = filter.status.includes(opt.value);
                const count = statusCounts[opt.value] ?? 0;
                return (
                  <label
                    key={opt.value}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-sky-50 text-sky-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStatus(opt.value)}
                        className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
                      />
                      <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`} />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                      {count}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Ruang Lingkup */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => toggleSection('ruangLingkup')}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-700 uppercase tracking-wider cursor-pointer"
          >
            <span>Ruang Lingkup</span>
            {collapsed.ruangLingkup ? (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
          {!collapsed.ruangLingkup && (
            <div className="mt-2.5 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rlSearch}
                  onChange={(e) => setRlSearch(e.target.value)}
                  placeholder="Cari ruang lingkup (mis. magang)..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                />
                {rlSearch && (
                  <button
                    type="button"
                    onClick={() => setRlSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px] font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="space-y-1 pr-0.5">
                {filteredRl.length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-2 text-center">
                    Ruang lingkup tidak ditemukan
                  </p>
                ) : (
                  filteredRl.map((rl) => {
                    const checked = filter.ruangLingkup.some(
                      (x) => x.trim().toLowerCase() === rl.trim().toLowerCase()
                    );
                    const count = ruangLingkupCounts[rl] ?? 0;
                    return (
                      <label
                        key={rl}
                        className={`flex items-start justify-between gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-sky-50 text-sky-900 font-semibold'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-start gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRuangLingkup(rl)}
                            className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
                          />
                          <span className="leading-snug break-words">{rl}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0 mt-0.5">
                          {count}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <span className="text-slate-500 font-medium">Menampilkan</span>
        <span className="font-bold text-sky-800 tabular-nums">{resultCount} data</span>
      </div>
    </aside>
  );
}
