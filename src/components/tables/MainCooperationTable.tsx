'use client';

import React, { useState } from 'react';
import { 
  ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, 
  ExternalLink, Info, Search, Plus, X, RotateCcw,
} from 'lucide-react';
import type { JoinedDokumen, JoinedKegiatan, JoinedMitra, MitraInfo, PotensiKerjaSamaRow } from '@/types';
import { formatDisplayDate } from '@/lib/dateUtils';
import { getCellValue } from '@/lib/tableUtils';
import { getStatusStyle } from '@/lib/theme';

export type Column = {
  key: string;
  label: string;
  defaultVisible: boolean;
  type?: 'text' | 'date' | 'category' | 'mitra' | 'status' | 'currency';
};

export const DOKUMEN_COLUMNS: Column[] = [
  { key: 'jenis_dokumen', label: 'Jenis Dokumen', defaultVisible: true, type: 'category' },
  { key: 'mitra', label: 'Mitra', defaultVisible: true, type: 'mitra' },
  { key: 'tentang', label: 'Tentang', defaultVisible: true, type: 'text' },

  // Hidden default (10 optional columns in requested order)
  { key: 'nomor_dokumen', label: 'Nomor Dokumen', defaultVisible: false, type: 'text' },
  { key: 'ref_mou', label: 'Ref MoU', defaultVisible: false, type: 'text' },
  { key: 'tanggal_penetapan', label: 'Tgl Penetapan', defaultVisible: false, type: 'date' },
  { key: 'tanggal_mulai', label: 'Tgl Mulai', defaultVisible: false, type: 'date' },
  { key: 'tanggal_berakhir', label: 'Tgl Berakhir', defaultVisible: false, type: 'date' },
  { key: 'status', label: 'Status', defaultVisible: false, type: 'status' },
  { key: 'deskripsi', label: 'Deskripsi', defaultVisible: false, type: 'text' },
  { key: 'ruang_lingkup', label: 'Ruang Lingkup', defaultVisible: false, type: 'text' },
  { key: 'unit_terafiliasi', label: 'Unit yang Terafiliasi', defaultVisible: false, type: 'text' },
  { key: 'wilayah_kerjasama', label: 'Wilayah', defaultVisible: false, type: 'category' },
  { key: 'alokasi_anggaran', label: 'Alokasi Anggaran', defaultVisible: false, type: 'currency' },
  { key: 'income_generate', label: 'Income Generate', defaultVisible: false, type: 'currency' },
];

export const COLUMNS = DOKUMEN_COLUMNS;

export const KEGIATAN_COLUMNS: Column[] = [
  { key: 'nama_kegiatan', label: 'Nama Kegiatan', defaultVisible: true, type: 'text' },
  { key: 'program', label: 'Ruang Lingkup', defaultVisible: true, type: 'category' },

  // Hidden default (9 optional columns in requested order)
  { key: 'sub_kategori', label: 'Sub Kategori', defaultVisible: false, type: 'category' },
  { key: 'mitra', label: 'Mitra', defaultVisible: false, type: 'mitra' },
  { key: 'deskripsi_kegiatan', label: 'Deskripsi Kegiatan', defaultVisible: false, type: 'text' },
  { key: 'wilayah_kerjasama', label: 'Wilayah', defaultVisible: false, type: 'category' },
  { key: 'status', label: 'Status', defaultVisible: false, type: 'status' },
  { key: 'tanggal_mulai', label: 'Tgl Mulai', defaultVisible: false, type: 'date' },
  { key: 'tanggal_berakhir', label: 'Tgl Berakhir', defaultVisible: false, type: 'date' },
  { key: 'iku', label: 'IKU', defaultVisible: false, type: 'category' },
  { key: 'units', label: 'Unit', defaultVisible: false, type: 'text' },
  { key: 'alokasi_anggaran', label: 'Alokasi Anggaran', defaultVisible: false, type: 'currency' },
  { key: 'income_generate', label: 'Income Generate', defaultVisible: false, type: 'currency' },
];

export const MITRA_COLUMNS: Column[] = [
  { key: 'nama', label: 'Nama Mitra', defaultVisible: true, type: 'text' },
  { key: 'kategori', label: 'Kategori', defaultVisible: true, type: 'category' },

  // Hidden default (13 optional columns)
  { key: 'sub_kategori', label: 'Sub Kategori', defaultVisible: false, type: 'category' },
  { key: 'lokasi', label: 'Lokasi', defaultVisible: false, type: 'text' },
  { key: 'wilayah_kerjasama', label: 'Wilayah', defaultVisible: false, type: 'category' },
  { key: 'provinsi_mitra', label: 'Provinsi', defaultVisible: false, type: 'category' },
  { key: 'kabupaten_kota_mitra', label: 'Kabupaten/Kota', defaultVisible: false, type: 'text' },
  { key: 'negara_mitra', label: 'Negara', defaultVisible: false, type: 'category' },
  { key: 'status_kerjasama', label: 'Status Kerja Sama', defaultVisible: false, type: 'status' },
  { key: 'jumlah_dokumen', label: 'Jml Dokumen', defaultVisible: false, type: 'text' },
  { key: 'jumlah_kegiatan', label: 'Jml Kegiatan', defaultVisible: false, type: 'text' },
  { key: 'alamat', label: 'Alamat', defaultVisible: false, type: 'text' },
  { key: 'email_mitra', label: 'Email', defaultVisible: false, type: 'text' },
  { key: 'telepon_mitra', label: 'Telepon', defaultVisible: false, type: 'text' },
  { key: 'website_mitra', label: 'Website', defaultVisible: false, type: 'text' },
];

export const POTENSI_COLUMNS: Column[] = [
  { key: 'status_mou', label: 'Status', defaultVisible: true, type: 'status' },
  { key: 'pks_links', label: 'Dokumen PKS', defaultVisible: true, type: 'text' },
  { key: 'mitra', label: 'Mitra', defaultVisible: true, type: 'mitra' },
  { key: 'unit_pelaksana', label: 'Unit Pelaksana', defaultVisible: true, type: 'text' },
  { key: 'ruang_lingkup', label: 'Ruang Lingkup', defaultVisible: true, type: 'category' },

  // Hidden default (5 optional columns)
  { key: 'kategori_mitra', label: 'Kategori Mitra', defaultVisible: false, type: 'category' },
  { key: 'wilayah_kerjasama', label: 'Wilayah', defaultVisible: false, type: 'category' },
  { key: 'nomor_mou', label: 'Nomor MoU', defaultVisible: false, type: 'text' },
  { key: 'tanggal_berakhir_mou', label: 'Berakhir MoU', defaultVisible: false, type: 'date' },
  { key: 'jenis_dokumen_kegiatan', label: 'Dokumen Kegiatan', defaultVisible: false, type: 'text' },
];

export type EnrichedRow = (JoinedDokumen | JoinedKegiatan | JoinedMitra | PotensiKerjaSamaRow) & {
  no: number;
  status: string;
};

const IDR_FORMATTER = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

interface MainCooperationTableProps {
  columns: Column[];
  visibleCols: Set<string>;
  sortConfig: { key: string; direction: 'asc' | 'desc' };
  onSort: (key: string) => void;
  colFilters: Record<string, string>;
  onColFilterChange: (key: string, value: string) => void;
  enrichedData: EnrichedRow[];
  paginatedData: EnrichedRow[];
  totalFilteredCount: number;
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (size: number) => void;
  onSelectMitra: (mitra: MitraInfo) => void;
  onResetFilters: () => void;
  onToggleCol: (key: string) => void;
  onResetCols: () => void;
  onRowClick?: (row: EnrichedRow) => void;
  footerActions?: React.ReactNode;
  emptyMessage?: string;
}

export default function MainCooperationTable({
  columns,
  visibleCols,
  sortConfig,
  onSort,
  colFilters,
  onColFilterChange,
  enrichedData,
  paginatedData,
  totalFilteredCount,
  currentPage,
  totalPages,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  onSelectMitra,
  onResetFilters,
  onToggleCol,
  onResetCols,
  onRowClick,
  footerActions,
  emptyMessage = 'Tidak ada data yang sesuai dengan filter.',
}: MainCooperationTableProps) {
  const [showColumnPanel, setShowColumnPanel] = useState(true);
  const [showAllSuggested, setShowAllSuggested] = useState(false);

  const hiddenColumns = columns.filter(c => !visibleCols.has(c.key));
  const visibleSuggested = showAllSuggested ? hiddenColumns : hiddenColumns.slice(0, 10);

  return (
    <div className="bg-white rounded-2xl border border-sky-100 shadow-xs overflow-hidden flex-1 flex flex-col min-h-0">
      <div className="flex flex-col lg:flex-row flex-1 min-h-0 relative">
        <div className="flex-1 min-w-0 overflow-x-auto overflow-y-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-max">
          {/* Table Header with clean SDGs sky styling */}
          <thead className="bg-sky-50/90 sticky top-0 z-20 border-b border-sky-200/80 shadow-xs backdrop-blur-xs">
            <tr>
              {columns.map(c => visibleCols.has(c.key) && (
                <th 
                  key={c.key} 
                  className="group/th p-3 font-bold text-sky-950 text-xs uppercase tracking-wider whitespace-nowrap cursor-pointer hover:bg-sky-100/70 transition-colors select-none border-b border-sky-200/80"
                  onClick={() => onSort(c.key)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span>{c.label}</span>
                    <div className="flex items-center gap-1">
                      <div className="flex flex-col">
                        {sortConfig.key === c.key ? (
                          sortConfig.direction === 'asc' 
                            ? <ArrowUp className="w-3.5 h-3.5 text-sky-600 stroke-[2.5]" /> 
                            : <ArrowDown className="w-3.5 h-3.5 text-sky-600 stroke-[2.5]" />
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 opacity-60" />
                        )}
                      </div>
                      {visibleCols.size > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCol(c.key);
                          }}
                          title={`Sembunyikan kolom ${c.label}`}
                          aria-label={`Sembunyikan kolom ${c.label}`}
                          className="opacity-50 group-hover/th:opacity-100 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded p-0.5 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </th>
              ))}
            </tr>
            {/* Secondary row for per-column filtering */}
            <tr className="bg-white/95 backdrop-blur-xs border-b border-slate-200 sticky top-[41px] z-10">
              {columns.map(c => visibleCols.has(c.key) && (
                <th key={`filter-${c.key}`} className="p-2 border-r border-slate-100 last:border-r-0">
                  {c.type === 'category' || c.type === 'status' ? (() => {
                    const currentVal = colFilters[c.key] || '';
                    const baseOptions = Array.from(new Set(enrichedData.map(d => getCellValue(d, c.key))))
                      .filter(Boolean)
                      .sort((a, b) => a.localeCompare(b, 'id'));
                    const options =
                      currentVal && !baseOptions.includes(currentVal)
                        ? [currentVal, ...baseOptions]
                        : baseOptions;
                    return (
                      <select
                        className="w-full p-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-normal"
                        value={currentVal}
                        onChange={(e) => onColFilterChange(c.key, e.target.value)}
                      >
                        <option value="">Semua</option>
                        {options.map(val => (
                          <option key={val} value={val}>{val}</option>
                        ))}
                      </select>
                    );
                  })() : (
                    <input 
                      type="text" 
                      placeholder={c.type === 'date' ? 'dd/mm/yyyy...' : 'Filter...'} 
                      className="w-full p-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-normal placeholder-slate-400"
                      value={colFilters[c.key] || ''}
                      onChange={(e) => onColFilterChange(c.key, e.target.value)}
                    />
                  )}
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body with clean zebra styling */}
          <tbody className="divide-y divide-slate-100 bg-white">
            {paginatedData.map((row) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`odd:bg-white even:bg-slate-50/40 hover:bg-sky-50/50 transition-colors group ${
                  onRowClick ? 'cursor-pointer' : ''
                }`}
              >
                {columns.map(c => {
                  if (!visibleCols.has(c.key)) return null;

                  let content: React.ReactNode = getCellValue(row, c.key);

                  if (['tanggal_penetapan', 'tanggal_mulai', 'tanggal_berakhir', 'tanggal_berakhir_mou'].includes(c.key)) {
                    content = formatDisplayDate(getCellValue(row, c.key));
                  }

                  if (c.key === 'nomor_dokumen') {
                    const linkDok = 'link_dokumen' in row ? row.link_dokumen : '';
                    const noDok = 'nomor_dokumen' in row ? row.nomor_dokumen : '';
                    content = linkDok ? (
                      <a 
                        href={linkDok} 
                        target="_blank" 
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-sky-600 font-semibold hover:text-sky-800 underline flex items-center gap-1 w-max"
                      >
                        {noDok || 'Buka Dokumen'}
                        <ExternalLink className="w-3 h-3 text-sky-400 inline" />
                      </a>
                    ) : (noDok || '-');
                  }

                  if (c.key === 'ref_mou') {
                    const refMou = 'ref_mou' in row ? row.ref_mou : '';
                    const refMouLink = 'ref_mou_link' in row ? row.ref_mou_link : '';
                    content = refMou ? (
                      refMouLink ? (
                        <a
                          href={refMouLink}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-sky-600 font-semibold hover:text-sky-800 underline inline-flex items-center gap-1 w-max"
                        >
                          {refMou}
                          <ExternalLink className="w-3 h-3 text-sky-400 inline" />
                        </a>
                      ) : refMou
                    ) : '-';
                  }

                  if (c.key === 'link_laporan_kegiatan') {
                    const laporanUrl = 'link_laporan_kegiatan' in row ? row.link_laporan_kegiatan : '';
                    content = laporanUrl ? (
                      <a
                        href={laporanUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-sky-600 font-semibold hover:text-sky-800 underline inline-flex items-center gap-1 w-max"
                      >
                        Lihat Laporan
                        <ExternalLink className="w-3 h-3 text-sky-400 inline" />
                      </a>
                    ) : '-';
                  }

                  if (c.key === 'pks_links') {
                    const links = 'pks_links' in row ? row.pks_links : [];
                    content = links.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 min-w-[110px] whitespace-normal">
                        {links.map((link, i) => {
                          const label = link.jenis_dokumen || 'PKS';
                          return (
                            <a
                              key={`${link.url}-${i}`}
                              href={link.url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title={
                                link.nomor_dokumen
                                  ? `Buka ${label} (${link.nomor_dokumen})`
                                  : `Buka ${label}`
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 transition-colors whitespace-nowrap"
                            >
                              <span>{label}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          );
                        })}
                      </div>
                    ) : '-';
                  }

                  if (c.key === 'unit_pelaksana') {
                    const unitList = 'unit_pelaksana' in row ? row.unit_pelaksana : [];
                    content = unitList.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 min-w-[200px] max-w-sm whitespace-normal">
                        {unitList.map((u, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200/80"
                          >
                            {u}
                          </span>
                        ))}
                      </div>
                    ) : '-';
                  }

                  if (c.key === 'units') {
                    const units = 'units' in row ? row.units : [];
                    content = units.length > 0 ? (
                      <ul className="list-disc list-inside space-y-0.5 text-xs text-slate-700 min-w-[180px] whitespace-normal">
                        {units.map((u, i) => (
                          <li key={i}>{u}</li>
                        ))}
                      </ul>
                    ) : '-';
                  }

                  if (c.key === 'ruang_lingkup' && 'ruang_lingkup_list' in row) {
                    const rlList = Array.isArray(row.ruang_lingkup_list)
                      ? row.ruang_lingkup_list
                      : [];
                    content = rlList.length > 0 ? (
                      <ol className="list-decimal list-outside pl-4 space-y-0.5 text-xs text-slate-700 leading-relaxed">
                        {rlList.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ol>
                    ) : '-';
                  }

                  if (c.type === 'currency') {
                    const rawVal = (row as unknown as Record<string, unknown>)[c.key];
                    const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
                    content = Number.isFinite(num) && num > 0 ? IDR_FORMATTER.format(num) : '-';
                  }

                  if (c.key === 'mitra' && 'mitras' in row) {
                    content = (
                      <div className="flex flex-wrap gap-1.5 min-w-[220px] max-w-sm whitespace-normal">
                        {row.mitras.map((m, i) => (
                          <button 
                            key={i}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectMitra(m);
                            }}
                            className="inline-flex items-center gap-1.5 max-w-full whitespace-normal break-words bg-white text-slate-700 px-2.5 py-1 rounded-lg text-xs font-semibold hover:bg-sky-50 hover:text-sky-800 hover:border-sky-300 transition-colors border border-slate-200 shadow-2xs text-left cursor-pointer"
                          >
                            <span className="min-w-0 break-words">{m.nama}</span>
                            <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          </button>
                        ))}
                      </div>
                    );
                  }

                  if (c.key === 'website_mitra') {
                    const site = 'website_mitra' in row ? row.website_mitra : '';
                    content = site ? (
                      <a
                        href={site.startsWith('http') ? site : `https://${site}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-sky-600 font-semibold hover:text-sky-800 underline inline-flex items-center gap-1 max-w-[220px] truncate"
                      >
                        <span className="truncate">{site}</span>
                        <ExternalLink className="w-3 h-3 text-sky-400 shrink-0" />
                      </a>
                    ) : '-';
                  }

                  if (c.key === 'jumlah_dokumen' || c.key === 'jumlah_kegiatan' || c.key === 'jumlah_mou_aktif') {
                    const rawCount = (row as unknown as Record<string, unknown>)[c.key];
                    const numCount = typeof rawCount === 'number' ? rawCount : Number(rawCount) || 0;
                    content = (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200/80 tabular-nums">
                        {numCount}
                      </span>
                    );
                  }

                  if (c.key === 'status_mou') {
                    const stMou = 'status_mou' in row ? row.status_mou : 'Tanpa MoU';
                    const primaryLink = 'dokumen_links' in row ? row.dokumen_links[0] : undefined;
                    const badgeStyle =
                      stMou === 'Sudah MoU'
                        ? {
                            badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                            hover: 'hover:bg-indigo-100 hover:border-indigo-300',
                            dot: 'bg-indigo-500',
                            label: 'Sudah MoU',
                          }
                        : {
                            badge: 'bg-slate-100 text-slate-600 border-slate-200',
                            hover: 'hover:bg-slate-200/80 hover:border-slate-300',
                            dot: 'bg-slate-400',
                            label: 'Tanpa MoU',
                          };
                    content = primaryLink ? (
                      <a
                        href={primaryLink.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title={
                          primaryLink.nomor_dokumen
                            ? `${primaryLink.label} (${primaryLink.nomor_dokumen})`
                            : primaryLink.label
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors whitespace-nowrap ${badgeStyle.badge} ${badgeStyle.hover}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`} />
                        <span>{badgeStyle.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-80" />
                      </a>
                    ) : (
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeStyle.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`} />
                        {badgeStyle.label}
                      </span>
                    );
                  }

                  if (c.key === 'status_kerjasama') {
                    const st = 'status_kerjasama' in row ? row.status_kerjasama : 'None';
                    const badgeStyle =
                      st === 'Active'
                        ? { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Aktif' }
                        : st === 'Expired'
                        ? { badge: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500', label: 'Berakhir' }
                        : { badge: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400', label: 'Belum Ada' };
                    content = (
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeStyle.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`} />
                        {badgeStyle.label}
                      </span>
                    );
                  }

                  if (c.key === 'nama') {
                    content = (
                      <span className="font-semibold text-slate-800">{'nama' in row ? row.nama : ''}</span>
                    );
                  }

                  if (c.key === 'status') {
                    const style = getStatusStyle(row.status);
                    content = (
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${style.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {style.label}
                      </span>
                    );
                  }

                  const isTextHeavy = [
                    'tentang',
                    'deskripsi',
                    'judul_dokumen',
                    'ruang_lingkup',
                    'nomor_mou',
                    'unit_terafiliasi',
                    'nama_kegiatan',
                    'deskripsi_kegiatan',
                    'sasaran_kegiatan',
                    'indikator_kinerja',
                    'nama',
                    'kategori',
                    'alamat',
                  ].includes(c.key);
                  
                  return (
                    <td key={c.key} className={`p-3 text-xs sm:text-sm text-slate-700 ${isTextHeavy ? 'min-w-[250px] max-w-[400px] whitespace-normal break-words leading-relaxed' : 'whitespace-nowrap'}`}>
                      {content || '-'}
                    </td>
                  );
                })}
              </tr>
            ))}
            
            {paginatedData.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="p-12 text-center text-slate-400 bg-white">
                  <div className="flex flex-col items-center gap-3">
                    <Search className="w-10 h-10 text-slate-300" />
                    <p className="text-base font-semibold text-slate-600">{emptyMessage}</p>
                    <button
                      onClick={onResetFilters}
                      className="px-4 py-1.5 bg-sky-50 text-sky-700 border border-sky-200 rounded-lg text-xs font-semibold hover:bg-sky-100 transition-colors cursor-pointer"
                    >
                      Reset Pencarian
                    </button>
                  </div>
                </td>
              </tr>
            )}
            </tbody>
          </table>
        </div>

        {/* SciSpace-style Right "Tambah Kolom" Panel */}
        {showColumnPanel ? (
          <aside
            aria-label="Tambah Kolom Tabel"
            className="w-full lg:w-[225px] xl:w-[240px] shrink-0 border-t lg:border-t-0 lg:border-l border-sky-100 bg-slate-50/50 flex flex-col"
          >
            <div className="px-3.5 py-3 border-b border-sky-100/80 bg-sky-50/50 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-sky-950 uppercase tracking-wider">
                Tambah Kolom
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onResetCols}
                  title="Reset kolom ke default"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold text-slate-500 hover:text-sky-700 hover:bg-sky-100/70 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowColumnPanel(false)}
                  title="Tutup panel Tambah Kolom"
                  aria-label="Tutup panel Tambah Kolom"
                  className="p-1 rounded-md text-slate-400 hover:text-sky-700 hover:bg-sky-100/70 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3 flex-1 overflow-y-auto custom-scrollbar">
              <div className="text-[11px] font-semibold text-slate-500 mb-2">
                Kolom Tersedia ({hiddenColumns.length})
              </div>

              {hiddenColumns.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Semua kolom sudah ditampilkan.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {visibleSuggested.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => onToggleCol(c.key)}
                      title={`Tampilkan kolom ${c.label}`}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-800 transition-colors cursor-pointer group"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-600 shrink-0" />
                      <span className="truncate">{c.label}</span>
                    </button>
                  ))}

                  {hiddenColumns.length > 10 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSuggested((v) => !v)}
                      className="mt-1.5 px-2 py-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
                    >
                      {showAllSuggested
                        ? 'Lebih sedikit'
                        : `Tampilkan ${hiddenColumns.length - 10} lainnya`}
                    </button>
                  )}
                </div>
              )}
            </div>
          </aside>
        ) : (
          <div className="lg:w-10 shrink-0 border-t lg:border-t-0 lg:border-l border-sky-100 bg-sky-50/40 flex items-center justify-center p-1.5">
            <button
              type="button"
              onClick={() => setShowColumnPanel(true)}
              title="Buka panel Tambah Kolom"
              aria-label="Buka panel Tambah Kolom"
              className="flex lg:flex-col items-center gap-1.5 px-2.5 py-1.5 lg:px-1.5 lg:py-2.5 rounded-xl bg-white border border-sky-200/80 text-slate-600 hover:text-sky-700 hover:border-sky-300 hover:bg-sky-50 shadow-2xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-sky-600" />
              {hiddenColumns.length > 0 && (
                <span className="px-1 py-0.2 rounded-full bg-sky-100 text-sky-700 text-[10px] font-bold leading-tight">
                  {hiddenColumns.length}
                </span>
              )}
              <span className="lg:hidden text-xs font-semibold">Tambah Kolom</span>
            </button>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-600">
        <div>
          Menampilkan <span className="font-bold text-slate-800">{totalFilteredCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}</span> sampai <span className="font-bold text-slate-800">{Math.min(currentPage * itemsPerPage, totalFilteredCount)}</span> dari <span className="font-bold text-slate-800">{totalFilteredCount}</span> data
        </div>

        {footerActions && (
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {footerActions}
          </div>
        )}

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span>Tampilkan</span>
            <select 
              className="border border-slate-300 bg-white rounded-lg text-xs sm:text-sm p-1.5 text-slate-800 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              value={itemsPerPage}
              onChange={e => onItemsPerPageChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>baris</span>
          </div>

          <div className="flex items-center gap-1">
            <button 
              disabled={currentPage === 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-sky-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-slate-700 px-3">
              Hal {currentPage} dari {totalPages}
            </span>
            <button 
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-sky-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-2xs cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
