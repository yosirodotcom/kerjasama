'use client';

import React, { useMemo } from 'react';
import {
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  Globe,
  User,
  XCircle,
} from 'lucide-react';
import type { MitraInfo, PengajuanModalStatus, PengajuanSummary } from '@/types';
import { formatDisplayDate, parseDateForSort } from '@/lib/dateUtils';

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
  const filtered = useMemo(() => {
    if (!status) return [];
    return items
      .filter((p) => (p.status_pengajuan || '').trim().toUpperCase() === status)
      .sort((a, b) => parseDateForSort(b.tanggal_pengajuan) - parseDateForSort(a.tanggal_pengajuan));
  }, [items, status]);

  if (!status) return null;

  const meta = STATUS_META[status];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[90] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-sky-100 max-w-4xl w-full overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div
          className={`p-5 sm:p-6 border-b border-sky-100 flex justify-between items-start gap-4 bg-gradient-to-r ${meta.headerGradient}`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar pengajuan"
            className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-3 bg-slate-50/40 flex-1">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-200 py-10 px-4 text-center text-xs text-slate-500">
              <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              Tidak ada pengajuan berstatus <span className="font-semibold">{meta.label}</span> pada periode {periodLabel}.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-sky-100 shadow-2xs p-4 space-y-3"
              >
                {/* Top Meta Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-400 tabular-nums mr-0.5">
                      #{idx + 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getJenisDokumenStyle(
                        item.jenis_dokumen || ''
                      )}`}
                    >
                      {item.jenis_dokumen || 'Dokumen'}
                    </span>
                    {item.sifat_pengajuan && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/80">
                        {item.sifat_pengajuan}
                      </span>
                    )}
                    {item.wilayah_kerjasama && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80">
                        <Globe className="w-3 h-3" />
                        {item.wilayah_kerjasama}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatDisplayDate(item.tanggal_pengajuan)}
                  </span>
                </div>

                {/* Title & Tentang */}
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-900 leading-snug">
                    {item.judul_dokumen || item.jenis_dokumen || 'Pengajuan Kerja Sama'}
                  </h4>
                  {item.tentang && (
                    <p className="text-xs text-slate-600 leading-relaxed">{item.tentang}</p>
                  )}
                </div>

                {/* Unit / Inisiator / Inisiasi */}
                {(item.unit_pengaju || item.nama_inisiator || item.inisiasi) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 pt-1">
                    {item.unit_pengaju && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span className="font-medium text-slate-500">Unit:</span>
                        <span className="font-semibold text-slate-800">{item.unit_pengaju}</span>
                      </span>
                    )}
                    {item.nama_inisiator && (
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span className="font-medium text-slate-500">Inisiator:</span>
                        <span className="font-semibold text-slate-800">{item.nama_inisiator}</span>
                      </span>
                    )}
                    {item.inisiasi && (
                      <span className="inline-flex items-center gap-1">
                        <span className="font-medium text-slate-500">Inisiasi:</span>
                        <span className="font-semibold text-slate-800">{item.inisiasi}</span>
                      </span>
                    )}
                  </div>
                )}

                <div>
                  {item.link_pengajuan_kerjasama?.trim() ? (() => {
                    const rawLink = item.link_pengajuan_kerjasama.trim();
                    const href = /^https?:\/\//i.test(rawLink) ? rawLink : `https://${rawLink}`;
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 hover:text-sky-900 border border-sky-200 text-[11px] font-semibold transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>Buka Link Pengajuan</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    );
                  })() : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 text-slate-400 border border-slate-200/80 text-[11px] font-medium">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>Link pengajuan belum tersedia</span>
                    </span>
                  )}
                </div>

                {/* Mitra yang Diajukan */}
                <div className="pt-2.5 border-t border-slate-100 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Mitra yang Diajukan ({item.mitras.length})
                  </span>
                  {item.mitras.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">Belum ada data mitra</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.mitras.map((mitra, mIdx) => {
                        const contactParts = [
                          mitra.pic_mitra ? `PIC: ${mitra.pic_mitra}` : '',
                          mitra.pic_mitra_telepon || mitra.telepon_mitra || '',
                          mitra.pic_mitra_email || mitra.email_mitra || '',
                        ].filter(Boolean);

                        return (
                          <button
                            key={`${item.id}-${mitra.nama}-${mIdx}`}
                            type="button"
                            onClick={() => onSelectMitra(mitra)}
                            title={`Klik untuk lihat detail mitra ${mitra.nama}`}
                            className="text-left p-2.5 rounded-lg border border-sky-100 bg-sky-50/40 hover:bg-sky-50 hover:border-sky-300 transition-all cursor-pointer group flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-xs font-bold text-slate-900 group-hover:text-sky-800 truncate">
                                {mitra.nama}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600">
                                {mitra.kategori && (
                                  <span className="px-1.5 py-0.2 rounded bg-white border border-slate-200/80 font-medium text-slate-700">
                                    {mitra.kategori}
                                  </span>
                                )}
                                {mitra.negara_mitra && (
                                  <span className="text-slate-500 font-medium">
                                    {mitra.negara_mitra}
                                  </span>
                                )}
                              </div>
                              {contactParts.length > 0 && (
                                <div className="text-[10px] text-slate-500 truncate pt-0.5">
                                  {contactParts.join(' • ')}
                                </div>
                              )}
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5 opacity-70 group-hover:opacity-100" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-sky-100 bg-white flex items-center justify-between text-xs">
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
  );
}
