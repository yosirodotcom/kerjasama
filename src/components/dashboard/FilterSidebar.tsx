'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown, ChevronRight, RotateCcw, Search, SlidersHorizontal, X,
} from 'lucide-react';
import type {
  DatasetViewMode,
  ProdiGroup,
  StatsFilter,
  StatsKeuangan,
  StatsPeriodMode,
  StatsStatus,
  StatsWilayah,
} from '@/types';
import {
  STATS_MIN_YEAR,
  getDefaultStatsFilter,
  getPeriodLabel,
  getYearOptions,
  pruneProdiSelection,
  todayIso,
} from '@/lib/statsFilter';

interface FilterSidebarProps {
  viewMode: DatasetViewMode;
  filter: StatsFilter;
  onChange: (next: StatsFilter) => void;
  jurusanOptions: string[];
  prodiGroups: ProdiGroup[];
  jurusanProdiMap?: Record<string, string[]>;
  jenisDokumenOptions: string[];
  kategoriOptions: string[];
  ikuOptions: string[];
  yearCounts: Record<number, number>;
  wilayahCounts: { all: number; NASIONAL: number; INTERNASIONAL: number };
  jenisDokumenCounts: Record<string, number>;
  kategoriCounts: Record<string, number>;
  ikuCounts: Record<string, number>;
  keuanganCounts: Record<StatsKeuangan, number>;
  statusCounts: { Active: number; Expired: number };
  jurusanCounts: Record<string, number>;
  prodiCounts: Record<string, number>;
  resultCount: number;
  /** Optional close handler used inside the mobile slide-over drawer. */
  onClose?: () => void;
  /** Optional reset handler to also clear table search / column filters. */
  onResetAll?: () => void;
}

const PERIOD_OPTIONS: { value: StatsPeriodMode; label: string; title: string }[] = [
  { value: 'year', label: 'Setahun', title: 'Januari – Desember' },
  { value: 'Q1', label: 'Q1', title: 'Januari – Maret' },
  { value: 'Q2', label: 'Q2', title: 'April – Juni' },
  { value: 'Q3', label: 'Q3', title: 'Juli – September' },
  { value: 'Q4', label: 'Q4', title: 'Oktober – Desember' },
  { value: 'range', label: 'Rentang', title: 'Pilih rentang tanggal manual' },
];

const WILAYAH_OPTIONS: { value: StatsWilayah; label: string }[] = [
  { value: 'all', label: 'Semua Wilayah' },
  { value: 'NASIONAL', label: 'Nasional' },
  { value: 'INTERNASIONAL', label: 'Internasional' },
];

const KEUANGAN_OPTIONS: { value: StatsKeuangan; label: string; dotClass: string }[] = [
  { value: 'alokasi_anggaran', label: 'Alokasi Anggaran', dotClass: 'bg-orange-500' },
  { value: 'income_generate', label: 'Income Generate', dotClass: 'bg-emerald-500' },
];

type SectionKey =
  | 'tahun'
  | 'periode'
  | 'wilayah'
  | 'jenis'
  | 'kategori'
  | 'iku'
  | 'keuangan'
  | 'status'
  | 'jurusan'
  | 'prodi';

export default function FilterSidebar({
  viewMode,
  filter,
  onChange,
  jurusanOptions,
  prodiGroups,
  jurusanProdiMap,
  jenisDokumenOptions,
  kategoriOptions,
  ikuOptions,
  yearCounts,
  wilayahCounts,
  jenisDokumenCounts,
  kategoriCounts,
  ikuCounts,
  keuanganCounts,
  statusCounts,
  jurusanCounts,
  prodiCounts,
  resultCount,
  onClose,
  onResetAll,
}: FilterSidebarProps) {
  const years = useMemo(() => getYearOptions(), []);
  const defaults = useMemo(() => getDefaultStatsFilter(), []);
  const today = todayIso();
  const minDate = `${STATS_MIN_YEAR}-01-01`;

  const [collapsed, setCollapsed] = useState<Record<SectionKey, boolean>>({
    tahun: false,
    periode: false,
    wilayah: false,
    jenis: false,
    kategori: false,
    iku: false,
    keuangan: false,
    status: false,
    jurusan: false,
    prodi: false,
  });

  const [showAllJenis, setShowAllJenis] = useState(false);
  const [showAllKategori, setShowAllKategori] = useState(false);
  const [showAllIku, setShowAllIku] = useState(false);
  const [showAllJurusan, setShowAllJurusan] = useState(false);
  const [showAllProdi, setShowAllProdi] = useState(false);
  const [prodiSearch, setProdiSearch] = useState('');

  const update = (patch: Partial<StatsFilter>) => onChange({ ...filter, ...patch });

  const isSingleYear = filter.years.length === 1;

  const toggleSection = (key: SectionKey) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleYear = (year: number) => {
    const exists = filter.years.includes(year);
    const nextYears = exists
      ? filter.years.filter((y) => y !== year)
      : [...filter.years, year].sort((a, b) => b - a);
    const nextPeriod =
      nextYears.length !== 1 && filter.period !== 'range' ? 'year' : filter.period;
    update({ years: nextYears, period: nextPeriod });
  };

  const handlePeriod = (period: StatsPeriodMode) => {
    if (period === 'range' && filter.period !== 'range') {
      const sorted = filter.years.length ? [...filter.years].sort((a, b) => a - b) : [STATS_MIN_YEAR, years[0]];
      const startYear = sorted[0];
      const endYear = sorted[sorted.length - 1];
      const yearEnd = `${endYear}-12-31`;
      update({ period, dateFrom: `${startYear}-01-01`, dateTo: yearEnd < today ? yearEnd : today });
      return;
    }
    update({ period });
  };

  const toggleMulti = (field: 'jenisDokumen' | 'kategori' | 'iku', item: string) => {
    const normTarget = item.toUpperCase();
    const list = filter[field];
    const exists = list.some((x) => x.toUpperCase() === normTarget);
    const next = exists ? list.filter((x) => x.toUpperCase() !== normTarget) : [...list, item];
    update({ [field]: next } as Partial<StatsFilter>);
  };

  const toggleStatus = (status: StatsStatus) => {
    const exists = filter.status.includes(status);
    const next = exists
      ? filter.status.filter((s) => s !== status)
      : [...filter.status, status];
    update({ status: next });
  };

  const toggleKeuangan = (keuangan: StatsKeuangan) => {
    const exists = filter.keuangan.includes(keuangan);
    const next = exists
      ? filter.keuangan.filter((k) => k !== keuangan)
      : [...filter.keuangan, keuangan];
    update({ keuangan: next });
  };

  const toggleJurusan = (jurusan: string) => {
    const exists = filter.jurusan.includes(jurusan);
    const nextJurusan = exists
      ? filter.jurusan.filter((j) => j !== jurusan)
      : [...filter.jurusan, jurusan];
    update({
      jurusan: nextJurusan,
      prodi: pruneProdiSelection(filter.prodi, nextJurusan, jurusanProdiMap),
    });
  };

  const toggleProdi = (prodi: string) => {
    const exists = filter.prodi.includes(prodi);
    const next = exists
      ? filter.prodi.filter((p) => p !== prodi)
      : [...filter.prodi, prodi];
    update({ prodi: next });
  };

  const isDefault =
    filter.years.length === defaults.years.length &&
    filter.years.every((y) => defaults.years.includes(y)) &&
    filter.period === defaults.period &&
    filter.wilayah === defaults.wilayah &&
    filter.jenisDokumen.length === 0 &&
    filter.kategori.length === 0 &&
    filter.iku.length === 0 &&
    filter.keuangan.length === 0 &&
    filter.status.length === 0 &&
    filter.jurusan.length === 0 &&
    filter.prodi.length === 0;

  const handleReset = () => {
    if (onResetAll) {
      onResetAll();
    } else {
      onChange(getDefaultStatsFilter());
    }
  };

  const statusOptions: { value: StatsStatus; label: string; dotClass: string }[] = [
    { value: 'Active', label: 'Aktif', dotClass: 'bg-emerald-500' },
    {
      value: 'Expired',
      label: viewMode === 'kegiatan' ? 'Selesai' : 'Kedaluwarsa',
      dotClass: 'bg-rose-500',
    },
  ];

  // Truncated / filtered option lists
  const visibleJenis = showAllJenis ? jenisDokumenOptions : jenisDokumenOptions.slice(0, 5);
  const visibleKategori = showAllKategori ? kategoriOptions : kategoriOptions.slice(0, 5);
  const visibleIku = showAllIku ? ikuOptions : ikuOptions.slice(0, 5);
  const visibleJurusan = showAllJurusan ? jurusanOptions : jurusanOptions.slice(0, 6);

  const flatProdiItems = useMemo(() => {
    const q = prodiSearch.trim().toLowerCase();
    const list: { jurusan: string; prodi: string }[] = [];
    prodiGroups.forEach((g) => {
      g.prodi.forEach((p) => {
        if (!q || p.toLowerCase().includes(q) || g.jurusan.toLowerCase().includes(q)) {
          list.push({ jurusan: g.jurusan, prodi: p });
        }
      });
    });
    return list;
  }, [prodiGroups, prodiSearch]);

  const isSearchingProdi = prodiSearch.trim().length > 0;
  const visibleProdiItems =
    isSearchingProdi || showAllProdi ? flatProdiItems : flatProdiItems.slice(0, 6);

  return (
    <aside
      id="filter-sidebar"
      aria-label={viewMode === 'kegiatan' ? 'Filter data kerja sama' : 'Filter dokumen kerja sama'}
      className="relative bg-white rounded-2xl border border-sky-100 shadow-xs overflow-hidden"
    >
      {/* Top SDGs gradient accent */}
      <div className="pointer-events-none h-1 w-full bg-gradient-to-r from-sky-500 via-teal-400 to-orange-400" />

      {/* Sticky Sidebar Header */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs px-4 py-3 border-b border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-800 leading-tight">Filter</h2>
              <p className="text-[11px] text-slate-500 truncate">{getPeriodLabel(filter)}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id="stats-filter-reset"
              type="button"
              disabled={isDefault}
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-40"
              title="Reset semua filter ke default"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Tutup panel filter"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px]">
          <span className="text-slate-500 font-medium">Menampilkan hasil</span>
          <span className="inline-flex items-center rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 font-bold text-orange-700">
            {resultCount} {viewMode === 'kegiatan' ? 'kerja sama' : 'dokumen'}
          </span>
        </div>
      </div>

      {/* Vertically stacked Amazon-style facet sections */}
      <div className="divide-y divide-slate-100">
        {/* 1. Tahun */}
        <FacetSection
          title="Tahun Mulai"
          badge={filter.years.length > 0 ? `${filter.years.length}` : undefined}
          collapsed={collapsed.tahun}
          onToggle={() => toggleSection('tahun')}
        >
          {filter.period === 'range' && (
            <p className="mb-2 text-[11px] text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-2 py-1">
              Nonaktif saat mode Rentang Tanggal aktif.
            </p>
          )}
          <div className={`space-y-1 ${filter.period === 'range' ? 'opacity-45 pointer-events-none' : ''}`}>
            {years.map((y) => {
              const checked = filter.years.includes(y);
              const count = yearCounts[y] ?? 0;
              return (
                <CheckboxRow
                  key={y}
                  label={String(y)}
                  count={count}
                  checked={checked}
                  onChange={() => toggleYear(y)}
                />
              );
            })}
            {filter.years.length > 0 && (
              <button
                type="button"
                onClick={() => update({ years: [], period: filter.period === 'range' ? 'range' : 'year' })}
                className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline"
              >
                Tampilkan Semua Tahun
              </button>
            )}
          </div>
        </FacetSection>

        {/* 2. Periode */}
        <FacetSection
          title="Periode"
          collapsed={collapsed.periode}
          onToggle={() => toggleSection('periode')}
        >
          <div className="grid grid-cols-3 gap-1.5">
            {PERIOD_OPTIONS.map((opt) => {
              const isQuarter = ['Q1', 'Q2', 'Q3', 'Q4'].includes(opt.value);
              const disabled = isQuarter && !isSingleYear;
              const active = filter.period === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => handlePeriod(opt.value)}
                  title={disabled ? 'Pilih tepat 1 tahun untuk filter kuartal' : opt.title}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all text-center ${
                    active
                      ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                      : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
                  } disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-slate-50/70 disabled:hover:border-slate-200`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {!isSingleYear && filter.period !== 'range' && (
            <p className="mt-1.5 text-[10px] text-slate-400">
              Pilih tepat 1 tahun untuk mengaktifkan Q1–Q4.
            </p>
          )}

          {filter.period === 'range' && (
            <div className="mt-2.5 space-y-2 rounded-xl border border-dashed border-sky-200 bg-sky-50/50 p-2.5">
              <div>
                <label htmlFor="sidebar-date-from" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Dari Tanggal
                </label>
                <input
                  id="sidebar-date-from"
                  type="date"
                  value={filter.dateFrom}
                  min={minDate}
                  max={filter.dateTo || today}
                  onChange={(e) => update({ dateFrom: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
              <div>
                <label htmlFor="sidebar-date-to" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Sampai Tanggal
                </label>
                <input
                  id="sidebar-date-to"
                  type="date"
                  value={filter.dateTo}
                  min={filter.dateFrom || minDate}
                  max={today}
                  onChange={(e) => update({ dateTo: e.target.value })}
                  className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>
          )}
        </FacetSection>

        {/* 3. Wilayah */}
        <FacetSection
          title="Wilayah Kerja Sama"
          badge={filter.wilayah !== 'all' ? '1' : undefined}
          collapsed={collapsed.wilayah}
          onToggle={() => toggleSection('wilayah')}
        >
          <div className="space-y-1">
            {WILAYAH_OPTIONS.map((opt) => {
              const selected = filter.wilayah === opt.value;
              const count = wilayahCounts[opt.value];
              return (
                <label
                  key={opt.value}
                  className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg cursor-pointer transition-colors text-xs ${
                    selected ? 'bg-sky-50 text-sky-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="radio"
                      name="sidebar-wilayah"
                      checked={selected}
                      onChange={() => update({ wilayah: opt.value })}
                      className="w-3.5 h-3.5 border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
                    />
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
                    {count}
                  </span>
                </label>
              );
            })}
          </div>
        </FacetSection>

        {/* 4. Mode-specific facets */}
        {viewMode === 'dokumen' ? (
          <FacetSection
            title="Jenis Dokumen"
            badge={filter.jenisDokumen.length > 0 ? `${filter.jenisDokumen.length}` : undefined}
            collapsed={collapsed.jenis}
            onToggle={() => toggleSection('jenis')}
          >
            {jenisDokumenOptions.length === 0 ? (
              <p className="text-[11px] text-slate-400">Tidak ada data jenis dokumen</p>
            ) : (
              <div className="space-y-1">
                {visibleJenis.map((jenis) => {
                  const checked = filter.jenisDokumen.some(
                    (j) => j.toUpperCase() === jenis.toUpperCase()
                  );
                  const count = jenisDokumenCounts[jenis.toUpperCase()] ?? 0;
                  return (
                    <CheckboxRow
                      key={jenis}
                      label={jenis}
                      count={count}
                      checked={checked}
                      onChange={() => toggleMulti('jenisDokumen', jenis)}
                    />
                  );
                })}
                {jenisDokumenOptions.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllJenis((v) => !v)}
                    className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline"
                  >
                    {showAllJenis
                      ? 'Lebih sedikit'
                      : `Lihat semua (+${jenisDokumenOptions.length - 5})`}
                  </button>
                )}
              </div>
            )}
          </FacetSection>
        ) : (
          <>
            <FacetSection
              title="Kategori / Ruang Lingkup"
              badge={filter.kategori.length > 0 ? `${filter.kategori.length}` : undefined}
              collapsed={collapsed.kategori}
              onToggle={() => toggleSection('kategori')}
            >
              {kategoriOptions.length === 0 ? (
                <p className="text-[11px] text-slate-400">Tidak ada data kategori</p>
              ) : (
                <div className="space-y-1">
                  {visibleKategori.map((kat) => {
                    const checked = filter.kategori.some(
                      (k) => k.toUpperCase() === kat.toUpperCase()
                    );
                    const count = kategoriCounts[kat.toUpperCase()] ?? 0;
                    return (
                      <CheckboxRow
                        key={kat}
                        label={kat}
                        count={count}
                        checked={checked}
                        onChange={() => toggleMulti('kategori', kat)}
                      />
                    );
                  })}
                  {kategoriOptions.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllKategori((v) => !v)}
                      className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline"
                    >
                      {showAllKategori
                        ? 'Lebih sedikit'
                        : `Lihat semua (+${kategoriOptions.length - 5})`}
                    </button>
                  )}
                </div>
              )}
            </FacetSection>

            <FacetSection
              title="Dukungan IKU"
              badge={filter.iku.length > 0 ? `${filter.iku.length}` : undefined}
              collapsed={collapsed.iku}
              onToggle={() => toggleSection('iku')}
            >
              {ikuOptions.length === 0 ? (
                <p className="text-[11px] text-slate-400">Tidak ada data IKU</p>
              ) : (
                <div className="space-y-1">
                  {visibleIku.map((iku) => {
                    const checked = filter.iku.some(
                      (i) => i.toUpperCase() === iku.toUpperCase()
                    );
                    const count = ikuCounts[iku.toUpperCase()] ?? 0;
                    return (
                      <CheckboxRow
                        key={iku}
                        label={iku}
                        count={count}
                        checked={checked}
                        onChange={() => toggleMulti('iku', iku)}
                      />
                    );
                  })}
                  {ikuOptions.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllIku((v) => !v)}
                      className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline"
                    >
                      {showAllIku
                        ? 'Lebih sedikit'
                        : `Lihat semua (+${ikuOptions.length - 5})`}
                    </button>
                  )}
                </div>
              )}
            </FacetSection>
          </>
        )}

        {/* 5. Pendanaan / Keuangan */}
        <FacetSection
          title="Pendanaan / Keuangan"
          badge={filter.keuangan.length > 0 ? `${filter.keuangan.length}` : undefined}
          collapsed={collapsed.keuangan}
          onToggle={() => toggleSection('keuangan')}
        >
          <div className="space-y-1">
            {KEUANGAN_OPTIONS.map((opt) => {
              const checked = filter.keuangan.includes(opt.value);
              const count = keuanganCounts[opt.value];
              return (
                <CheckboxRow
                  key={opt.value}
                  label={opt.label}
                  count={count}
                  checked={checked}
                  dotClass={opt.dotClass}
                  onChange={() => toggleKeuangan(opt.value)}
                />
              );
            })}
          </div>
        </FacetSection>

        {/* 6. Status */}
        <FacetSection
          title={viewMode === 'kegiatan' ? 'Status Kerja Sama' : 'Status Dokumen'}
          badge={filter.status.length > 0 ? `${filter.status.length}` : undefined}
          collapsed={collapsed.status}
          onToggle={() => toggleSection('status')}
        >
          <div className="space-y-1">
            {statusOptions.map((opt) => {
              const checked = filter.status.includes(opt.value);
              const count = statusCounts[opt.value];
              return (
                <CheckboxRow
                  key={opt.value}
                  label={opt.label}
                  count={count}
                  checked={checked}
                  dotClass={opt.dotClass}
                  onChange={() => toggleStatus(opt.value)}
                />
              );
            })}
          </div>
        </FacetSection>

        {/* 6. Jurusan */}
        <FacetSection
          title="Jurusan"
          badge={filter.jurusan.length > 0 ? `${filter.jurusan.length}` : undefined}
          collapsed={collapsed.jurusan}
          onToggle={() => toggleSection('jurusan')}
        >
          {jurusanOptions.length === 0 ? (
            <p className="text-[11px] text-slate-400">Tidak ada data jurusan</p>
          ) : (
            <div className="space-y-1">
              {visibleJurusan.map((jur) => {
                const checked = filter.jurusan.includes(jur);
                const count = jurusanCounts[jur.toUpperCase()] ?? 0;
                return (
                  <CheckboxRow
                    key={jur}
                    label={jur}
                    count={count}
                    checked={checked}
                    onChange={() => toggleJurusan(jur)}
                  />
                );
              })}
              {jurusanOptions.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllJurusan((v) => !v)}
                  className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline"
                >
                  {showAllJurusan
                    ? 'Lebih sedikit'
                    : `Lihat semua (+${jurusanOptions.length - 6})`}
                </button>
              )}
            </div>
          )}
        </FacetSection>

        {/* 7. Program Studi */}
        <FacetSection
          title={filter.jurusan.length ? `Program Studi (${filter.jurusan.length} jur.)` : 'Program Studi'}
          badge={filter.prodi.length > 0 ? `${filter.prodi.length}` : undefined}
          collapsed={collapsed.prodi}
          onToggle={() => toggleSection('prodi')}
        >
          {prodiGroups.length === 0 ? (
            <p className="text-[11px] text-slate-400">Tidak ada data program studi</p>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={prodiSearch}
                  onChange={(e) => setProdiSearch(e.target.value)}
                  placeholder="Cari prodi..."
                  className="w-full pl-8 pr-6 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs text-slate-700 placeholder-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/15"
                />
                {prodiSearch && (
                  <button
                    type="button"
                    onClick={() => setProdiSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px]"
                    aria-label="Hapus pencarian prodi"
                  >
                    ✕
                  </button>
                )}
              </div>

              {visibleProdiItems.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-1">Prodi tidak ditemukan</p>
              ) : (
                <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar pr-0.5">
                  {visibleProdiItems.map((item) => {
                    const checked = filter.prodi.includes(item.prodi);
                    const count = prodiCounts[item.prodi.toUpperCase()] ?? 0;
                    return (
                      <CheckboxRow
                        key={`${item.jurusan}::${item.prodi}`}
                        label={item.prodi}
                        subLabel={filter.jurusan.length !== 1 ? item.jurusan : undefined}
                        count={count}
                        checked={checked}
                        onChange={() => toggleProdi(item.prodi)}
                      />
                    );
                  })}
                </div>
              )}

              {!isSearchingProdi && flatProdiItems.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllProdi((v) => !v)}
                  className="text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline"
                >
                  {showAllProdi
                    ? 'Lebih sedikit'
                    : `Lihat semua (+${flatProdiItems.length - 6})`}
                </button>
              )}
            </div>
          )}
        </FacetSection>
      </div>
    </aside>
  );
}

function FacetSection({
  title,
  badge,
  collapsed,
  onToggle,
  children,
}: {
  title: string;
  badge?: string;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="px-4 py-3">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 text-left group"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-bold text-slate-800 group-hover:text-sky-700 transition-colors truncate">
            {title}
          </span>
          {badge && (
            <span className="inline-flex items-center justify-center rounded-full bg-sky-100 text-sky-700 px-1.5 py-0.2 text-[10px] font-bold">
              {badge}
            </span>
          )}
        </div>
        {collapsed ? (
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        )}
      </button>
      {!collapsed && <div className="mt-2">{children}</div>}
    </section>
  );
}

function CheckboxRow({
  label,
  subLabel,
  count,
  checked,
  dotClass,
  onChange,
}: {
  label: string;
  subLabel?: string;
  count: number;
  checked: boolean;
  dotClass?: string;
  onChange: () => void;
}) {
  return (
    <label
      className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg cursor-pointer transition-colors text-xs ${
        checked ? 'bg-sky-50 text-sky-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
      }`}
      title={subLabel ? `${label} (${subLabel})` : label}
    >
      <span className="flex items-center gap-2 min-w-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="w-3.5 h-3.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
        />
        {dotClass && <span className={`w-2 h-2 rounded-full ${dotClass} shrink-0`} />}
        <span className="truncate">{label}</span>
      </span>
      <span className="text-[11px] font-medium text-slate-400 tabular-nums shrink-0">
        {count}
      </span>
    </label>
  );
}
