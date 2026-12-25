'use client';

import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  DatasetViewMode,
  JoinedDokumen,
  JoinedKegiatan,
  JoinedMitra,
  MitraFilter,
  MitraInfo,
  PengajuanModalStatus,
  PengajuanSummary,
  PotensiFilter,
  PotensiKerjaSamaRow,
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
import PotensiStatsOverview from './dashboard/PotensiStatsOverview';
import FilterSidebar from './dashboard/FilterSidebar';
import MitraFilterSidebar from './dashboard/MitraFilterSidebar';
import PotensiFilterSidebar from './dashboard/PotensiFilterSidebar';
import ZipProgressModal from './ui/ZipProgressModal';
import MitraDetailModal from './tables/MitraDetailModal';
import KegiatanDetailModal from './tables/KegiatanDetailModal';
import DokumenDetailModal from './tables/DokumenDetailModal';
import PotensiDetailModal from './tables/PotensiDetailModal';
import PengajuanListModal from './tables/PengajuanListModal';
import MainCooperationTable, { DOKUMEN_COLUMNS, KEGIATAN_COLUMNS, MITRA_COLUMNS, POTENSI_COLUMNS, type EnrichedRow } from './tables/MainCooperationTable';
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
  countByKeuangan,
  countByStatus,
  getPeriodLabel,
  getComparisonLabel,
  getTrendSeries,
} from '@/lib/statsFilter';
import {
  applyMitraFilter,
  countMitraByField,
  countMitraByJurusan,
  countMitraByStatus,
  countMitraByWilayah,
  countMitraByYear,
  getDefaultMitraFilter,
  getMitraJurusanOptions,
  getMitraKabKotaOptions,
  getMitraKategoriOptions,
  getMitraNegaraOptions,
  getMitraProvinsiOptions,
  getMitraYearOptions,
} from '@/lib/mitraFilter';
import {
  applyPotensiFilter,
  buildPotensiRows,
  countPotensiByRuangLingkup,
  countPotensiByStatus,
  getDefaultPotensiFilter,
  getPotensiRuangLingkupOptions,
} from '@/lib/potensiFilter';

type DetailModalState =
  | { type: 'kegiatan'; data: JoinedKegiatan & { status: string } }
  | { type: 'dokumen'; data: JoinedDokumen & { status: string } }
  | { type: 'mitra'; data: MitraInfo | JoinedMitra }
  | { type: 'potensi'; data: PotensiKerjaSamaRow };

interface DataTableProps {
  data: JoinedDokumen[];
  activities?: JoinedKegiatan[];
  mitras?: JoinedMitra[];
  pengajuan?: PengajuanSummary[];
  jurusanProdiMap?: Record<string, string[]>;
}

const getColumnsForMode = (mode: DatasetViewMode) =>
  mode === 'kegiatan'
    ? KEGIATAN_COLUMNS
    : mode === 'dokumen'
    ? DOKUMEN_COLUMNS
    : mode === 'mitra'
    ? MITRA_COLUMNS
    : POTENSI_COLUMNS;

const getDefaultVisibleCols = (mode: DatasetViewMode) =>
  new Set(
    getColumnsForMode(mode)
      .filter(c => c.defaultVisible)
      .map(c => c.key)
  );

export default function DataTable({ data, activities = [], mitras = [], pengajuan = [], jurusanProdiMap }: DataTableProps) {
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
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<DetailModalState | null>(null);
  const [selectedPengajuanStatus, setSelectedPengajuanStatus] = useState<PengajuanModalStatus | null>(null);

  const openKegiatan = (keg: JoinedKegiatan & { status: string }) =>
    setActiveModal({ type: 'kegiatan', data: keg });
  const openDokumen = (dok: JoinedDokumen & { status: string }) =>
    setActiveModal({ type: 'dokumen', data: dok });
  const openMitra = (m: MitraInfo | JoinedMitra) =>
    setActiveModal({ type: 'mitra', data: m });
  const openPotensi = (row: PotensiKerjaSamaRow) =>
    setActiveModal({ type: 'potensi', data: row });
  const closeDetailModal = () => setActiveModal(null);

  // Dashboard & Filter states
  const [showStats, setShowStats] = useState(true);
  const [showDesktopSidebar, setShowDesktopSidebar] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [statsFilter, setStatsFilter] = useState<StatsFilter>(getDefaultStatsFilter);
  const [mitraFilter, setMitraFilter] = useState<MitraFilter>(getDefaultMitraFilter);
  const [potensiFilter, setPotensiFilter] = useState<PotensiFilter>(getDefaultPotensiFilter);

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

  const activeColumns = getColumnsForMode(viewMode);

  const handleChangeViewMode = (mode: DatasetViewMode) => {
    if (mode === viewMode) return;
    setViewMode(mode);
    setVisibleCols(getDefaultVisibleCols(mode));
    setSortConfig({
      key:
        mode === 'kegiatan'
          ? 'tanggal_mulai'
          : mode === 'dokumen'
          ? 'tanggal_penetapan'
          : mode === 'mitra'
          ? 'nama'
          : 'status_mou',
      direction: mode === 'mitra' || mode === 'potensi' ? 'asc' : 'desc',
    });
    setGlobalSearch('');
    setColFilters({});
    setSelectedUnit(null);
    setStatsFilter(getDefaultStatsFilter());
    setMitraFilter(getDefaultMitraFilter());
    setPotensiFilter(getDefaultPotensiFilter());
    setCurrentPage(1);
    setMobileFilterOpen(false);
    setActiveModal(null);
    setSelectedPengajuanStatus(null);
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
  const keuanganCounts = useMemo(
    () => countByKeuangan(applyStatsFilter(enrichedData, { ...statsFilter, keuangan: [] }, jurusanProdiMap)),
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
  const statsDataWithUnit = useMemo(() => {
    if (viewMode !== 'kegiatan' || !selectedUnit) return statsData;
    const target = selectedUnit.trim().toUpperCase();
    return statsData.filter(
      (d) => 'units' in d && d.units.some((u) => u.trim().toUpperCase() === target)
    );
  }, [statsData, selectedUnit, viewMode]);
  const statsDataWithoutKategori = useMemo(() => {
    const base = applyStatsFilter(enrichedData, { ...statsFilter, kategori: [] }, jurusanProdiMap);
    if (viewMode !== 'kegiatan' || !selectedUnit) return base;
    const target = selectedUnit.trim().toUpperCase();
    return base.filter(
      (d) => 'units' in d && d.units.some((u) => u.trim().toUpperCase() === target)
    );
  }, [enrichedData, statsFilter, jurusanProdiMap, selectedUnit, viewMode]);
  const filteredPengajuan = useMemo(
    () => filterPengajuan(pengajuan, statsFilter, jurusanProdiMap),
    [pengajuan, statsFilter, jurusanProdiMap]
  );
  const statsPreviousCount = useMemo(() => {
    const prev = applyPreviousStatsFilter(enrichedData, statsFilter, jurusanProdiMap);
    if (!prev) return undefined;
    if (viewMode !== 'kegiatan' || !selectedUnit) return prev.length;
    const target = selectedUnit.trim().toUpperCase();
    return prev.filter(
      (d) => 'units' in d && d.units.some((u) => u.trim().toUpperCase() === target)
    ).length;
  }, [enrichedData, statsFilter, jurusanProdiMap, selectedUnit, viewMode]);
  const statsTrend = useMemo(
    () => getTrendSeries(statsDataWithUnit, statsFilter),
    [statsDataWithUnit, statsFilter]
  );

  // Mitra mode computations
  const enrichedMitras = useMemo(
    () => mitras.map((m, idx) => ({ ...m, no: idx + 1, status: m.status_kerjasama })),
    [mitras]
  );
  const mitraKategoriOptions = useMemo(() => getMitraKategoriOptions(mitras), [mitras]);
  const mitraProvinsiOptions = useMemo(() => getMitraProvinsiOptions(mitras), [mitras]);
  const mitraKabKotaOptions = useMemo(
    () => getMitraKabKotaOptions(mitras, mitraFilter.provinsi),
    [mitras, mitraFilter.provinsi]
  );
  const mitraNegaraOptions = useMemo(() => getMitraNegaraOptions(mitras), [mitras]);
  const mitraYearOptions = useMemo(() => getMitraYearOptions(mitras), [mitras]);
  const mitraJurusanOptions = useMemo(() => getMitraJurusanOptions(mitras), [mitras]);

  const mitraWilayahCounts = useMemo(
    () => countMitraByWilayah(mitras, mitraFilter),
    [mitras, mitraFilter]
  );
  const mitraKategoriBase = useMemo(
    () => applyMitraFilter(mitras, { ...mitraFilter, kategori: [] }),
    [mitras, mitraFilter]
  );
  const mitraSubKategoriBase = useMemo(
    () => applyMitraFilter(mitras, { ...mitraFilter, subKategori: [] }),
    [mitras, mitraFilter]
  );
  const mitraKategoriCounts = useMemo(
    () => countMitraByField(mitraKategoriBase, 'kategori'),
    [mitraKategoriBase]
  );
  const mitraProvinsiCounts = useMemo(
    () => countMitraByField(applyMitraFilter(mitras, { ...mitraFilter, provinsi: [], kabKota: [] }), 'provinsi_mitra'),
    [mitras, mitraFilter]
  );
  const mitraKabKotaCounts = useMemo(
    () => countMitraByField(applyMitraFilter(mitras, { ...mitraFilter, kabKota: [] }), 'kabupaten_kota_mitra'),
    [mitras, mitraFilter]
  );
  const mitraNegaraCounts = useMemo(
    () => countMitraByField(applyMitraFilter(mitras, { ...mitraFilter, negara: [] }), 'negara_mitra'),
    [mitras, mitraFilter]
  );
  const mitraStatusCounts = useMemo(
    () => countMitraByStatus(applyMitraFilter(mitras, { ...mitraFilter, status: [] })),
    [mitras, mitraFilter]
  );
  const mitraYearCounts = useMemo(
    () => countMitraByYear(applyMitraFilter(mitras, { ...mitraFilter, years: [] })),
    [mitras, mitraFilter]
  );
  const mitraJurusanCounts = useMemo(
    () => countMitraByJurusan(applyMitraFilter(mitras, { ...mitraFilter, jurusan: [] })),
    [mitras, mitraFilter]
  );

  const filteredMitraStats = useMemo(
    () => applyMitraFilter(enrichedMitras, mitraFilter) as (JoinedMitra & { no: number; status: string })[],
    [enrichedMitras, mitraFilter]
  );

  // Potensi mode computations
  const potensiRows = useMemo(
    () => buildPotensiRows(data, activities, mitras),
    [data, activities, mitras]
  );
  const enrichedPotensi = useMemo(
    () => potensiRows.map((r, idx) => ({ ...r, no: idx + 1, status: r.status_potensi })),
    [potensiRows]
  );
  const potensiRuangLingkupOptions = useMemo(
    () => getPotensiRuangLingkupOptions(potensiRows),
    [potensiRows]
  );
  const potensiStatusBase = useMemo(
    () => applyPotensiFilter(enrichedPotensi, { ...potensiFilter, status: [] }),
    [enrichedPotensi, potensiFilter]
  );
  const potensiRuangLingkupBase = useMemo(
    () => applyPotensiFilter(enrichedPotensi, { ...potensiFilter, ruangLingkup: [] }),
    [enrichedPotensi, potensiFilter]
  );
  const potensiStatusCounts = useMemo(
    () => countPotensiByStatus(potensiStatusBase),
    [potensiStatusBase]
  );
  const potensiRuangLingkupCounts = useMemo(
    () => countPotensiByRuangLingkup(potensiRuangLingkupBase),
    [potensiRuangLingkupBase]
  );
  const filteredPotensiRows = useMemo(
    () => applyPotensiFilter(enrichedPotensi, potensiFilter),
    [enrichedPotensi, potensiFilter]
  );

  const tableBaseData: EnrichedRow[] = useMemo(
    () =>
      viewMode === 'mitra'
        ? filteredMitraStats
        : viewMode === 'potensi'
        ? filteredPotensiRows
        : statsDataWithUnit,
    [viewMode, filteredMitraStats, filteredPotensiRows, statsDataWithUnit]
  );

  const handleSidebarFilterChange = (nextFilter: StatsFilter) => {
    setStatsFilter(nextFilter);
    setCurrentPage(1);
  };

  const handleMitraSidebarFilterChange = (nextFilter: MitraFilter) => {
    setMitraFilter(nextFilter);
    setCurrentPage(1);
  };

  const clearStaleStatusColFilters = () => {
    setColFilters(prev => {
      if (!prev.status_mou && !prev.status_potensi) return prev;
      const next = { ...prev };
      delete next.status_mou;
      delete next.status_potensi;
      return next;
    });
  };

  const handlePotensiSidebarFilterChange = (nextFilter: PotensiFilter) => {
    const statusChanged =
      nextFilter.status.length !== potensiFilter.status.length ||
      nextFilter.status.some(s => !potensiFilter.status.includes(s));
    if (statusChanged) {
      clearStaleStatusColFilters();
    }
    setPotensiFilter(nextFilter);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setGlobalSearch('');
    setColFilters({});
    setSelectedUnit(null);
    setStatsFilter(getDefaultStatsFilter());
    setMitraFilter(getDefaultMitraFilter());
    setPotensiFilter(getDefaultPotensiFilter());
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    const result = tableBaseData.filter(d => {
      const matchGlobal =
        !globalSearch ||
        Object.values(d).some(val => {
          if (typeof val === 'object' && val !== null) return false;
          return String(val).toLowerCase().includes(globalSearch.toLowerCase());
        }) ||
        ('mitras' in d && Array.isArray(d.mitras) && d.mitras.some(m => m.nama.toLowerCase().includes(globalSearch.toLowerCase()))) ||
        ('unit_pelaksana' in d && Array.isArray(d.unit_pelaksana) && d.unit_pelaksana.some(u => u.toLowerCase().includes(globalSearch.toLowerCase())));

      if (!matchGlobal) return false;

      for (const [key, value] of Object.entries(colFilters)) {
        if (!value) continue;
        if (key === 'mitra' && 'mitras' in d) {
          const matchMitra = d.mitras.some(m => m.nama.toLowerCase().includes(value.toLowerCase()));
          if (!matchMitra) return false;
        } else if (key === 'units') {
          const unitsText = 'units' in d ? d.units.join(', ').toLowerCase() : '';
          if (!unitsText.includes(value.toLowerCase())) return false;
        } else if (key === 'unit_pelaksana') {
          const unitsText = 'unit_pelaksana' in d ? d.unit_pelaksana.join(', ').toLowerCase() : '';
          if (!unitsText.includes(value.toLowerCase())) return false;
        } else if (key === 'pks_links') {
          const pksText = 'pks_links' in d
            ? d.pks_links.map(l => `${l.jenis_dokumen} ${l.nomor_dokumen ?? ''}`).join(', ').toLowerCase()
            : '';
          if (!pksText.includes(value.toLowerCase())) return false;
        } else if (['tanggal_penetapan', 'tanggal_mulai', 'tanggal_berakhir', 'tanggal_berakhir_mou'].includes(key)) {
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
        valA = 'mitras' in a ? a.mitras.map(m => m.nama).join(', ') : '';
        valB = 'mitras' in b ? b.mitras.map(m => m.nama).join(', ') : '';
      } else if (key === 'units') {
        valA = 'units' in a ? a.units.join(', ') : '';
        valB = 'units' in b ? b.units.join(', ') : '';
      } else if (key === 'unit_pelaksana') {
        valA = 'unit_pelaksana' in a ? a.unit_pelaksana.join(', ') : '';
        valB = 'unit_pelaksana' in b ? b.unit_pelaksana.join(', ') : '';
      } else if (key === 'pks_links') {
        valA = 'pks_links' in a ? a.pks_links.map(l => `${l.jenis_dokumen} ${l.nomor_dokumen ?? ''}`).join(', ') : '';
        valB = 'pks_links' in b ? b.pks_links.map(l => `${l.jenis_dokumen} ${l.nomor_dokumen ?? ''}`).join(', ') : '';
      }

      if (['tanggal_penetapan', 'tanggal_mulai', 'tanggal_berakhir', 'tanggal_berakhir_mou'].includes(key)) {
        valA = parseDateForSort(valA);
        valB = parseDateForSort(valB);
      } else if (['no', 'nilai_kontrak', 'alokasi_anggaran', 'income_generate', 'jumlah_dokumen', 'jumlah_kegiatan', 'jumlah_mou_aktif'].includes(key)) {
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
  }, [tableBaseData, globalSearch, colFilters, sortConfig]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  if (currentPage > totalPages) {
    setCurrentPage(1);
  }

  const handleDownloadAllZip = async () => {
    const itemsToDownload = filteredData.filter(
      (d): d is (JoinedDokumen | JoinedKegiatan) & { no: number; status: string } =>
        'link_dokumen' in d && Boolean(d.link_dokumen && d.link_dokumen.trim())
    );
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
      viewMode === 'kegiatan'
        ? 'data_kerja_sama'
        : viewMode === 'dokumen'
        ? 'data_dokumen_kerja_sama'
        : viewMode === 'mitra'
        ? 'data_mitra'
        : 'potensi_kerja_sama'
    );

  const hasTableFilters = Boolean(globalSearch || Object.values(colFilters).some(Boolean));

  const activeSidebarBadgeCount =
    viewMode === 'mitra'
      ? (mitraFilter.wilayah !== 'all' ? 1 : 0) +
        mitraFilter.kategori.length +
        mitraFilter.subKategori.length +
        mitraFilter.provinsi.length +
        mitraFilter.kabKota.length +
        mitraFilter.negara.length +
        mitraFilter.status.length +
        mitraFilter.jurusan.length
      : viewMode === 'potensi'
      ? potensiFilter.status.length + potensiFilter.ruangLingkup.length
      : (statsFilter.wilayah !== 'all' ? 1 : 0) +
        (viewMode === 'dokumen' ? statsFilter.jenisDokumen.length : 0) +
        (viewMode === 'kegiatan' ? statsFilter.kategori.length + statsFilter.iku.length : 0) +
        statsFilter.keuangan.length +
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
    keuanganCounts,
    statusCounts,
    jurusanCounts,
    prodiCounts,
    resultCount: statsDataWithUnit.length,
    onResetAll: handleResetFilters,
  };

  const mitraSidebarProps = {
    filter: mitraFilter,
    onChange: handleMitraSidebarFilterChange,
    allMitras: mitras,
    kategoriOptions: mitraKategoriOptions,
    provinsiOptions: mitraProvinsiOptions,
    kabKotaOptions: mitraKabKotaOptions,
    negaraOptions: mitraNegaraOptions,
    yearOptions: mitraYearOptions,
    jurusanOptions: mitraJurusanOptions,
    wilayahCounts: mitraWilayahCounts,
    kategoriCounts: mitraKategoriCounts,
    provinsiCounts: mitraProvinsiCounts,
    kabKotaCounts: mitraKabKotaCounts,
    negaraCounts: mitraNegaraCounts,
    statusCounts: mitraStatusCounts,
    yearCounts: mitraYearCounts,
    jurusanCounts: mitraJurusanCounts,
    resultCount: filteredMitraStats.length,
    onResetAll: handleResetFilters,
  };

  const potensiSidebarProps = {
    filter: potensiFilter,
    onChange: handlePotensiSidebarFilterChange,
    ruangLingkupOptions: potensiRuangLingkupOptions,
    statusCounts: potensiStatusCounts,
    ruangLingkupCounts: potensiRuangLingkupCounts,
    resultCount: filteredPotensiRows.length,
    onResetAll: handleResetFilters,
  };

  const isKegiatan = viewMode === 'kegiatan';
  const isMitra = viewMode === 'mitra';
  const isPotensi = viewMode === 'potensi';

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
                    {isMitra ? (
                      <MitraFilterSidebar {...mitraSidebarProps} />
                    ) : isPotensi ? (
                      <PotensiFilterSidebar {...potensiSidebarProps} />
                    ) : (
                      <FilterSidebar {...sidebarProps} />
                    )}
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
                    {isPotensi ? (
                      <PotensiStatsOverview
                        statusBaseRows={potensiStatusBase}
                        activeStatus={potensiFilter.status}
                        onToggleStatus={status => {
                          clearStaleStatusColFilters();
                          setPotensiFilter(prev => {
                            const exists = prev.status.includes(status);
                            return {
                              ...prev,
                              status: exists
                                ? prev.status.filter(s => s !== status)
                                : [...prev.status, status],
                            };
                          });
                          setCurrentPage(1);
                        }}
                        onClearStatus={() => {
                          clearStaleStatusColFilters();
                          setPotensiFilter(prev => ({ ...prev, status: [] }));
                          setCurrentPage(1);
                        }}
                      />
                    ) : (
                    <StatsOverview
                      viewMode={viewMode}
                      data={statsDataWithUnit}
                      unitData={statsData}
                      kategoriData={statsDataWithoutKategori}
                      mitras={filteredMitraStats}
                      mitraKategoriData={mitraKategoriBase}
                      mitraSubKategoriData={mitraSubKategoriBase}
                      mitraWilayah={mitraFilter.wilayah}
                      activeKategori={statsFilter.kategori}
                      activeJenisDokumen={statsFilter.jenisDokumen}
                      activeIku={statsFilter.iku}
                      activeUnit={selectedUnit ? [selectedUnit] : []}
                      activeMitraKategori={mitraFilter.kategori}
                      activeMitraSubKategori={mitraFilter.subKategori}
                      activeMitraLokasi={{
                        kabKota: mitraFilter.kabKota,
                        provinsi: mitraFilter.provinsi,
                        negara: mitraFilter.negara,
                      }}
                      hasActiveMitraLokasi={
                        mitraFilter.kabKota.length > 0 ||
                        mitraFilter.provinsi.length > 0 ||
                        mitraFilter.negara.length > 0
                      }
                      pengajuan={filteredPengajuan}
                      periodLabel={getPeriodLabel(statsFilter)}
                      comparisonLabel={getComparisonLabel(statsFilter)}
                      previousCount={statsPreviousCount}
                      trend={statsTrend}
                      onSelectDokumen={dok =>
                        openDokumen({ ...dok, status: checkStatus(dok.tanggal_berakhir) })
                      }
                      onSelectPengajuanStatus={setSelectedPengajuanStatus}
                      onFilterJenisDokumen={values => {
                        if (values.length === 0) return;
                        setStatsFilter(prev => {
                          const targetNorm = new Set(values.map(v => v.trim().toUpperCase()));
                          const prevNorm = new Set(prev.jenisDokumen.map(v => v.trim().toUpperCase()));
                          const isSame =
                            prevNorm.size === targetNorm.size &&
                            [...targetNorm].every(v => prevNorm.has(v));
                          return { ...prev, jenisDokumen: isSame ? [] : values };
                        });
                        setCurrentPage(1);
                      }}
                      onClearJenisDokumen={() => {
                        setStatsFilter(prev => ({ ...prev, jenisDokumen: [] }));
                        setCurrentPage(1);
                      }}
                      onFilterKategori={kategori => {
                        setStatsFilter(prev => {
                          const isSameSingle =
                            prev.kategori.length === 1 &&
                            prev.kategori[0].trim().toUpperCase() === kategori.trim().toUpperCase();
                          return { ...prev, kategori: isSameSingle ? [] : [kategori] };
                        });
                        setCurrentPage(1);
                      }}
                      onClearKategori={() => {
                        setStatsFilter(prev => ({ ...prev, kategori: [] }));
                        setCurrentPage(1);
                      }}
                      onFilterUnit={unit => {
                        setSelectedUnit(prev =>
                          prev && prev.trim().toUpperCase() === unit.trim().toUpperCase()
                            ? null
                            : unit
                        );
                        setCurrentPage(1);
                      }}
                      onClearUnit={() => {
                        setSelectedUnit(null);
                        setCurrentPage(1);
                      }}
                      onFilterIku={iku => {
                        setStatsFilter(prev => {
                          const isSameSingle =
                            prev.iku.length === 1 &&
                            prev.iku[0].trim().toUpperCase() === iku.trim().toUpperCase();
                          return { ...prev, iku: isSameSingle ? [] : [iku] };
                        });
                        setCurrentPage(1);
                      }}
                      onClearIku={() => {
                        setStatsFilter(prev => ({ ...prev, iku: [] }));
                        setCurrentPage(1);
                      }}
                      onFilterProgram={program => {
                        setColFilters(prev => {
                          const isSame =
                            (prev.program ?? '').trim().toUpperCase() === program.trim().toUpperCase();
                          if (isSame) {
                            const next = { ...prev };
                            delete next.program;
                            return next;
                          }
                          return { ...prev, program };
                        });
                        setCurrentPage(1);
                      }}
                      onFilterMitraKategori={kategori => {
                        setMitraFilter(prev => {
                          const isSameSingle =
                            prev.kategori.length === 1 &&
                            prev.kategori[0].trim().toUpperCase() === kategori.trim().toUpperCase();
                          return { ...prev, kategori: isSameSingle ? [] : [kategori] };
                        });
                        setCurrentPage(1);
                      }}
                      onClearMitraKategori={() => {
                        setMitraFilter(prev => ({ ...prev, kategori: [] }));
                        setCurrentPage(1);
                      }}
                      onFilterMitraSubKategori={subKategori => {
                        setMitraFilter(prev => {
                          const isSameSingle =
                            prev.subKategori.length === 1 &&
                            prev.subKategori[0].trim().toUpperCase() === subKategori.trim().toUpperCase();
                          return { ...prev, subKategori: isSameSingle ? [] : [subKategori] };
                        });
                        setCurrentPage(1);
                      }}
                      onClearMitraSubKategori={() => {
                        setMitraFilter(prev => ({ ...prev, subKategori: [] }));
                        setCurrentPage(1);
                      }}
                      onFilterMitraLokasi={loc => {
                        setMitraFilter(prev => {
                          const currentList = prev[loc.filterType];
                          const isSameSingle =
                            currentList.length === 1 &&
                            currentList[0].trim().toUpperCase() === loc.filterValue.trim().toUpperCase();
                          if (isSameSingle) {
                            return { ...prev, [loc.filterType]: [] };
                          }
                          return {
                            ...prev,
                            ...(loc.filterType === 'kabKota'
                              ? { kabKota: [loc.filterValue], negara: [] }
                              : loc.filterType === 'provinsi'
                              ? { provinsi: [loc.filterValue], kabKota: [], negara: [] }
                              : { negara: [loc.filterValue], provinsi: [], kabKota: [] }),
                          };
                        });
                        setCurrentPage(1);
                      }}
                      onClearMitraLokasi={() => {
                        setMitraFilter(prev => ({ ...prev, provinsi: [], kabKota: [], negara: [] }));
                        setCurrentPage(1);
                      }}
                    />
                    )}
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
                        : isMitra
                        ? 'Cari nama mitra, kategori, lokasi, alamat, atau kontak...'
                        : isPotensi
                        ? 'Cari mitra, ruang lingkup (mis. magang), atau nomor MoU...'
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
                  {filteredData.length} {isKegiatan ? 'Kegiatan' : isMitra ? 'Mitra' : isPotensi ? 'Potensi' : 'Dokumen'}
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
              enrichedData={tableBaseData}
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
              onSelectMitra={openMitra}
              onResetFilters={handleResetFilters}
              onToggleCol={toggleCol}
              onResetCols={() => setVisibleCols(getDefaultVisibleCols(viewMode))}
              onRowClick={
                isKegiatan
                  ? (row) => openKegiatan(row as JoinedKegiatan & { status: string })
                  : isMitra
                  ? (row) => openMitra(row as JoinedMitra)
                  : isPotensi
                  ? (row) => openPotensi(row as PotensiKerjaSamaRow)
                  : (row) => openDokumen(row as JoinedDokumen & { status: string })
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
                  {!isMitra && !isPotensi && (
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
                  )}
                </>
              }
              emptyMessage={
                isKegiatan
                  ? 'Tidak ada data kerja sama yang sesuai dengan filter.'
                  : isMitra
                  ? 'Tidak ada data mitra yang sesuai dengan filter.'
                  : isPotensi
                  ? 'Tidak ada data potensi kerja sama yang sesuai dengan filter.'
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
            {isMitra ? (
              <MitraFilterSidebar
                {...mitraSidebarProps}
                onClose={() => setMobileFilterOpen(false)}
              />
            ) : isPotensi ? (
              <PotensiFilterSidebar
                {...potensiSidebarProps}
                onClose={() => setMobileFilterOpen(false)}
              />
            ) : (
              <FilterSidebar
                {...sidebarProps}
                onClose={() => setMobileFilterOpen(false)}
              />
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: Kegiatan Detail Modal */}
      <KegiatanDetailModal
        kegiatan={activeModal?.type === 'kegiatan' ? activeModal.data : null}
        allDocuments={data}
        onClose={closeDetailModal}
        onSelectMitra={openMitra}
        onSelectDokumen={openDokumen}
      />

      {/* MODAL 1B: Dokumen Detail Modal */}
      <DokumenDetailModal
        dokumen={activeModal?.type === 'dokumen' ? activeModal.data : null}
        allDocuments={data}
        allActivities={activities}
        onClose={closeDetailModal}
        onSelectMitra={openMitra}
        onSelectDokumen={openDokumen}
        onSelectKegiatan={openKegiatan}
      />

      {/* MODAL 1C: Daftar Pengajuan Modal (On Process / Stagnan / Discontinued) */}
      <PengajuanListModal
        status={selectedPengajuanStatus}
        items={filteredPengajuan}
        periodLabel={getPeriodLabel(statsFilter)}
        onClose={() => setSelectedPengajuanStatus(null)}
        onSelectMitra={openMitra}
      />

      {/* MODAL 2: Mitra Detail Modal */}
      <MitraDetailModal
        mitra={activeModal?.type === 'mitra' ? activeModal.data : null}
        allMitras={mitras}
        allDocuments={data}
        allActivities={activities}
        onClose={closeDetailModal}
        onSelectDokumen={openDokumen}
        onSelectKegiatan={openKegiatan}
      />

      {/* MODAL 3: Potensi Detail Modal */}
      <PotensiDetailModal
        row={activeModal?.type === 'potensi' ? activeModal.data : null}
        allDocuments={data}
        allActivities={activities}
        onClose={closeDetailModal}
        onSelectMitra={openMitra}
        onSelectDokumen={openDokumen}
        onSelectKegiatan={openKegiatan}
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
