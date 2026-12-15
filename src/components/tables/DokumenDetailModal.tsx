'use client';

import React from 'react';
import {
  XCircle,
  ExternalLink,
  Info,
  FileText,
  Building2,
  GitBranch,
  Handshake,
  Calendar,
} from 'lucide-react';
import type { JoinedDokumen, JoinedKegiatan, MitraInfo } from '@/types';
import { checkStatus, formatDisplayDate, parseDateForSort } from '@/lib/dateUtils';
import { splitMulti } from '@/lib/statsFilter';
import { getStatusStyle } from '@/lib/theme';

interface DokumenDetailModalProps {
  dokumen: (JoinedDokumen & { status: string }) | null;
  allDocuments: JoinedDokumen[];
  allActivities: JoinedKegiatan[];
  onClose: () => void;
  onSelectMitra: (mitra: MitraInfo) => void;
  onSelectDokumen: (dok: JoinedDokumen & { status: string }) => void;
  onSelectKegiatan: (keg: JoinedKegiatan & { status: string }) => void;
}

function getJenisDokumenStyle(jenis: string): string {
  const norm = jenis.trim().toUpperCase();
  if (norm === 'MOU') {
    return 'bg-indigo-100 text-indigo-800 border-indigo-200/80';
  }
  if (norm === 'PKS') {
    return 'bg-emerald-100 text-emerald-800 border-emerald-200/80';
  }
  if (norm === 'RENCANA IMPLEMENTASI' || norm === 'IA') {
    return 'bg-amber-100 text-amber-800 border-amber-200/80';
  }
  if (norm === 'KONTRAK') {
    return 'bg-violet-100 text-violet-800 border-violet-200/80';
  }
  if (norm === 'PSM') {
    return 'bg-cyan-100 text-cyan-800 border-cyan-200/80';
  }
  return 'bg-sky-100 text-sky-800 border-sky-200/80';
}

export default function DokumenDetailModal({
  dokumen,
  allDocuments,
  allActivities,
  onClose,
  onSelectMitra,
  onSelectDokumen,
  onSelectKegiatan,
}: DokumenDetailModalProps) {
  if (!dokumen) return null;

  const statusStyle = getStatusStyle(dokumen.status);
  const jenisNorm = (dokumen.jenis_dokumen ?? '').trim().toUpperCase();
  const isMou = jenisNorm === 'MOU';
  const isPks = jenisNorm === 'PKS';

  const headerTitle = (dokumen.judul_dokumen || dokumen.tentang || '').trim();
  const showTentangTile =
    Boolean(dokumen.tentang?.trim()) &&
    dokumen.tentang.trim().toUpperCase() !== headerTitle.toUpperCase();

  const ruangLingkupItems = dokumen.ruang_lingkup_list?.length
    ? dokumen.ruang_lingkup_list
    : splitMulti(dokumen.ruang_lingkup);
  const kategoriItems = splitMulti(dokumen.program);
  const unitItems = splitMulti(dokumen.unit_terafiliasi);

  const parentDoc = dokumen.ref_dokumen_induk
    ? allDocuments.find((d) => d.id === dokumen.ref_dokumen_induk)
    : undefined;
  const parentDocStatus = parentDoc ? checkStatus(parentDoc.tanggal_berakhir) : null;

  const parentMitraNames = new Set(
    dokumen.mitras.map((m) => m.nama.trim().toUpperCase()).filter(Boolean)
  );

  const childDocuments = allDocuments.filter(
    (d) => d.ref_dokumen_induk && d.ref_dokumen_induk === dokumen.id
  );
  const showChildSection = isMou || isPks || childDocuments.length > 0;
  const childSectionTitle = isMou
    ? `Dokumen Turunan — PKS / Perjanjian (${childDocuments.length})`
    : isPks
      ? `Dokumen Turunan — IA / Rencana Implementasi (${childDocuments.length})`
      : `Dokumen Turunan (${childDocuments.length})`;

  const linkedActivities = allActivities
    .filter((k) => k.linked_dokumen.some((ld) => ld.id === dokumen.id))
    .sort((a, b) => parseDateForSort(b.tanggal_mulai) - parseDateForSort(a.tanggal_mulai));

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
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getJenisDokumenStyle(
                  dokumen.jenis_dokumen || ''
                )}`}
              >
                {dokumen.jenis_dokumen || 'Dokumen'}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {dokumen.judul_dokumen || dokumen.tentang || 'Detail Dokumen Kerja Sama'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail dokumen"
            className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto custom-scrollbar">
          {/* Section 1: Informasi Dokumen */}
          <section className="space-y-3">
            <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider border-b border-slate-100 pb-1.5">
              Informasi Dokumen
            </h4>

            {/* Tentang (hanya tampil jika berbeda dari judul header) */}
            {showTentangTile && (
              <div className="grid grid-cols-1 gap-3 text-xs">
                <InfoTile label="Tentang" value={dokumen.tentang} />
              </div>
            )}

            {/* Dokumen Induk (jika dokumen turunan) */}
            {parentDoc && parentDocStatus && (
              <div
                onClick={() => onSelectDokumen({ ...parentDoc, status: parentDocStatus })}
                className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200/80 hover:border-indigo-300 hover:bg-indigo-50/80 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                      Dokumen Induk
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getJenisDokumenStyle(
                        parentDoc.jenis_dokumen || ''
                      )}`}
                    >
                      {parentDoc.jenis_dokumen || 'Dokumen'}
                    </span>
                    {parentDoc.nomor_dokumen && (
                      <span className="text-xs font-semibold text-slate-700">
                        {parentDoc.nomor_dokumen}
                      </span>
                    )}
                  </div>
                  {(parentDoc.tentang || parentDoc.judul_dokumen) && (
                    <p className="text-xs font-medium text-slate-800 line-clamp-2">
                      {parentDoc.tentang || parentDoc.judul_dokumen}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDokumen({ ...parentDoc, status: parentDocStatus });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>Lihat Detail</span>
                </button>
              </div>
            )}

            {/* Mitra & Wilayah Mitra */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Mitra
                </p>
                {dokumen.mitras.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {dokumen.mitras.map((m, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onSelectMitra(m)}
                        className="inline-flex items-center gap-1.5 max-w-full whitespace-normal break-words bg-white text-slate-700 px-2.5 py-1 rounded-lg text-xs font-semibold hover:bg-sky-50 hover:text-sky-800 hover:border-sky-300 transition-colors border border-slate-200 shadow-2xs text-left cursor-pointer"
                      >
                        <span className="min-w-0 break-words">{m.nama}</span>
                        <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-600 font-medium">-</p>
                )}
              </div>

              <InfoTile label="Wilayah Mitra" value={dokumen.wilayah_kerjasama || '-'} />
            </div>

            {/* Nomor Dokumen POLNEP & Mitra */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Nomor Dokumen POLNEP
                </p>
                <p className="text-slate-800 font-semibold break-all">
                  {dokumen.nomor_dokumen || '-'}
                </p>
              </div>

              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Nomor Dokumen Mitra
                </p>
                <p className="text-slate-800 font-semibold break-all">
                  {dokumen.nomor_dokumen_mitra || '-'}
                </p>
              </div>
            </div>

            {/* Scan Dokumen PDF GDrive Banner */}
            <div className="bg-sky-50/60 p-3.5 rounded-xl border border-sky-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Scan Dokumen PDF (GDrive)</p>
                  <p className="text-[11px] text-slate-500">
                    {dokumen.link_dokumen
                      ? 'Tautan file scan dokumen kerja sama tersedia'
                      : 'Tautan scan dokumen tidak tersedia'}
                  </p>
                </div>
              </div>
              {dokumen.link_dokumen && (
                <a
                  href={dokumen.link_dokumen}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
                >
                  <span>Buka Scan PDF</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {/* Status & Tanggal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Status
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusStyle.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                  {statusStyle.label}
                </span>
              </div>
              <InfoTile label="Tgl Penetapan" value={formatDisplayDate(dokumen.tanggal_penetapan)} />
              <InfoTile label="Tgl Mulai" value={formatDisplayDate(dokumen.tanggal_mulai)} />
              <InfoTile label="Tgl Berakhir" value={formatDisplayDate(dokumen.tanggal_berakhir)} />
            </div>

            {/* Deskripsi */}
            <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Deskripsi
              </p>
              <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                {dokumen.deskripsi || '-'}
              </p>
            </div>

            {/* Ruang Lingkup (MoU) / Kategori Kerja Sama (PKS) & Unit Terafiliasi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(isMou || isPks) && (
                <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    {isMou ? 'Ruang Lingkup' : 'Kategori Kerja Sama'}
                  </p>
                  {isMou ? (
                    ruangLingkupItems.length > 0 ? (
                      <ol className="list-decimal list-outside pl-4 space-y-1 text-slate-700 font-medium">
                        {ruangLingkupItems.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-slate-600 font-medium">-</p>
                    )
                  ) : kategoriItems.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {kategoriItems.map((item) => (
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
              )}

              <div
                className={`bg-slate-50/80 p-3 rounded-xl border border-slate-200/80 ${
                  !isMou && !isPks ? 'sm:col-span-2' : ''
                }`}
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-sky-600" />
                  Daftar Unit yang Terafiliasi
                </p>
                {unitItems.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 text-slate-700 font-medium">
                    {unitItems.map((u, idx) => (
                      <li key={idx}>{u}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-600 font-medium">-</p>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Dokumen Turunan (PKS dari MoU, IA dari PKS) */}
          {showChildSection && (
            <section className="space-y-2.5">
              <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-sky-600" />
                {childSectionTitle}
              </h4>

              {childDocuments.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  {isMou
                    ? 'Belum ada dokumen turunan PKS untuk MoU ini.'
                    : 'Belum ada dokumen turunan IA / Rencana Implementasi untuk PKS ini.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {childDocuments.map((child) => {
                    const childStatus = checkStatus(child.tanggal_berakhir);
                    const childStatusStyle = getStatusStyle(childStatus);
                    const childMitras = child.mitras.map((m) => m.nama.trim()).filter(Boolean);
                    const showChildMitra =
                      childMitras.length > 0 &&
                      (parentMitraNames.size === 0 ||
                        childMitras.some((n) => !parentMitraNames.has(n.toUpperCase())) ||
                        childMitras.length !== parentMitraNames.size);

                    return (
                      <div
                        key={child.id}
                        onClick={() => onSelectDokumen({ ...child, status: childStatus })}
                        className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 transition-colors cursor-pointer space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${getJenisDokumenStyle(
                                child.jenis_dokumen || ''
                              )}`}
                            >
                              {child.jenis_dokumen || 'Dokumen'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${childStatusStyle.badge}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${childStatusStyle.dot}`} />
                              {childStatusStyle.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectDokumen({ ...child, status: childStatus });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Info className="w-3.5 h-3.5" />
                              <span>Lihat Detail</span>
                            </button>

                            {child.link_dokumen ? (
                              <a
                                href={child.link_dokumen}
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

                        {(child.tentang || child.judul_dokumen) && (
                          <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                            {child.tentang || child.judul_dokumen}
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1 border-t border-slate-200/70">
                          {showChildMitra && (
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                Mitra Dokumen
                              </span>
                              <span className="text-slate-700 font-medium">
                                {childMitras.join(', ')}
                              </span>
                            </div>
                          )}
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Masa Berlaku
                            </span>
                            <span className="text-slate-700 font-medium">
                              {formatDisplayDate(child.tanggal_mulai)} –{' '}
                              {formatDisplayDate(child.tanggal_berakhir)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Nomor Dokumen POLNEP
                            </span>
                            <span className="text-slate-700 font-medium break-all">
                              {child.nomor_dokumen || '-'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Nomor Dokumen Mitra
                            </span>
                            <span className="text-slate-700 font-medium break-all">
                              {child.nomor_dokumen_mitra || '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Section 3: Kegiatan Terkait */}
          <section className="space-y-2.5">
            <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
              <Handshake className="w-3.5 h-3.5 text-sky-600" />
              Kegiatan Terkait ({linkedActivities.length})
            </h4>

            {linkedActivities.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                Belum ada kegiatan kerja sama yang terhubung dengan dokumen ini.
              </p>
            ) : (
              <div className="space-y-3">
                {linkedActivities.map((keg) => {
                  const kegStatus = checkStatus(keg.tanggal_berakhir);
                  const kegStatusStyle = getStatusStyle(kegStatus);

                  return (
                    <div
                      key={keg.id}
                      onClick={() => onSelectKegiatan({ ...keg, status: kegStatus })}
                      className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 transition-colors cursor-pointer space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {keg.program && (
                              <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[11px] font-bold">
                                {keg.program}
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${kegStatusStyle.badge}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${kegStatusStyle.dot}`} />
                              {kegStatusStyle.label}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                            {keg.nama_kegiatan || '-'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectKegiatan({ ...keg, status: kegStatus });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>Lihat Detail</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1 border-t border-slate-200/70">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {formatDisplayDate(keg.tanggal_mulai)} –{' '}
                            {formatDisplayDate(keg.tanggal_berakhir)}
                          </span>
                        </span>
                        {keg.units.length > 0 && (
                          <span className="text-slate-500">
                            Unit:{' '}
                            <span className="font-medium text-slate-700">
                              {keg.units.join(', ')}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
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
      <p className="text-slate-800 font-semibold leading-relaxed">{value}</p>
    </div>
  );
}
