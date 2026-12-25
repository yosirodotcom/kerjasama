'use client';

import React from 'react';
import {
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  Handshake,
  XCircle,
} from 'lucide-react';
import type {
  JoinedDokumen,
  JoinedKegiatan,
  MitraInfo,
  PotensiKerjaSamaRow,
} from '@/types';
import { checkStatus, formatDisplayDate } from '@/lib/dateUtils';

interface PotensiDetailModalProps {
  row: PotensiKerjaSamaRow | null;
  allDocuments: JoinedDokumen[];
  allActivities: JoinedKegiatan[];
  onClose: () => void;
  onSelectMitra: (mitra: MitraInfo) => void;
  onSelectDokumen: (dok: JoinedDokumen & { status: string }) => void;
  onSelectKegiatan: (keg: JoinedKegiatan & { status: string }) => void;
}

function getStatusBadge(status: PotensiKerjaSamaRow['status_potensi']) {
  if (status === 'Potensi') {
    return {
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      label: 'Potensi (Belum Terlaksana)',
    };
  }
  if (status === 'Terealisasi') {
    return {
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'Sudah Terealisasi',
    };
  }
  return {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
    label: 'Tanpa MoU',
  };
}

export default function PotensiDetailModal({
  row,
  allDocuments,
  allActivities,
  onClose,
  onSelectMitra,
  onSelectDokumen,
  onSelectKegiatan,
}: PotensiDetailModalProps) {
  if (!row) return null;

  const badge = getStatusBadge(row.status_potensi);
  const primaryMitra = row.mitras[0];

  const handleOpenDokumen = (id: string) => {
    const found = allDocuments.find((d) => d.id === id);
    if (!found) return;
    onSelectDokumen({ ...found, status: checkStatus(found.tanggal_berakhir) });
  };

  const handleOpenKegiatan = (id: string) => {
    const found = allActivities.find((k) => k.id === id);
    if (!found) return;
    onSelectKegiatan({ ...found, status: checkStatus(found.tanggal_berakhir) });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-sky-100 max-w-3xl w-full overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-sky-100 flex justify-between items-start gap-4 bg-gradient-to-r from-sky-50/80 to-white">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.badge}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                {badge.label}
              </span>
              {row.wilayah_kerjasama && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  {row.wilayah_kerjasama}
                </span>
              )}
              {row.kategori_mitra && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80">
                  {row.kategori_mitra}
                </span>
              )}
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {row.ruang_lingkup}
            </h3>

            {primaryMitra ? (
              <button
                type="button"
                onClick={() => onSelectMitra(primaryMitra)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 hover:underline cursor-pointer text-left"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>{row.mitra_nama}</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Building2 className="w-4 h-4 shrink-0" />
                <span>{row.mitra_nama}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer shrink-0"
          >
            <XCircle className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 custom-scrollbar">
          {/* Section 1: MoU Aktif Terkait */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>MoU Aktif Terkait ({row.mou_list.length})</span>
              </h4>
            </div>

            {row.mou_list.length === 0 ? (
              <div className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-4 py-4 text-xs text-slate-600">
                Belum ditemukan MoU aktif yang mencantumkan ruang lingkup{' '}
                <span className="font-semibold text-slate-800">{row.ruang_lingkup}</span>{' '}
                bersama mitra ini.
              </div>
            ) : (
              <div className="space-y-2">
                {row.mou_list.map((mou) => (
                  <div
                    key={mou.id}
                    onClick={() => handleOpenDokumen(mou.id)}
                    className="rounded-xl border border-slate-200 hover:border-sky-300 bg-white hover:bg-sky-50/40 p-3.5 transition-all cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-full">
                            MoU
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {mou.nomor_dokumen || 'Tanpa Nomor'}
                          </span>
                        </div>
                        {mou.tentang && (
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {mou.tentang}
                          </p>
                        )}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {formatDisplayDate(mou.tanggal_mulai)} –{' '}
                            {formatDisplayDate(mou.tanggal_berakhir)}
                          </span>
                        </div>
                      </div>

                      {mou.link_dokumen && (
                        <a
                          href={mou.link_dokumen}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg px-2.5 py-1 shrink-0"
                        >
                          <span>Dokumen</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Realisasi Kegiatan Terkait */}
          <section className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Handshake className="w-4 h-4 text-emerald-600" />
              <span>Realisasi Kegiatan Terkait ({row.kegiatan_list.length})</span>
            </h4>

            {row.kegiatan_list.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/40 px-4 py-4 text-xs text-slate-600">
                Belum ada kegiatan yang tercatat untuk ruang lingkup{' '}
                <span className="font-semibold text-slate-800">{row.ruang_lingkup}</span>{' '}
                bersama mitra ini — peluang potensial untuk ditindaklanjuti.
              </div>
            ) : (
              <div className="space-y-2">
                {row.kegiatan_list.map((keg) => (
                  <div
                    key={keg.id}
                    onClick={() => handleOpenKegiatan(keg.id)}
                    className="rounded-xl border border-slate-200 hover:border-emerald-300 bg-white hover:bg-emerald-50/30 p-3.5 transition-all cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {keg.jenis_dokumen && (
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                            {keg.jenis_dokumen}
                          </span>
                        )}
                        <span className="text-xs font-bold text-slate-800">
                          {keg.nama_kegiatan || 'Kegiatan Tanpa Judul'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatDisplayDate(keg.tanggal_mulai)} –{' '}
                          {formatDisplayDate(keg.tanggal_berakhir)}
                        </span>
                        {keg.units.length > 0 && (
                          <span className="truncate max-w-md">
                            Unit: {keg.units.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
