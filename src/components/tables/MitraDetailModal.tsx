'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, ExternalLink, FileText, Handshake, Info, MapPin, XCircle } from 'lucide-react';
import type {
  JoinedDokumen,
  JoinedKegiatan,
  JoinedMitra,
  MitraDokumenSummary,
  MitraInfo,
  MitraKegiatanSummary,
} from '@/types';
import { checkStatus, formatDisplayDate, parseDateForSort } from '@/lib/dateUtils';
import { getStatusStyle } from '@/lib/theme';

interface MitraDetailModalProps {
  mitra: (MitraInfo | JoinedMitra) | null;
  allMitras?: JoinedMitra[];
  allDocuments?: JoinedDokumen[];
  allActivities?: JoinedKegiatan[];
  onClose: () => void;
  onSelectDokumen?: (dok: JoinedDokumen & { status: string }) => void;
  onSelectKegiatan?: (keg: JoinedKegiatan & { status: string }) => void;
}

function isJoinedMitra(m: MitraInfo | JoinedMitra): m is JoinedMitra {
  return 'documents' in m && Array.isArray(m.documents);
}

export default function MitraDetailModal({
  mitra,
  allMitras = [],
  allDocuments = [],
  allActivities = [],
  onClose,
  onSelectDokumen,
  onSelectKegiatan,
}: MitraDetailModalProps) {
  const [tabState, setTabState] = useState<{ mitraKey: string; tab: 'dokumen' | 'kegiatan' }>({
    mitraKey: '',
    tab: 'dokumen',
  });
  const [failedCoverIds, setFailedCoverIds] = useState<Set<string>>(() => new Set());
  const currentMitraKey = mitra ? (mitra.id || mitra.nama) : '';
  const historyTab = tabState.mitraKey === currentMitraKey ? tabState.tab : 'dokumen';

  const resolvedData = useMemo(() => {
    if (!mitra) return null;

    const matchedJoined = isJoinedMitra(mitra)
      ? mitra
      : allMitras.find(
          (jm) =>
            (mitra.id && jm.id === mitra.id) ||
            jm.nama.trim().toUpperCase() === mitra.nama.trim().toUpperCase()
        );

    let documents: MitraDokumenSummary[] = matchedJoined?.documents ?? [];
    let activities: MitraKegiatanSummary[] = matchedJoined?.activities ?? [];

    if (!matchedJoined && (allDocuments.length > 0 || allActivities.length > 0)) {
      const targetName = mitra.nama.trim().toUpperCase();
      documents = allDocuments
        .filter((d) =>
          d.mitras.some(
            (m) => (mitra.id && m.id === mitra.id) || m.nama.trim().toUpperCase() === targetName
          )
        )
        .map((d) => ({
          id: d.id,
          jenis_dokumen: d.jenis_dokumen,
          nomor_dokumen: d.nomor_dokumen,
          tentang: d.tentang,
          tanggal_mulai: d.tanggal_mulai,
          tanggal_berakhir: d.tanggal_berakhir,
          status: checkStatus(d.tanggal_berakhir),
          link_dokumen: d.link_dokumen,
        }))
        .sort((a, b) => parseDateForSort(b.tanggal_mulai) - parseDateForSort(a.tanggal_mulai));

      activities = allActivities
        .filter((k) =>
          k.mitras.some(
            (m) => (mitra.id && m.id === mitra.id) || m.nama.trim().toUpperCase() === targetName
          )
        )
        .map((k) => ({
          id: k.id,
          nama_kegiatan: k.nama_kegiatan,
          program: k.program,
          tanggal_mulai: k.tanggal_mulai,
          tanggal_berakhir: k.tanggal_berakhir,
          status: checkStatus(k.tanggal_berakhir),
          units: k.units,
          cover_file_id: k.cover_file_id ?? null,
        }))
        .sort((a, b) => parseDateForSort(b.tanggal_mulai) - parseDateForSort(a.tanggal_mulai));
    }

    const picMitra = 'pic_mitra' in mitra ? mitra.pic_mitra : undefined;
    const pndtMitra = 'penandatangan_mitra' in mitra ? mitra.penandatangan_mitra : undefined;

    return {
      nama: mitra.nama,
      kategori: mitra.kategori || matchedJoined?.kategori || 'Kategori Umum',
      subKategori: mitra.sub_kategori || matchedJoined?.sub_kategori,
      logo: mitra.logo || matchedJoined?.logo,
      negara: mitra.negara_mitra || matchedJoined?.negara_mitra,
      provinsi: mitra.provinsi_mitra || matchedJoined?.provinsi_mitra,
      kabKota: mitra.kabupaten_kota_mitra || matchedJoined?.kabupaten_kota_mitra,
      kodepos: mitra.kodepos || matchedJoined?.kodepos,
      email: mitra.email_mitra || matchedJoined?.email_mitra,
      telepon: mitra.telepon_mitra || matchedJoined?.telepon_mitra,
      website: mitra.website_mitra || matchedJoined?.website_mitra,
      alamat: mitra.alamat || matchedJoined?.alamat,
      profil: mitra.profil || matchedJoined?.profil,
      penandatangan: pndtMitra,
      penandatanganTelp: 'penandatangan_mitra_telepon' in mitra ? mitra.penandatangan_mitra_telepon : undefined,
      penandatanganEmail: 'penandatangan_mitra_email' in mitra ? mitra.penandatangan_mitra_email : undefined,
      pic: picMitra,
      picTelp: 'pic_mitra_telepon' in mitra ? mitra.pic_mitra_telepon : undefined,
      picEmail: 'pic_mitra_email' in mitra ? mitra.pic_mitra_email : undefined,
      documents,
      activities,
    };
  }, [mitra, allMitras, allDocuments, allActivities]);

  if (!mitra || !resolvedData) return null;

  const hasContactsFromDoc = Boolean(resolvedData.penandatangan || resolvedData.pic);
  const lokasiParts = [resolvedData.kabKota, resolvedData.provinsi, resolvedData.negara].filter(Boolean);

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-sky-100 max-w-2xl w-full overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-sky-100 flex justify-between items-start gap-3 bg-gradient-to-r from-sky-50/80 to-white">
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {resolvedData.nama}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span className="text-sky-700 font-semibold text-xs bg-sky-100/70 inline-block px-2.5 py-0.5 rounded-md">
                {resolvedData.kategori}
              </span>
              {resolvedData.subKategori &&
                resolvedData.subKategori.trim().toUpperCase() !== resolvedData.kategori.trim().toUpperCase() && (
                <span className="text-slate-600 font-medium text-xs bg-slate-100 inline-block px-2 py-0.5 rounded-md">
                  {resolvedData.subKategori}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail mitra"
            className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer shrink-0"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {resolvedData.logo && resolvedData.logo.startsWith('http') && (
            <div className="flex flex-col items-center justify-center mb-2">
              <div className="w-24 h-24 bg-white rounded-2xl flex items-center justify-center border border-slate-200 overflow-hidden shadow-inner p-2">
                <img
                  src={resolvedData.logo}
                  alt={`Logo ${resolvedData.nama}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    if (e.currentTarget.parentElement) {
                      e.currentTarget.parentElement.innerHTML =
                        '<span class="text-xs text-slate-400 text-center font-medium">No Image</span>';
                    }
                  }}
                />
              </div>
            </div>
          )}

          {hasContactsFromDoc && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="bg-sky-50/70 p-4 rounded-xl border border-sky-200/80 shadow-2xs">
                <p className="text-[10px] text-sky-800 font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Info className="w-3 h-3 text-sky-600" /> Penandatangan Mitra
                </p>
                <p className="font-bold text-slate-900 text-sm mb-1">{resolvedData.penandatangan || '-'}</p>
                {(resolvedData.penandatanganTelp || resolvedData.penandatanganEmail) && (
                  <div className="mt-1.5 pt-1.5 border-t border-sky-200/60 text-xs text-sky-900 space-y-1">
                    {resolvedData.penandatanganTelp && <p className="flex items-center gap-1.5">📞 {resolvedData.penandatanganTelp}</p>}
                    {resolvedData.penandatanganEmail && <p className="flex items-center gap-1.5 break-all">✉️ {resolvedData.penandatanganEmail}</p>}
                  </div>
                )}
              </div>

              <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200/80 shadow-2xs">
                <p className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Info className="w-3 h-3 text-emerald-600" /> PIC Mitra
                </p>
                <p className="font-bold text-slate-900 text-sm mb-1">{resolvedData.pic || '-'}</p>
                {(resolvedData.picTelp || resolvedData.picEmail) && (
                  <div className="mt-1.5 pt-1.5 border-t border-emerald-200/60 text-xs text-emerald-900 space-y-1">
                    {resolvedData.picTelp && <p className="flex items-center gap-1.5">📞 {resolvedData.picTelp}</p>}
                    {resolvedData.picEmail && <p className="flex items-center gap-1.5 break-all">✉️ {resolvedData.picEmail}</p>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Informasi Kontak & Lokasi */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-200 pb-1.5">
              Informasi Lokasi & Kontak
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
              {lokasiParts.length > 0 && (
                <div className="md:col-span-2">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Wilayah / Lokasi</p>
                  <p className="text-slate-800 font-semibold flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{lokasiParts.join(', ')}</span>
                  </p>
                </div>
              )}
              {resolvedData.email && (
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Email Mitra</p>
                  <p className="text-slate-800 font-medium break-all">{resolvedData.email}</p>
                </div>
              )}
              {resolvedData.telepon && (
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Telepon Mitra</p>
                  <p className="text-slate-800 font-medium">{resolvedData.telepon}</p>
                </div>
              )}
              {resolvedData.website && (
                <div className="md:col-span-2">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Website Resmi</p>
                  <a
                    href={resolvedData.website.startsWith('http') ? resolvedData.website : `https://${resolvedData.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-600 font-semibold hover:underline break-all flex items-center gap-1 mt-0.5"
                  >
                    {resolvedData.website}
                    <ExternalLink className="w-3 h-3 inline shrink-0" />
                  </a>
                </div>
              )}
              {resolvedData.alamat && (
                <div className="md:col-span-2">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Alamat</p>
                  <p className="text-slate-700 leading-relaxed mt-0.5">
                    {resolvedData.alamat}
                    {resolvedData.kodepos ? ` (${resolvedData.kodepos})` : ''}
                  </p>
                </div>
              )}
              {!lokasiParts.length && !resolvedData.email && !resolvedData.telepon && !resolvedData.website && !resolvedData.alamat && (
                <p className="text-slate-400 md:col-span-2">Belum ada informasi kontak atau alamat terdaftar.</p>
              )}
            </div>
          </div>

          {resolvedData.profil && (
            <div>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1">Profil Singkat</p>
              <p className="text-slate-700 text-xs leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                {resolvedData.profil}
              </p>
            </div>
          )}

          {/* Riwayat Dokumen & Kegiatan Kerja Sama */}
          <div className="bg-white rounded-xl border border-sky-100 overflow-hidden">
            <div className="px-4 py-2.5 bg-sky-50/60 border-b border-sky-100 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-sky-900 uppercase tracking-wider">
                Riwayat Kerja Sama
              </span>

              <div className="inline-flex items-center bg-white p-0.5 rounded-lg border border-sky-200/80 gap-1">
                <button
                  type="button"
                  onClick={() => setTabState({ mitraKey: currentMitraKey, tab: 'dokumen' })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    historyTab === 'dokumen'
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-sky-800 hover:bg-sky-50'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Dokumen ({resolvedData.documents.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTabState({ mitraKey: currentMitraKey, tab: 'kegiatan' })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    historyTab === 'kegiatan'
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-sky-800 hover:bg-sky-50'
                  }`}
                >
                  <Handshake className="w-3.5 h-3.5" />
                  <span>Kegiatan ({resolvedData.activities.length})</span>
                </button>
              </div>
            </div>

            <div className="p-3 space-y-2.5 max-h-64 overflow-y-auto custom-scrollbar bg-slate-50/40">
              {historyTab === 'dokumen' ? (
                resolvedData.documents.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Belum ada dokumen kerja sama yang tercatat untuk mitra ini.
                  </p>
                ) : (
                  resolvedData.documents.map((doc) => {
                    const style = getStatusStyle(doc.status);
                    const fullDoc = allDocuments.find((d) => d.id === doc.id);
                    const canOpenDoc = Boolean(fullDoc && onSelectDokumen);
                    const handleOpenDoc = () => {
                      if (fullDoc && onSelectDokumen) {
                        onSelectDokumen({ ...fullDoc, status: checkStatus(fullDoc.tanggal_berakhir) });
                      }
                    };

                    return (
                      <div
                        key={doc.id}
                        onClick={canOpenDoc ? handleOpenDoc : undefined}
                        className={`bg-white rounded-xl border border-slate-200/80 p-3 space-y-1.5 shadow-2xs ${
                          canOpenDoc
                            ? 'cursor-pointer hover:border-sky-300 hover:bg-sky-50/40 transition-colors'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[11px] font-bold">
                              {doc.jenis_dokumen || 'Dokumen'}
                            </span>
                            {doc.link_dokumen ? (
                              <a
                                href={doc.link_dokumen}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-xs font-semibold text-sky-700 hover:underline inline-flex items-center gap-1"
                              >
                                <span>{doc.nomor_dokumen || 'Buka Dokumen'}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-xs font-semibold text-slate-700">
                                {doc.nomor_dokumen || '-'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${style.badge}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                              {style.label}
                            </span>
                            {canOpenDoc && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenDoc();
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[10px] font-semibold transition-colors cursor-pointer"
                              >
                                <Info className="w-3 h-3" />
                                <span>Lihat Detail</span>
                              </button>
                            )}
                          </div>
                        </div>
                        {doc.tentang && (
                          <p className="text-xs text-slate-700 leading-relaxed">{doc.tentang}</p>
                        )}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>
                            {formatDisplayDate(doc.tanggal_mulai)} – {formatDisplayDate(doc.tanggal_berakhir)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )
              ) : resolvedData.activities.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Belum ada kegiatan kerja sama yang tercatat untuk mitra ini.
                </p>
              ) : (
                resolvedData.activities.map((keg) => {
                  const isActive = keg.status === 'Active';
                  const isExpired = keg.status === 'Expired';
                  const badgeClass = isActive
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : isExpired
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';
                  const dotClass = isActive ? 'bg-emerald-500' : isExpired ? 'bg-rose-500' : 'bg-slate-400';
                  const label = isActive ? 'Aktif' : isExpired ? 'Selesai' : 'Tidak Diketahui';
                  const fullKeg = allActivities.find((k) => k.id === keg.id);
                  const canOpenKeg = Boolean(fullKeg && onSelectKegiatan);
                  const handleOpenKeg = () => {
                    if (fullKeg && onSelectKegiatan) {
                      onSelectKegiatan({ ...fullKeg, status: checkStatus(fullKeg.tanggal_berakhir) });
                    }
                  };
                  const coverId = keg.cover_file_id || fullKeg?.cover_file_id || null;
                  const showCover = Boolean(coverId && !failedCoverIds.has(coverId));

                  return (
                    <div
                      key={keg.id}
                      onClick={canOpenKeg ? handleOpenKeg : undefined}
                      className={`bg-white rounded-xl border border-slate-200/80 p-3 flex items-start gap-3 shadow-2xs ${
                        canOpenKeg
                          ? 'cursor-pointer hover:border-sky-300 hover:bg-sky-50/40 transition-colors'
                          : ''
                      }`}
                    >
                      {showCover && coverId && (
                        <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`https://drive.google.com/thumbnail?id=${encodeURIComponent(coverId)}&sz=w600`}
                            alt={keg.nama_kegiatan || 'Sampul kegiatan'}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedCoverIds((prev) => {
                                if (prev.has(coverId)) return prev;
                                const next = new Set(prev);
                                next.add(coverId);
                                return next;
                              })
                            }
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 leading-snug flex-1">
                            {keg.nama_kegiatan || '-'}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                              {label}
                            </span>
                            {canOpenKeg && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenKeg();
                                }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[10px] font-semibold transition-colors cursor-pointer"
                              >
                                <Info className="w-3 h-3" />
                                <span>Lihat Detail</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {keg.program && (
                            <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200/70 font-medium">
                              {keg.program}
                            </span>
                          )}
                          {keg.units.length > 0 && (
                            <span className="text-slate-500 truncate max-w-full">
                              Unit: <span className="font-medium text-slate-700">{keg.units.join(', ')}</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>
                            {formatDisplayDate(keg.tanggal_mulai)} – {formatDisplayDate(keg.tanggal_berakhir)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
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
