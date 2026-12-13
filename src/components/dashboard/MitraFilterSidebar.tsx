'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown, ChevronRight, RotateCcw, Search, SlidersHorizontal, X,
} from 'lucide-react';
import type {
  JoinedMitra,
  MitraFilter,
  MitraStatus,
  StatsWilayah,
} from '@/types';
import {
  getDefaultMitraFilter,
  pruneKabKotaSelection,
} from '@/lib/mitraFilter';

interface MitraFilterSidebarProps {
  filter: MitraFilter;
  onChange: (next: MitraFilter) => void;
  allMitras: JoinedMitra[];
  kategoriOptions: string[];
  provinsiOptions: string[];
  kabKotaOptions: string[];
  negaraOptions: string[];
  yearOptions: number[];
  jurusanOptions: string[];
  wilayahCounts: Record<StatsWilayah, number>;
  kategoriCounts: Record<string, number>;
  provinsiCounts: Record<string, number>;
  kabKotaCounts: Record<string, number>;
  negaraCounts: Record<string, number>;
  statusCounts: Record<MitraStatus, number>;
  yearCounts: Record<number, number>;
  jurusanCounts: Record<string, number>;
  resultCount: number;
  onClose?: () => void;
  onResetAll?: () => void;
}

const WILAYAH_OPTIONS: { value: StatsWilayah; label: string }[] = [
  { value: 'all', label: 'Semua Wilayah' },
  { value: 'NASIONAL', label: 'Nasional (Indonesia)' },
  { value: 'INTERNASIONAL', label: 'Internasional (Luar Negeri)' },
];

const STATUS_OPTIONS: { value: MitraStatus; label: string; dotClass: string }[] = [
  { value: 'Active', label: 'Aktif', dotClass: 'bg-emerald-500' },
  { value: 'Expired', label: 'Berakhir', dotClass: 'bg-rose-500' },
  { value: 'None', label: 'Belum Ada Kerja Sama', dotClass: 'bg-slate-400' },
];

type SectionKey =
  | 'wilayah'
  | 'kategori'
  | 'provinsi'
  | 'kabKota'
  | 'negara'
  | 'status'
  | 'tahun'
  | 'jurusan';

export default function MitraFilterSidebar({
  filter,
  onChange,
  allMitras,
  kategoriOptions,
  provinsiOptions,
  kabKotaOptions,
  negaraOptions,
  yearOptions,
  jurusanOptions,
  wilayahCounts,
  kategoriCounts,
  provinsiCounts,
  kabKotaCounts,
  negaraCounts,
  statusCounts,
  yearCounts,
  jurusanCounts,
  resultCount,
  onClose,
  onResetAll,
}: MitraFilterSidebarProps) {
  const [collapsed, setCollapsed] = useState<Record<SectionKey, boolean>>({
    wilayah: false,
    kategori: false,
    provinsi: false,
    kabKota: false,
    negara: false,
    status: false,
    tahun: false,
    jurusan: true,
  });

  const [showAllKategori, setShowAllKategori] = useState(false);
  const [showAllProvinsi, setShowAllProvinsi] = useState(false);
  const [showAllKabKota, setShowAllKabKota] = useState(false);
  const [showAllNegara, setShowAllNegara] = useState(false);
  const [showAllJurusan, setShowAllJurusan] = useState(false);

  const [provSearch, setProvSearch] = useState('');
  const [kabSearch, setKabSearch] = useState('');
  const [negSearch, setNegSearch] = useState('');

  const update = (patch: Partial<MitraFilter>) => onChange({ ...filter, ...patch });

  const toggleSection = (key: SectionKey) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleMulti = (
    field: 'kategori' | 'negara' | 'jurusan',
    item: string
  ) => {
    const normTarget = item.toUpperCase();
    const list = filter[field];
    const exists = list.some((x) => x.toUpperCase() === normTarget);
    const next = exists ? list.filter((x) => x.toUpperCase() !== normTarget) : [...list, item];
    update({ [field]: next } as Partial<MitraFilter>);
  };

  const toggleProvinsi = (prov: string) => {
    const normTarget = prov.toUpperCase();
    const exists = filter.provinsi.some((p) => p.toUpperCase() === normTarget);
    const nextProv = exists
      ? filter.provinsi.filter((p) => p.toUpperCase() !== normTarget)
      : [...filter.provinsi, prov];
    update({
      provinsi: nextProv,
      kabKota: pruneKabKotaSelection(filter.kabKota, nextProv, allMitras),
    });
  };

  const toggleKabKota = (kab: string) => {
    const normTarget = kab.toUpperCase();
    const exists = filter.kabKota.some((k) => k.toUpperCase() === normTarget);
    const next = exists
      ? filter.kabKota.filter((k) => k.toUpperCase() !== normTarget)
      : [...filter.kabKota, kab];
    update({ kabKota: next });
  };

  const toggleStatus = (status: MitraStatus) => {
    const exists = filter.status.includes(status);
    const next = exists
      ? filter.status.filter((s) => s !== status)
      : [...filter.status, status];
    update({ status: next });
  };

  const toggleYear = (year: number) => {
    const exists = filter.years.includes(year);
    const next = exists
      ? filter.years.filter((y) => y !== year)
      : [...filter.years, year].sort((a, b) => b - a);
    update({ years: next });
  };

  const handleWilayahChange = (wilayah: StatsWilayah) => {
    if (wilayah === 'NASIONAL') {
      update({ wilayah, negara: [] });
    } else if (wilayah === 'INTERNASIONAL') {
      update({ wilayah, provinsi: [], kabKota: [] });
    } else {
      update({ wilayah });
    }
  };

  const defaults = useMemo(() => getDefaultMitraFilter(), []);

  const isDefault =
    filter.wilayah === defaults.wilayah &&
    filter.kategori.length === 0 &&
    filter.subKategori.length === 0 &&
    filter.provinsi.length === 0 &&
    filter.kabKota.length === 0 &&
    filter.negara.length === 0 &&
    filter.status.length === 0 &&
    filter.years.length === defaults.years.length &&
    filter.years.every((y) => defaults.years.includes(y)) &&
    filter.jurusan.length === 0;

  const handleReset = () => {
    if (onResetAll) {
      onResetAll();
    } else {
      onChange(getDefaultMitraFilter());
    }
  };

  const visibleKategori = showAllKategori ? kategoriOptions : kategoriOptions.slice(0, 5);
  const visibleJurusan = showAllJurusan ? jurusanOptions : jurusanOptions.slice(0, 6);

  const filteredProvinsi = useMemo(() => {
    const q = provSearch.trim().toLowerCase();
    return q ? provinsiOptions.filter((p) => p.toLowerCase().includes(q)) : provinsiOptions;
  }, [provinsiOptions, provSearch]);
  const visibleProvinsi =
    provSearch.trim() || showAllProvinsi ? filteredProvinsi : filteredProvinsi.slice(0, 5);

  const filteredKabKota = useMemo(() => {
    const q = kabSearch.trim().toLowerCase();
    return q ? kabKotaOptions.filter((k) => k.toLowerCase().includes(q)) : kabKotaOptions;
  }, [kabKotaOptions, kabSearch]);
  const visibleKabKota =
    kabSearch.trim() || showAllKabKota ? filteredKabKota : filteredKabKota.slice(0, 6);

  const filteredNegara = useMemo(() => {
    const q = negSearch.trim().toLowerCase();
    return q ? negaraOptions.filter((n) => n.toLowerCase().includes(q)) : negaraOptions;
  }, [negaraOptions, negSearch]);
  const visibleNegara =
    negSearch.trim() || showAllNegara ? filteredNegara : filteredNegara.slice(0, 5);

  const activeFiltersSummary = useMemo(() => {
    const parts: string[] = [];
    if (filter.years.length === 1) parts.push(`Tahun ${filter.years[0]}`);
    else if (filter.years.length > 1) parts.push(`${filter.years.length} Tahun`);
    else parts.push('Semua Tahun');

    if (filter.wilayah === 'NASIONAL') parts.push('Nasional');
    else if (filter.wilayah === 'INTERNASIONAL') parts.push('Internasional');
    if (filter.kategori.length > 0) parts.push(`${filter.kategori.length} Kategori`);
    if (filter.subKategori.length > 0) parts.push(`${filter.subKategori.length} Sub Kat.`);
    if (filter.kabKota.length > 0) parts.push(`${filter.kabKota.length} Kab/Kota`);
    else if (filter.provinsi.length > 0) parts.push(`${filter.provinsi.length} Provinsi`);
    if (filter.negara.length > 0) parts.push(`${filter.negara.length} Negara`);
    return parts.join(' · ');
  }, [filter]);

  return (
    <aside
      id="mitra-filter-sidebar"
      aria-label="Filter data mitra"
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
              <h2 className="text-sm font-bold text-slate-800 leading-tight">Filter Mitra</h2>
              <p className="text-[11px] text-slate-500 truncate">{activeFiltersSummary}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={isDefault}
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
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
            {resultCount} mitra
          </span>
        </div>
      </div>

      {/* Facet Sections */}
      <div className="divide-y divide-slate-100">
        {/* 1. Tahun Kerja Sama (tanggal mulai di T_dokumen) */}
        <FacetSection
          title="Tahun Kerja Sama"
          badge={filter.years.length > 0 ? `${filter.years.length}` : undefined}
          collapsed={collapsed.tahun}
          onToggle={() => toggleSection('tahun')}
        >
          {yearOptions.length === 0 ? (
            <p className="text-[11px] text-slate-400">Tidak ada data tahun</p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar pr-0.5">
              {yearOptions.map((y) => {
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
                  onClick={() => update({ years: [] })}
                  className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
                >
                  Tampilkan Semua Tahun
                </button>
              )}
            </div>
          )}
        </FacetSection>

        {/* 2. Wilayah Mitra */}
        <FacetSection
          title="Wilayah Mitra"
          badge={filter.wilayah !== 'all' ? '1' : undefined}
          collapsed={collapsed.wilayah}
          onToggle={() => toggleSection('wilayah')}
        >
          <div className="space-y-1">
            {WILAYAH_OPTIONS.map((opt) => {
              const selected = filter.wilayah === opt.value;
              const count = wilayahCounts[opt.value] ?? 0;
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
                      name="mitra-sidebar-wilayah"
                      checked={selected}
                      onChange={() => handleWilayahChange(opt.value)}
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

        {/* 2. Kategori Mitra */}
        <FacetSection
          title="Kategori Mitra"
          badge={filter.kategori.length > 0 ? `${filter.kategori.length}` : undefined}
          collapsed={collapsed.kategori}
          onToggle={() => toggleSection('kategori')}
        >
          {kategoriOptions.length === 0 ? (
            <p className="text-[11px] text-slate-400">Tidak ada data kategori</p>
          ) : (
            <div className="space-y-1">
              {visibleKategori.map((kat) => {
                const checked = filter.kategori.some((k) => k.toUpperCase() === kat.toUpperCase());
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
                  className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
                >
                  {showAllKategori ? 'Lebih sedikit' : `Lihat semua (+${kategoriOptions.length - 5})`}
                </button>
              )}
            </div>
          )}
        </FacetSection>

        {/* 3A. Provinsi & Kab/Kota (when Nasional or Semua) */}
        {filter.wilayah !== 'INTERNASIONAL' && (
          <>
            <FacetSection
              title="Provinsi (Indonesia)"
              badge={filter.provinsi.length > 0 ? `${filter.provinsi.length}` : undefined}
              collapsed={collapsed.provinsi}
              onToggle={() => toggleSection('provinsi')}
            >
              {provinsiOptions.length === 0 ? (
                <p className="text-[11px] text-slate-400">Tidak ada data provinsi</p>
              ) : (
                <div className="space-y-2">
                  <SearchInputMini
                    value={provSearch}
                    onChange={setProvSearch}
                    placeholder="Cari provinsi..."
                  />
                  {visibleProvinsi.length === 0 ? (
                    <p className="text-[11px] text-slate-400 py-1">Provinsi tidak ditemukan</p>
                  ) : (
                    <div className="space-y-1 max-h-52 overflow-y-auto custom-scrollbar pr-0.5">
                      {visibleProvinsi.map((prov) => {
                        const checked = filter.provinsi.some((p) => p.toUpperCase() === prov.toUpperCase());
                        const count = provinsiCounts[prov.toUpperCase()] ?? 0;
                        return (
                          <CheckboxRow
                            key={prov}
                            label={prov}
                            count={count}
                            checked={checked}
                            onChange={() => toggleProvinsi(prov)}
                          />
                        );
                      })}
                    </div>
                  )}
                  {!provSearch.trim() && filteredProvinsi.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllProvinsi((v) => !v)}
                      className="text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
                    >
                      {showAllProvinsi ? 'Lebih sedikit' : `Lihat semua (+${filteredProvinsi.length - 5})`}
                    </button>
                  )}
                </div>
              )}
            </FacetSection>

            <FacetSection
              title={
                filter.provinsi.length
                  ? `Kabupaten / Kota (${filter.provinsi.length} prov.)`
                  : 'Kabupaten / Kota'
              }
              badge={filter.kabKota.length > 0 ? `${filter.kabKota.length}` : undefined}
              collapsed={collapsed.kabKota}
              onToggle={() => toggleSection('kabKota')}
            >
              {kabKotaOptions.length === 0 ? (
                <p className="text-[11px] text-slate-400">Tidak ada data kabupaten/kota</p>
              ) : (
                <div className="space-y-2">
                  <SearchInputMini
                    value={kabSearch}
                    onChange={setKabSearch}
                    placeholder="Cari kab/kota..."
                  />
                  {visibleKabKota.length === 0 ? (
                    <p className="text-[11px] text-slate-400 py-1">Kab/kota tidak ditemukan</p>
                  ) : (
                    <div className="space-y-1 max-h-56 overflow-y-auto custom-scrollbar pr-0.5">
                      {visibleKabKota.map((kab) => {
                        const checked = filter.kabKota.some((k) => k.toUpperCase() === kab.toUpperCase());
                        const count = kabKotaCounts[kab.toUpperCase()] ?? 0;
                        return (
                          <CheckboxRow
                            key={kab}
                            label={kab}
                            count={count}
                            checked={checked}
                            onChange={() => toggleKabKota(kab)}
                          />
                        );
                      })}
                    </div>
                  )}
                  {!kabSearch.trim() && filteredKabKota.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllKabKota((v) => !v)}
                      className="text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
                    >
                      {showAllKabKota ? 'Lebih sedikit' : `Lihat semua (+${filteredKabKota.length - 6})`}
                    </button>
                  )}
                </div>
              )}
            </FacetSection>
          </>
        )}

        {/* 3B. Negara (when Internasional or Semua) */}
        {filter.wilayah !== 'NASIONAL' && (
          <FacetSection
            title="Negara (Luar Indonesia)"
            badge={filter.negara.length > 0 ? `${filter.negara.length}` : undefined}
            collapsed={collapsed.negara}
            onToggle={() => toggleSection('negara')}
          >
            {negaraOptions.length === 0 ? (
              <p className="text-[11px] text-slate-400">Tidak ada data negara luar negeri</p>
            ) : (
              <div className="space-y-2">
                <SearchInputMini
                  value={negSearch}
                  onChange={setNegSearch}
                  placeholder="Cari negara..."
                />
                {visibleNegara.length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-1">Negara tidak ditemukan</p>
                ) : (
                  <div className="space-y-1 max-h-52 overflow-y-auto custom-scrollbar pr-0.5">
                    {visibleNegara.map((neg) => {
                      const checked = filter.negara.some((n) => n.toUpperCase() === neg.toUpperCase());
                      const count = negaraCounts[neg.toUpperCase()] ?? 0;
                      return (
                        <CheckboxRow
                          key={neg}
                          label={neg}
                          count={count}
                          checked={checked}
                          onChange={() => toggleMulti('negara', neg)}
                        />
                      );
                    })}
                  </div>
                )}
                {!negSearch.trim() && filteredNegara.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllNegara((v) => !v)}
                    className="text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
                  >
                    {showAllNegara ? 'Lebih sedikit' : `Lihat semua (+${filteredNegara.length - 5})`}
                  </button>
                )}
              </div>
            )}
          </FacetSection>
        )}

        {/* 4. Status Kerja Sama */}
        <FacetSection
          title="Status Kerja Sama"
          badge={filter.status.length > 0 ? `${filter.status.length}` : undefined}
          collapsed={collapsed.status}
          onToggle={() => toggleSection('status')}
        >
          <div className="space-y-1">
            {STATUS_OPTIONS.map((opt) => {
              const checked = filter.status.includes(opt.value);
              const count = statusCounts[opt.value] ?? 0;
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

        {/* 5. Jurusan Terkait */}
        <FacetSection
          title="Jurusan Terkait"
          badge={filter.jurusan.length > 0 ? `${filter.jurusan.length}` : undefined}
          collapsed={collapsed.jurusan}
          onToggle={() => toggleSection('jurusan')}
        >
          {jurusanOptions.length === 0 ? (
            <p className="text-[11px] text-slate-400">Tidak ada data jurusan</p>
          ) : (
            <div className="space-y-1">
              {visibleJurusan.map((jur) => {
                const checked = filter.jurusan.some((j) => j.toUpperCase() === jur.toUpperCase());
                const count = jurusanCounts[jur.toUpperCase()] ?? 0;
                return (
                  <CheckboxRow
                    key={jur}
                    label={jur}
                    count={count}
                    checked={checked}
                    onChange={() => toggleMulti('jurusan', jur)}
                  />
                );
              })}
              {jurusanOptions.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllJurusan((v) => !v)}
                  className="mt-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
                >
                  {showAllJurusan ? 'Lebih sedikit' : `Lihat semua (+${jurusanOptions.length - 6})`}
                </button>
              )}
            </div>
          )}
        </FacetSection>
      </div>
    </aside>
  );
}

function SearchInputMini({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-8 pr-6 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs text-slate-700 placeholder-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px] cursor-pointer"
          aria-label="Hapus pencarian"
        >
          ✕
        </button>
      )}
    </div>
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
        className="w-full flex items-center justify-between gap-2 text-left group cursor-pointer"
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
  count,
  checked,
  dotClass,
  onChange,
}: {
  label: string;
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
      title={label}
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
