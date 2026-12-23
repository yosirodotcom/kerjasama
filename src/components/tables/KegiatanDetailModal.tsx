'use client';

import React, { useState } from 'react';
import {
  XCircle,
  ExternalLink,
  Info,
  FileText,
  ClipboardCheck,
  Wallet,
  Building2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import type { JoinedDokumen, JoinedKegiatan, MitraInfo } from '@/types';
import { checkStatus, formatDisplayDate } from '@/lib/dateUtils';
import { splitIku } from '@/lib/statsFilter';
import { getStatusStyle } from '@/lib/theme';
import KegiatanMediaGallery from './KegiatanMediaGallery';

interface KegiatanDetailModalProps {
  kegiatan: (JoinedKegiatan & { status: string }) | null;
  allDocuments: JoinedDokumen[];
  onClose: () => void;
  onSelectMitra: (mitra: MitraInfo) => void;
  onSelectDokumen: (dok: JoinedDokumen & { status: string }) => void;
}

const IDR_FORMATTER = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

function formatCurrency(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) return '-';
  return IDR_FORMATTER.format(val);
}

function formatSharePct(part: number | null | undefined, total: number | null | undefined): string | null {
  if (
    part === null ||
    part === undefined ||
    total === null ||
    total === undefined ||
    !Number.isFinite(part) ||
    !Number.isFinite(total) ||
    part <= 0 ||
    total <= 0
  ) {
    return null;
  }
  const pct = (part / total) * 100;
  return `${pct >= 10 ? pct.toFixed(0) : pct.toFixed(1)}% dari nilai kontrak`;
}

export default function KegiatanDetailModal({
  kegiatan,
  allDocuments,
  onClose,
  onSelectMitra,
  onSelectDokumen,
}: KegiatanDetailModalProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!kegiatan) return null;

  const statusStyle = getStatusStyle(kegiatan.status);
  const ikuList = splitIku(kegiatan.iku);
  const incomePct = formatSharePct(kegiatan.income_generate, kegiatan.nilai_kontrak);
  const alokasiPct = formatSharePct(kegiatan.alokasi_anggaran, kegiatan.nilai_kontrak);
  const kegiatanMitraNames = new Set(
    kegiatan.mitras.map((m) => m.nama.trim().toUpperCase()).filter(Boolean)
  );

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[100] flex items-center justify-center ${
        isFullscreen ? 'p-0' : 'p-4'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white shadow-2xl overflow-hidden flex flex-col transition-all ${
          isFullscreen
            ? 'rounded-none w-screen h-screen max-w-none max-h-screen border-0'
            : 'rounded-2xl border border-sky-100 max-w-3xl w-full max-h-[90vh]'
        }`}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-sky-100 shrink-0 flex justify-between items-start gap-4 bg-gradient-to-r from-sky-50/80 to-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {kegiatan.program && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200/80">
                  {kegiatan.program}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusStyle.badge}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                {statusStyle.label}
              </span>
              {kegiatan.wilayah_kerjasama && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  {kegiatan.wilayah_kerjasama}
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {kegiatan.nama_kegiatan || 'Detail Kegiatan Kerja Sama'}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? 'Perkecil jendela' : 'Perbesar penuh satu layar'}
              title={isFullscreen ? 'Perkecil jendela' : 'Perbesar penuh satu layar'}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-500 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail kegiatan"
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 p-5 sm:p-6 overflow-y-auto custom-scrollbar">
          <div className={isFullscreen ? 'max-w-5xl mx-auto w-full space-y-5' : 'space-y-5'}>
          {/* Galeri Foto & Video Dokumentasi */}
          <KegiatanMediaGallery
            key={kegiatan.id}
            media={kegiatan.media_kegiatan ?? []}
            driveFolderUrl={kegiatan.foto_kegiatan}
          />

          {/* Section 1: Detail Informasi Kegiatan */}
          <section className="space-y-3">
            <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider border-b border-slate-100 pb-1.5">
              Informasi Kegiatan
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <InfoTile label="Sub Kategori" value={kegiatan.sub_kategori || '-'} />
              <InfoTile label="Tgl Mulai" value={formatDisplayDate(kegiatan.tanggal_mulai)} />
              <InfoTile label="Tgl Berakhir" value={formatDisplayDate(kegiatan.tanggal_berakhir)} />
            </div>

            {/* IKU & Mitra */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Dukungan IKU
                </p>
                {ikuList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {ikuList.map((item) => (
                      <span
                        key={item}
                        className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 font-semibold text-[11px]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-600 font-medium">-</p>
                )}
              </div>

              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Mitra Terlibat
                </p>
                {kegiatan.mitras.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {kegiatan.mitras.map((m, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onSelectMitra(m)}
                        className="inline-flex items-center gap-1.5 bg-white text-slate-700 px-2.5 py-1 rounded-lg text-xs font-semibold hover:bg-sky-50 hover:text-sky-800 hover:border-sky-300 transition-colors border border-slate-200 shadow-2xs text-left cursor-pointer"
                      >
                        <span>{m.nama}</span>
                        <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-600 font-medium">-</p>
                )}
              </div>
            </div>

            {/* Deskripsi & Unit Pelaksana */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Deskripsi Kegiatan
                </p>
                <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                  {kegiatan.deskripsi_kegiatan || '-'}
                </p>
              </div>

              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-sky-600" />
                  Unit Pelaksana
                </p>
                {kegiatan.units.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 text-slate-700 font-medium">
                    {kegiatan.units.map((u, idx) => (
                      <li key={idx}>{u}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-600 font-medium">-</p>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Link Laporan Kegiatan */}
          <section className="bg-sky-50/60 p-3.5 rounded-xl border border-sky-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
                <ClipboardCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Laporan Kegiatan</p>
                <p className="text-[11px] text-slate-500">
                  {kegiatan.link_laporan_kegiatan
                    ? 'Tautan dokumen laporan pelaksanaan kegiatan tersedia'
                    : 'Belum ada tautan laporan kegiatan'}
                </p>
              </div>
            </div>
            {kegiatan.link_laporan_kegiatan && (
              <a
                href={kegiatan.link_laporan_kegiatan}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
              >
                <span>Buka Laporan Kegiatan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </section>

          {/* Section 3: Nilai Kontrak & Breakdown Anggaran */}
          <section className="space-y-2.5">
            <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-sky-600" />
              Nilai Kontrak &amp; Breakdown Anggaran
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-gradient-to-b from-sky-50/70 to-white border border-sky-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
                  Nilai Kontrak
                </p>
                <p className="text-base font-extrabold text-slate-900 mt-1">
                  {formatCurrency(kegiatan.nilai_kontrak)}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-gradient-to-b from-emerald-50/70 to-white border border-emerald-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Income Generate
                </p>
                <p className="text-base font-extrabold text-slate-900 mt-1">
                  {formatCurrency(kegiatan.income_generate)}
                </p>
                {incomePct && (
                  <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">{incomePct}</p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-gradient-to-b from-orange-50/70 to-white border border-orange-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-orange-800">
                  Alokasi Anggaran Kegiatan
                </p>
                <p className="text-base font-extrabold text-slate-900 mt-1">
                  {formatCurrency(kegiatan.alokasi_anggaran)}
                </p>
                {alokasiPct && (
                  <p className="text-[11px] font-semibold text-orange-700 mt-0.5">{alokasiPct}</p>
                )}
              </div>
            </div>
          </section>

          {/* Section 4: Dokumen Terkait */}
          <section className="space-y-2.5">
            <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-sky-600" />
              Dokumen Terkait ({kegiatan.linked_dokumen.length})
            </h4>

            {kegiatan.linked_dokumen.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                Belum ada dokumen kerja sama yang terhubung dengan kegiatan ini.
              </p>
            ) : (
              <div className="space-y-3">
                {kegiatan.linked_dokumen.map((doc) => {
                  const docStatus = checkStatus(doc.tanggal_berakhir);
                  const docStatusStyle = getStatusStyle(docStatus);
                  const fullDoc = allDocuments.find((d) => d.id === doc.id);
                  const docMitraNames = doc.mitra_names.map((n) => n.trim()).filter(Boolean);
                  const showDocMitra =
                    docMitraNames.length > 0 &&
                    (kegiatanMitraNames.size === 0 ||
                      docMitraNames.some((n) => !kegiatanMitraNames.has(n.toUpperCase())) ||
                      docMitraNames.length !== kegiatanMitraNames.size);

                  return (
                    <div
                      key={doc.id}
                      onClick={
                        fullDoc
                          ? () => onSelectDokumen({ ...fullDoc, status: docStatus })
                          : undefined
                      }
                      className={`p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-2.5 ${
                        fullDoc
                          ? 'cursor-pointer hover:border-sky-300 hover:bg-sky-50/40 transition-colors'
                          : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[11px] font-bold">
                            {doc.jenis_dokumen || 'Dokumen'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${docStatusStyle.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${docStatusStyle.dot}`} />
                            {docStatusStyle.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {fullDoc && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectDokumen({ ...fullDoc, status: docStatus });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Info className="w-3.5 h-3.5" />
                              <span>Lihat Detail</span>
                            </button>
                          )}

                          {doc.link_dokumen ? (
                            <a
                              href={doc.link_dokumen}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition-colors"
                            >
                              <span>Buka Scan PDF</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">
                              Scan PDF tidak tersedia
                            </span>
                          )}
                        </div>
                      </div>

                      {doc.tentang && (
                        <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                          {doc.tentang}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1 border-t border-slate-200/70">
                        {showDocMitra && (
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Mitra Dokumen
                            </span>
                            <span className="text-slate-700 font-medium">
                              {docMitraNames.join(', ')}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Masa Berlaku
                          </span>
                          <span className="text-slate-700 font-medium">
                            {formatDisplayDate(doc.tanggal_mulai)} –{' '}
                            {formatDisplayDate(doc.tanggal_berakhir)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Nomor Dokumen POLNEP
                          </span>
                          <span className="text-slate-700 font-medium break-all">
                            {doc.nomor_dokumen_polnep || '-'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Nomor Dokumen Mitra
                          </span>
                          <span className="text-slate-700 font-medium break-all">
                            {doc.nomor_dokumen_mitra || '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 shrink-0 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl font-semibold text-xs hover:bg-slate-100 transition-colors shadow-xs cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">{label}</p>
      <p className="text-slate-800 font-semibold">{value}</p>
    </div>
  );
}
