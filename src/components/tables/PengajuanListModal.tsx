'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Maximize2,
  Minimize2,
  Minus,
  Square,
  X,
} from 'lucide-react';
import type { MitraInfo, PengajuanModalStatus, PengajuanSummary } from '@/types';
import { formatDisplayDate, parseDateForSort } from '@/lib/dateUtils';
import PengajuanTimelineModal from './PengajuanTimelineModal';

type WindowSize = 'normal' | 'maximized' | 'minimized';

interface PengajuanListModalProps {
  status: PengajuanModalStatus | null;
  items: PengajuanSummary[];
  periodLabel: string;
  onClose: () => void;
  onSelectMitra: (mitra: MitraInfo) => void;
}

const STATUS_META: Record<
  PengajuanModalStatus,
  { label: string; badgeClass: string; headerGradient: string; dotClass: string }
> = {
  'ON PROCESS': {
    label: 'On Process',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    headerGradient: 'from-sky-50/90 to-white',
    dotClass: 'bg-sky-500',
  },
  STAGNAN: {
    label: 'Stagnan',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    headerGradient: 'from-amber-50/90 to-white',
    dotClass: 'bg-amber-500',
  },
  DISCONTINUED: {
    label: 'Discontinued',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    headerGradient: 'from-rose-50/90 to-white',
    dotClass: 'bg-rose-500',
  },
};

function getJenisDokumenStyle(jenis: string): string {
  const norm = jenis.trim().toUpperCase();
  if (norm === 'MOU') return 'bg-indigo-100 text-indigo-800 border-indigo-200/80';
  if (norm === 'PKS') return 'bg-emerald-100 text-emerald-800 border-emerald-200/80';
  if (norm === 'RENCANA IMPLEMENTASI' || norm === 'IA') return 'bg-amber-100 text-amber-800 border-amber-200/80';
  if (norm === 'KONTRAK') return 'bg-violet-100 text-violet-800 border-violet-200/80';
  if (norm === 'PSM') return 'bg-cyan-100 text-cyan-800 border-cyan-200/80';
  return 'bg-sky-100 text-sky-800 border-sky-200/80';
}

export default function PengajuanListModal({
  status,
  items,
  periodLabel,
  onClose,
  onSelectMitra,
}: PengajuanListModalProps) {
  const [windowState, setWindowState] = useState<{
    status: PengajuanModalStatus | null;
    size: WindowSize;
  }>({ status, size: 'normal' });

  const windowSize: WindowSize =
    windowState.status === status ? windowState.size : 'normal';
  const setWindowSize = (size: WindowSize) => setWindowState({ status, size });

  const [selectedTimelineState, setSelectedTimelineState] = useState<{
    status: PengajuanModalStatus | null;
    item: PengajuanSummary | null;
  }>({ status, item: null });
  const selectedTimelineItem =
    selectedTimelineState.status === status ? selectedTimelineState.item : null;
  const setSelectedTimelineItem = (item: PengajuanSummary | null) =>
    setSelectedTimelineState({ status, item });

  useEffect(() => {
    if (!status) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !selectedTimelineItem) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, selectedTimelineItem, onClose]);

  const filtered = useMemo(() => {
    if (!status) return [];
    return items
      .filter((p) => (p.status_pengajuan || '').trim().toUpperCase() === status)
      .sort((a, b) => parseDateForSort(b.tanggal_pengajuan) - parseDateForSort(a.tanggal_pengajuan));
  }, [items, status]);

  if (!status) return null;

  const meta = STATUS_META[status];
  const isMaximized = windowSize === 'maximized';

  if (windowSize === 'minimized') {
    return (
      <div
        className={`fixed bottom-4 right-4 z-[90] w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-2xl border border-sky-200 overflow-hidden`}
      >
        <div
          className={`px-3.5 py-2.5 flex items-center justify-between gap-2 bg-gradient-to-r ${meta.headerGradient}`}
        >
          <button
            type="button"
            onClick={() => setWindowSize('normal')}
            title="Kembalikan ukuran normal"
            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotClass}`} />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 group-hover:text-sky-700 truncate">
                Daftar Pengajuan — {meta.label}
              </div>
              <div className="text-[10px] font-medium text-slate-500">
                {filtered.length} Pengajuan • {periodLabel}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setWindowSize('normal')}
              title="Kembalikan ukuran normal"
              aria-label="Kembalikan ukuran normal"
              className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setWindowSize('maximized')}
              title="Besarkan jendela"
              aria-label="Besarkan jendela"
              className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Tutup"
              aria-label="Tutup daftar pengajuan"
              className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
    <div
      onClick={onClose}
      className={`fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[90] flex items-center justify-center ${
        isMaximized ? 'p-1.5 sm:p-2.5' : 'p-4'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white shadow-2xl border border-sky-100 overflow-hidden flex flex-col transition-all duration-200 ${
          isMaximized
            ? 'w-full h-full max-w-none max-h-none rounded-xl'
            : 'max-w-6xl w-full max-h-[85vh] rounded-2xl'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b border-sky-100 flex justify-between items-start gap-4 bg-gradient-to-r ${meta.headerGradient}`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                {meta.label}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {filtered.length} Pengajuan • {periodLabel}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              Daftar Pengajuan — {meta.label}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setWindowSize('minimized')}
              title="Kecilkan jendela"
              aria-label="Kecilkan jendela"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setWindowSize(isMaximized ? 'normal' : 'maximized')}
              title={isMaximized ? 'Kembalikan ukuran normal' : 'Besarkan jendela'}
              aria-label={isMaximized ? 'Kembalikan ukuran normal' : 'Besarkan jendela'}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors cursor-pointer"
            >
              {isMaximized ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Tutup"
              aria-label="Tutup daftar pengajuan"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Table Body */}
        <div className="flex-1 overflow-auto custom-scrollbar bg-white">
          {filtered.length === 0 ? (
            <div className="py-16 px-4 text-center text-xs text-slate-500">
              <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              Tidak ada pengajuan berstatus <span className="font-semibold">{meta.label}</span> pada periode {periodLabel}.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-sky-50/95 backdrop-blur-xs border-b border-sky-200/80">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center font-bold text-sky-950 uppercase tracking-wider text-[11px]">
                    No
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap font-bold text-sky-950 uppercase tracking-wider text-[11px]">
                    Tanggal
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap font-bold text-sky-950 uppercase tracking-wider text-[11px]">
                    Jenis Dokumen
                  </th>
                  <th className="py-2.5 px-3 min-w-[260px] max-w-[420px] font-bold text-sky-950 uppercase tracking-wider text-[11px]">
                    Judul &amp; Tentang
                  </th>
                  <th className="py-2.5 px-3 min-w-[160px] font-bold text-sky-950 uppercase tracking-wider text-[11px]">
                    PIC Inisiator
                  </th>
                  <th className="py-2.5 px-3 min-w-[180px] font-bold text-sky-950 uppercase tracking-wider text-[11px]">
                    Nama Mitra
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-center font-bold text-sky-950 uppercase tracking-wider text-[11px]">
                    Surat Permohonan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item, idx) => {
                  const judul = item.judul_dokumen?.trim() || '';
                  const tentang = item.tentang?.trim() || '';
                  const picPolnep = item.nama_inisiator?.trim() || '';
                  const picMitraList = Array.from(
                    new Set(
                      item.mitras
                        .map((m) => m.pic_mitra?.trim() || '')
                        .filter(Boolean)
                    )
                  );
                  const picMitra = picMitraList.join(', ');
                  const isMitraInisiator =
                    (item.inisiasi || '').trim().toUpperCase() === 'MITRA';
                  const picInisiator = isMitraInisiator
                    ? picMitra || picPolnep || '-'
                    : picPolnep || picMitra || '-';

                  const rawLink = item.link_pengajuan_kerjasama?.trim() || '';
                  const href = rawLink
                    ? /^https?:\/\//i.test(rawLink)
                      ? rawLink
                      : `https://${rawLink}`
                    : '';

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedTimelineItem(item)}
                      title="Klik baris untuk melihat timeline pengerjaan"
                      className="hover:bg-sky-50/50 transition-colors align-middle cursor-pointer"
                    >
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap font-medium text-slate-700 tabular-nums">
                        {formatDisplayDate(item.tanggal_pengajuan)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {item.jenis_dokumen?.trim() ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getJenisDokumenStyle(
                              item.jenis_dokumen
                            )}`}
                          >
                            {item.jenis_dokumen}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 min-w-[260px] max-w-[420px] text-slate-700 leading-snug">
                        {judul && tentang ? (
                          <>
                            <span className="font-semibold text-slate-900">{judul}</span>
                            <span className="text-slate-400"> — </span>
                            <span>{tentang}</span>
                          </>
                        ) : judul ? (
                          <span className="font-semibold text-slate-900">{judul}</span>
                        ) : tentang ? (
                          <span>{tentang}</span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 min-w-[160px] text-slate-700">
                        {picInisiator}
                      </td>
                      <td className="py-2.5 px-3 min-w-[180px]">
                        {item.mitras.length === 0 ? (
                          <span className="text-slate-400">-</span>
                        ) : (
                          item.mitras.map((mitra, mIdx) => (
                            <React.Fragment key={`${item.id}-${mitra.nama}-${mIdx}`}>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectMitra(mitra);
                                }}
                                title={`Klik untuk lihat detail mitra ${mitra.nama}`}
                                className="text-left text-sky-700 hover:text-sky-900 hover:underline font-medium cursor-pointer"
                              >
                                {mitra.nama}
                              </button>
                              {mIdx < item.mitras.length - 1 && (
                                <span className="text-slate-400">, </span>
                              )}
                            </React.Fragment>
                          ))
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-center">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 hover:text-sky-900 border border-sky-200 text-[11px] font-semibold transition-colors"
                          >
                            <span>Buka</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-sky-100 bg-white flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">
            Menampilkan <span className="font-bold text-slate-800">{filtered.length}</span> pengajuan
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
    <PengajuanTimelineModal
      item={selectedTimelineItem}
      onClose={() => setSelectedTimelineItem(null)}
      onSelectMitra={onSelectMitra}
    />
    </>
  );
}
