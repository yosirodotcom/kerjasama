'use client';

import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  DatasetViewMode,
  JoinedDokumen,
  JoinedKegiatan,
  MitraInfo,
  PengajuanSummary,
  StatsFilter,
  ZipDownloadState,
} from '@/types';
import {
  Search, Download,
  FolderDown,
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight, FilterX, SlidersHorizontal,
} from 'lucide-react';
import HeaderBanner from './dashboard/HeaderBanner';
import StatsOverview from './dashboard/StatsOverview';
import FilterSidebar from './dashboard/FilterSidebar';
import ZipProgressModal from './ui/ZipProgressModal';
import MitraDetailModal from './tables/MitraDetailModal';
import KegiatanDetailModal from './tables/KegiatanDetailModal';
import DokumenDetailModal from './tables/DokumenDetailModal';
import MainCooperationTable, { DOKUMEN_COLUMNS, KEGIATAN_COLUMNS } from './tables/MainCooperationTable';
import { checkStatus, parseDateForSort, formatDisplayDate } from '@/lib/dateUtils';
import { getCellValue } from '@/lib/tableUtils';
import { exportToExcel } from '@/lib/exportExcel';
import { downloadDocumentsAsZip } from '@/lib/zipDownload';
import {
  getDefaultStatsFilter,
  applyStatsFilter,
  applyPreviousStatsFilter,
  filterPengajuan,
  getJurusanOptions,
  getProdiGroups,
  getJenisDokumenOptions,
  getKategoriOptions,
  getIkuOptions,
  applyAttributeFilters,
  countByMultiField,
  countByYear,
  countByWilayah,
  countByJenisDokumen,
  countByKategori,
  countByIku,
  countByStatus,
  getPeriodLabel,
  getComparisonLabel,
  getTrendSeries,
} from '@/lib/statsFilter';

interface DataTableProps {
  data: JoinedDokumen[];
  activities?: JoinedKegiatan[];
  pengajuan?: PengajuanSummary[];
  jurusanProdiMap?: Record<string, string[]>;
}

const getDefaultVisibleCols = (mode: DatasetViewMode) =>
  new Set(
    (mode === 'kegiatan' ? KEGIATAN_COLUMNS : DOKUMEN_COLUMNS)
      .filter(c => c.defaultVisible)
      .map(c => c.key)
  );

export default function DataTable({ data, activities = [], pengajuan = [], jurusanProdiMap }: DataTableProps) {
  const [viewMode, setViewMode] = useState<DatasetViewMode>('kegiatan');
  const [globalSearch, setGlobalSearch] = useState('');
  const [visibleCols, setVisibleCols] = useState<Set<string>>(() => getDefaultVisibleCols('kegiatan'));
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' }>({
    key: 'tanggal_mulai',
    direction: 'desc',
  });
  const [colFilters, setColFilters] = useState<Record<string, string>>({});
  const [selectedMitra, setSelectedMitra] = useState<MitraInfo | null>(null);
  const [selectedKegiatan, setSelectedKegiatan] = useState<(JoinedKegiatan & { status: string }) | null>(null);
  const [selectedDokumen, setSelectedDokumen] = useState<(JoinedDokumen & { status: string }) | null>(null);

  // Dashboard & Filter states
  const [showStats, setShowStats] = useState(true);
  const [showDesktopSidebar, setShowDesktopSidebar] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [statsFilter, setStatsFilter] = useState<StatsFilter>(getDefaultStatsFilter);

  // ZIP Download State
  const [zipState, setZipState] = useState<ZipDownloadState>({
    isOpen: false,
    total: 0,
    current: 0,
    currentName: '',
    stage: 'preparing',
    successCount: 0,
    failedCount: 0,
  });

  const abortControllerRef = React.useRef<AbortController | null>(null);

  const handleCancelZip = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setZipState(prev => ({
      ...prev,
      isOpen: false,
      stage: 'error',
      errorMessage: 'Pengunduhan dibatalkan.',
    }));
  };

  const activeColumns = viewMode === 'kegiatan' ? KEGIATAN_COLUMNS : DOKUMEN_COLUMNS;

  const handleChangeViewMode = (mode: DatasetViewMode) => {
    if (mode === viewMode) return;
    setViewMode(mode);
    setVisibleCols(getDefaultVisibleCols(mode));
    setSortConfig({
      key: mode === 'kegiatan' ? 'tanggal_mulai' : 'tanggal_penetapan',
      direction: 'desc',
    });
    setGlobalSearch('');
    setColFilters({});
    setStatsFilter(getDefaultStatsFilter());
    setCurrentPage(1);
    setMobileFilterOpen(false);
    setSelectedKegiatan(null);
  };

  const toggleCol = (key: string) => {
    const next = new Set(visibleCols);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setVisibleCols(next);
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const activeRawData = useMemo<(JoinedDokumen | JoinedKegiatan)[]>(
    () => (viewMode === 'kegiatan' ? activities : data),
    [viewMode, activities, data]
  );

  const enrichedData = useMemo(() => {
    return activeRawData.map((row, idx) => ({
      ...row,
      no: idx + 1,
      status: checkStatus(row.tanggal_berakhir),
    }));
  }, [activeRawData]);

  const jenisDokumenOptions = useMemo(() => getJenisDokumenOptions(activeRawData), [activeRawData]);
  const kategoriOptions = useMemo(() => getKategoriOptions(activeRawData), [activeRawData]);
  const ikuOptions = useMemo(() => getIkuOptions(activeRawData), [activeRawData]);
  const jurusanOptions = useMemo(
    () => getJurusanOptions(activeRawData, jurusanProdiMap),
    [activeRawData, jurusanProdiMap]
  );
  const prodiGroups = useMemo(
    () => getProdiGroups(activeRawData, statsFilter.jurusan, jurusanProdiMap),
    [activeRawData, statsFilter.jurusan, jurusanProdiMap]
  );

  // Contextual counts per facet
  const yearCounts = useMemo(
    () => countByYear(applyAttributeFilters(enrichedData, statsFilter, jurusanProdiMap)),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const wilayahCounts = useMemo(
    () => countByWilayah(applyStatsFilter(enrichedData, { ...statsFilter, wilayah: 'all' }, jurusanProdiMap)),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const jenisDokumenCounts = useMemo(
    () => countByJenisDokumen(applyStatsFilter(enrichedData, { ...statsFilter, jenisDokumen: [] }, jurusanProdiMap)),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const kategoriCounts = useMemo(
    () => countByKategori(applyStatsFilter(enrichedData, { ...statsFilter, kategori: [] }, jurusanProdiMap)),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const ikuCounts = useMemo(
    () => countByIku(applyStatsFilter(enrichedData, { ...statsFilter, iku: [] }, jurusanProdiMap)),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const statusCounts = useMemo(
    () => countByStatus(applyStatsFilter(enrichedData, { ...statsFilter, status: [] }, jurusanProdiMap)),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const unitOptionBase = useMemo(
    () => applyStatsFilter(enrichedData, { ...statsFilter, jurusan: [], prodi: [] }, jurusanProdiMap),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const jurusanCounts = useMemo(() => countByMultiField(unitOptionBase, 'jurusan'), [unitOptionBase]);
  const prodiCounts = useMemo(() => countByMultiField(unitOptionBase, 'prodi'), [unitOptionBase]);

  const statsData = useMemo(
    () => applyStatsFilter(enrichedData, statsFilter, jurusanProdiMap),
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const filteredPengajuan = useMemo(
    () => filterPengajuan(pengajuan, statsFilter, jurusanProdiMap),
    [pengajuan, statsFilter, jurusanProdiMap]
  );
  const statsPreviousCount = useMemo(
    () => applyPreviousStatsFilter(enrichedData, statsFilter, jurusanProdiMap)?.length,
    [enrichedData, statsFilter, jurusanProdiMap]
  );
  const statsTrend = useMemo(() => getTrendSeries(statsData, statsFilter), [statsData, statsFilter]);

  const handleSidebarFilterChange = (nextFilter: StatsFilter) => {
    setStatsFilter(nextFilter);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setGlobalSearch('');
    setColFilters({});
    setStatsFilter(getDefaultStatsFilter());
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    const result = statsData.filter(d => {
      const matchGlobal =
        !globalSearch ||
        Object.values(d).some(val => String(val).toLowerCase().includes(globalSearch.toLowerCase())) ||
        d.mitras.some(m => m.nama.toLowerCase().includes(globalSearch.toLowerCase()));

      if (!matchGlobal) return false;

      for (const [key, value] of Object.entries(colFilters)) {
        if (!value) continue;
        if (key === 'mitra') {
          const matchMitra = d.mitras.some(m => m.nama.toLowerCase().includes(value.toLowerCase()));
          if (!matchMitra) return false;
        } else if (key === 'units') {
          const unitsText = 'units' in d ? d.units.join(', ').toLowerCase() : '';
          if (!unitsText.includes(value.toLowerCase())) return false;
        } else if (['tanggal_penetapan', 'tanggal_mulai', 'tanggal_berakhir'].includes(key)) {
          const cellValue = getCellValue(d, key);
          const filterValue = value.trim();
          const cellDate = parseDateForSort(cellValue);
          const filterDate = parseDateForSort(filterValue);

          if (filterValue.length === 10 && filterDate > 0) {
            if (key === 'tanggal_mulai') {
              if (cellDate < filterDate) return false;
            } else if (key === 'tanggal_berakhir') {
              const effectiveCellDate = cellDate === 0 ? new Date().getTime() : cellDate;
              if (effectiveCellDate > filterDate) return false;
            } else {
              const displayDate = formatDisplayDate(cellValue);
              if (
                !cellValue.toLowerCase().includes(filterValue.toLowerCase()) &&
                !displayDate.toLowerCase().includes(filterValue.toLowerCase())
              ) {
                return false;
              }
            }
          } else {
            const displayDate = formatDisplayDate(cellValue);
            if (
              !cellValue.toLowerCase().includes(filterValue.toLowerCase()) &&
              !displayDate.toLowerCase().includes(filterValue.toLowerCase())
            ) {
              return false;
            }
          }
        } else {
          const cellValue = getCellValue(d, key).toLowerCase();
          if (!cellValue.includes(value.toLowerCase())) return false;
        }
      }
      return true;
    }).sort((a, b) => {
      const { key, direction } = sortConfig;
      let valA: string | number = getCellValue(a, key);
      let valB: string | number = getCellValue(b, key);

      if (key === 'mitra') {
        valA = a.mitras.map(m => m.nama).join(', ');
        valB = b.mitras.map(m => m.nama).join(', ');
      } else if (key === 'units') {
        valA = 'units' in a ? a.units.join(', ') : '';
        valB = 'units' in b ? b.units.join(', ') : '';
      }

      if (['tanggal_penetapan', 'tanggal_mulai', 'tanggal_berakhir'].includes(key)) {
        valA = parseDateForSort(valA);
        valB = parseDateForSort(valB);
      } else if (['no', 'nilai_kontrak', 'alokasi_anggaran', 'income_generate'].includes(key)) {
        valA = Number((a as unknown as Record<string, unknown>)[key]) || 0;
        valB = Number((b as unknown as Record<string, unknown>)[key]) || 0;
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }

      if (valA < valB) return direction === 'asc' ? -1 : 1;
      if (valA > valB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [statsData, globalSearch, colFilters, sortConfig]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  if (currentPage > totalPages) {
    setCurrentPage(1);
  }

  const handleDownloadAllZip = async () => {
    const itemsToDownload = filteredData.filter(d => Boolean(d.link_dokumen && d.link_dokumen.trim()));
    if (itemsToDownload.length === 0) {
      alert('Tidak ada dokumen dengan tautan file pada hasil filter saat ini.');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setZipState({
      isOpen: true,
      total: itemsToDownload.length,
      current: 0,
      currentName: 'Menyiapkan berkas...',
      stage: 'preparing',
      successCount: 0,
      failedCount: 0,
    });

    await downloadDocumentsAsZip(itemsToDownload, controller.signal, patch =>
      setZipState(prev => ({ ...prev, ...patch }))
    );
  };

  const handleExport = () =>
    exportToExcel(
      filteredData,
      activeColumns.filter(col => visibleCols.has(col.key) && col.key !== 'id'),
      viewMode === 'kegiatan' ? 'data_kerja_sama' : 'data_dokumen_kerja_sama'
    );

  const hasTableFilters = Boolean(globalSearch || Object.values(colFilters).some(Boolean));

  const activeSidebarBadgeCount =
    (statsFilter.wilayah !== 'all' ? 1 : 0) +
    (viewMode === 'dokumen' ? statsFilter.jenisDokumen.length : 0) +
    (viewMode === 'kegiatan' ? statsFilter.kategori.length + statsFilter.iku.length : 0) +
    statsFilter.status.length +
    statsFilter.jurusan.length +
    statsFilter.prodi.length;

  const sidebarProps = {
    viewMode,
    filter: statsFilter,
    onChange: handleSidebarFilterChange,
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
    statusCounts,
    jurusanCounts,
    prodiCounts,
    resultCount: statsData.length,
    onResetAll: handleResetFilters,
  };

  const isKegiatan = viewMode === 'kegiatan';

  return (
    <div className="w-full min-h-screen flex flex-col bg-[#F4F9FD] text-slate-800 font-sans selection:bg-sky-500/20">
      {/* Top Header Banner with 2-Button Data Switcher */}
      <HeaderBanner
        viewMode={viewMode}
        onChangeViewMode={handleChangeViewMode}
      />

      {/* Main Page Body */}
      <main className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-5 flex-1 flex flex-col">
        {/* Amazon-style 2-Column Layout: Left Sidebar + Right Cards & Table */}
        <div className={`lg:flex lg:items-start flex-1 ${showDesktopSidebar ? 'lg:gap-5' : 'lg:gap-4'}`}>
          {/* Desktop Left Filter Sidebar + Collapse Handle */}
          <div className="hidden lg:flex items-center shrink-0 sticky top-20 z-20 h-[calc(100vh-6rem)]">
            <AnimatePresence initial={false}>
              {showDesktopSidebar && (
                <motion.div
                  key="desktop-sidebar"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 276, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="overflow-hidden shrink-0 self-start"
                >
                  <div className="w-[276px] max-h-[calc(100vh-6rem)] overflow-y-auto custom-scrollbar">
                    <FilterSidebar {...sidebarProps} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setShowDesktopSidebar(prev => !prev)}
              aria-expanded={showDesktopSidebar}
              title={showDesktopSidebar ? 'Sembunyikan filter' : 'Tampilkan filter'}
              className={
                showDesktopSidebar
                  ? '-ml-3 z-20 w-6 h-12 rounded-full bg-white border border-sky-200/80 text-slate-500 hover:text-sky-700 hover:border-sky-300 hover:bg-sky-50/70 shadow-2xs flex items-center justify-center transition-all cursor-pointer shrink-0'
                  : 'px-1.5 py-2.5 rounded-xl bg-white border border-sky-200/80 text-slate-500 hover:text-sky-700 hover:border-sky-300 hover:bg-sky-50/70 shadow-2xs flex flex-col items-center gap-1.5 transition-all cursor-pointer shrink-0'
              }
            >
              {showDesktopSidebar ? (
                <ChevronLeft className="w-3.5 h-3.5" />
              ) : (
                <>
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600" />
                  {activeSidebarBadgeCount > 0 && (
                    <span className="px-1 py-0.2 rounded-full bg-sky-600 text-white text-[9px] font-bold leading-tight">
                      {activeSidebarBadgeCount}
                    </span>
                  )}
                  <ChevronRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {/* Right Main Content Column */}
          <div className="flex-1 min-w-0 space-y-5 flex flex-col">
            {/* Top 3 Stat Cards + Compact Collapse Handle */}
            <div className="space-y-2">
              <AnimatePresence initial={false}>
                {showStats && (
                  <motion.div
                    key="stats-overview"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <StatsOverview
                      viewMode={viewMode}
                      data={statsData}
                      pengajuan={filteredPengajuan}
                      periodLabel={getPeriodLabel(statsFilter)}
                      comparisonLabel={getComparisonLabel(statsFilter)}
                      previousCount={statsPreviousCount}
                      trend={statsTrend}
                      onSelectDokumen={dok =>
                        setSelectedDokumen({ ...dok, status: checkStatus(dok.tanggal_berakhir) })
                      }
                      onFilterKategori={kategori => {
                        setStatsFilter(prev => ({ ...prev, kategori: [kategori] }));
                        setCurrentPage(1);
                      }}
                      onFilterUnit={unit => {
                        setColFilters(prev => ({ ...prev, units: unit }));
                        setCurrentPage(1);
                      }}
                      onFilterIku={iku => {
                        setStatsFilter(prev => ({ ...prev, iku: [iku] }));
                        setCurrentPage(1);
                      }}
                      onFilterProgram={program => {
                        setColFilters(prev => ({ ...prev, program }));
                        setCurrentPage(1);
                      }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Centered Compact Collapse/Expand Handle */}
              <div className="relative flex items-center justify-center py-0.5">
                <div className="absolute inset-x-0 border-t border-sky-200/70" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShowStats(prev => !prev)}
                  aria-expanded={showStats}
                  title={showStats ? 'Sembunyikan ringkasan statistik' : 'Tampilkan ringkasan statistik'}
                  className="relative z-10 px-3 py-0.5 rounded-full bg-white border border-sky-200/80 text-[11px] font-semibold text-slate-500 hover:text-sky-700 hover:border-sky-300 hover:bg-sky-50/70 shadow-2xs inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  {showStats ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Sembunyikan Ringkasan</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Tampilkan Ringkasan</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Full-Width Search Bar Card */}
            <div className="bg-white rounded-2xl border border-sky-100 shadow-xs p-3 sm:p-4">
              <div className="flex items-center gap-2.5">
                {/* Mobile/Tablet Filter Drawer Trigger */}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs shrink-0"
                >
                  <SlidersHorizontal className="w-4 h-4 text-sky-600" />
                  <span>Filter</span>
                  {activeSidebarBadgeCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-sky-600 text-white text-[10px] font-bold">
                      {activeSidebarBadgeCount}
                    </span>
                  )}
                </button>

                {/* Full-Width Search Input */}
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder={
                      isKegiatan
                        ? 'Cari kegiatan kerja sama, ruang lingkup, mitra, IKU, atau unit...'
                        : 'Cari dokumen kerja sama, nomor dokumen, tentang, atau mitra...'
                    }
                    className="w-full pl-10 pr-9 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all bg-slate-50/60 focus:bg-white text-slate-800 placeholder-slate-400 font-medium"
                    value={globalSearch}
                    onChange={e => setGlobalSearch(e.target.value)}
                  />
                  {globalSearch && (
                    <button
                      type="button"
                      onClick={() => setGlobalSearch('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Result Count Badge */}
                <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200/80 text-xs font-bold text-sky-800 shrink-0">
                  {filteredData.length} {isKegiatan ? 'Kegiatan' : 'Dokumen'}
                </span>
              </div>

              {/* Active Table Search / Column Filter Chips */}
              {hasTableFilters && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-slate-500 font-semibold">Filter Tabel Aktif:</span>
                    {globalSearch && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-medium">
                        Pencarian: &quot;{globalSearch}&quot;
                        <button onClick={() => setGlobalSearch('')} className="hover:text-sky-900 font-bold ml-1">
                          ✕
                        </button>
                      </span>
                    )}
                    {Object.entries(colFilters).map(([k, v]) =>
                      v ? (
                        <span
                          key={k}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-medium"
                        >
                          {k}: &quot;{v}&quot;
                          <button
                            onClick={() =>
                              setColFilters(prev => {
                                const n = { ...prev };
                                delete n[k];
                                return n;
                              })
                            }
                            className="hover:text-sky-900 font-bold ml-1"
                          >
                            ✕
                          </button>
                        </span>
                      ) : null
                    )}
                  </div>
                  <button
                    onClick={handleResetFilters}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 hover:underline"
                  >
                    <FilterX className="w-3.5 h-3.5" />
                    Reset Semua Filter
                  </button>
                </div>
              )}
            </div>

            {/* Data Table Card */}
            <MainCooperationTable
              columns={activeColumns}
              visibleCols={visibleCols}
              sortConfig={sortConfig}
              onSort={handleSort}
              colFilters={colFilters}
              onColFilterChange={(key, value) => setColFilters(prev => ({ ...prev, [key]: value }))}
              enrichedData={statsData}
              paginatedData={paginatedData}
              totalFilteredCount={filteredData.length}
              currentPage={currentPage}
              totalPages={totalPages}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={size => {
                setItemsPerPage(size);
                setCurrentPage(1);
              }}
              onSelectMitra={setSelectedMitra}
              onResetFilters={handleResetFilters}
              onToggleCol={toggleCol}
              onResetCols={() => setVisibleCols(getDefaultVisibleCols(viewMode))}
              onRowClick={
                isKegiatan
                  ? (row) => setSelectedKegiatan(row as JoinedKegiatan & { status: string })
                  : (row) => setSelectedDokumen(row as JoinedDokumen & { status: string })
              }
              footerActions={
                <>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all shadow-xs shadow-emerald-600/20 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAllZip}
                    disabled={zipState.isOpen && zipState.stage !== 'completed' && zipState.stage !== 'error'}
                    className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all shadow-xs shadow-orange-500/20 cursor-pointer"
                    title="Unduh seluruh file dokumen terkait hasil filter saat ini dalam format ZIP"
                  >
                    <FolderDown className="w-3.5 h-3.5" />
                    <span>ZIP Dokumen</span>
                  </button>
                </>
              }
              emptyMessage={
                isKegiatan
                  ? 'Tidak ada data kerja sama yang sesuai dengan filter.'
                  : 'Tidak ada dokumen yang sesuai dengan filter.'
              }
            />
          </div>
        </div>
      </main>

      {/* Mobile / Tablet Filter Slide-Over Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] h-full bg-[#F4F9FD] p-3 overflow-y-auto shadow-2xl">
            <FilterSidebar
              {...sidebarProps}
              onClose={() => setMobileFilterOpen(false)}
            />
          </div>
        </div>
      )}

      {/* MODAL 1: Kegiatan Detail Modal */}
      <KegiatanDetailModal
        kegiatan={selectedKegiatan}
        onClose={() => setSelectedKegiatan(null)}
        onSelectMitra={(m) => setSelectedMitra(m)}
      />

      {/* MODAL 1B: Dokumen Detail Modal */}
      <DokumenDetailModal
        dokumen={selectedDokumen}
        allDocuments={data}
        onClose={() => setSelectedDokumen(null)}
        onSelectMitra={(m) => setSelectedMitra(m)}
        onSelectDokumen={(dok) => setSelectedDokumen(dok)}
      />

      {/* MODAL 2: Mitra Detail Modal (stacked above Kegiatan/Dokumen modal if opened from it) */}
      <MitraDetailModal
        mitra={selectedMitra}
        onClose={() => setSelectedMitra(null)}
      />

      {/* MODAL 2: ZIP Download Progress Modal */}
      <ZipProgressModal
        state={zipState}
        onCancel={handleCancelZip}
        onClose={() => setZipState(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
