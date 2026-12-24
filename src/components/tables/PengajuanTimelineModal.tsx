'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink, Maximize2, Minimize2, X } from 'lucide-react';
import type {
  MitraInfo,
  PengajuanSummary,
  PengajuanTimeline,
  TimelineStepStatus,
  TimelineSubItem,
} from '@/types';

interface PengajuanTimelineModalProps {
  item: PengajuanSummary | null;
  onClose: () => void;
  onSelectMitra?: (mitra: MitraInfo) => void;
}

const BULAN_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function parseIsoDateUtc(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return Date.UTC(y, m - 1, d);
}

function formatTimelineDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso.trim();
  const y = match[1];
  const mIdx = Number(match[2]) - 1;
  const d = match[3];
  const monthLabel = BULAN_ID[mIdx] ?? match[2];
  return `${d}-${monthLabel}-${y}`;
}

function formatStepDateRange(
  start: string | null,
  end: string | null,
  status: TimelineStepStatus
): string {
  const startLabel = formatTimelineDate(start);
  const endLabel = formatTimelineDate(end);
  if (startLabel && endLabel) {
    return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
  }
  if (startLabel) return `${startLabel} – Sekarang`;
  if (endLabel) return endLabel;
  return status === 'skipped' ? 'Dilewati' : 'Belum dimulai';
}

function computeTotalHari(timeline: PengajuanTimeline): number | null {
  if (timeline.tanggal_selesai === null && timeline.tanggal_mulai) {
    const startUtc = parseIsoDateUtc(timeline.tanggal_mulai);
    if (startUtc !== null) {
      const now = new Date();
      const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.floor((todayUtc - startUtc) / 86_400_000);
      return Math.max(0, diffDays);
    }
  }
  return timeline.total_hari ?? null;
}

function getJenisDokumenStyle(jenis: string): string {
  const norm = jenis.trim().toUpperCase();
  if (norm === 'MOU') return 'bg-indigo-100 text-indigo-800 border-indigo-200/80';
  if (norm === 'PKS') return 'bg-emerald-100 text-emerald-800 border-emerald-200/80';
  if (norm === 'RENCANA IMPLEMENTASI' || norm === 'IA') {
    return 'bg-amber-100 text-amber-800 border-amber-200/80';
  }
  if (norm === 'KONTRAK') return 'bg-violet-100 text-violet-800 border-violet-200/80';
  if (norm === 'PSM') return 'bg-cyan-100 text-cyan-800 border-cyan-200/80';
  return 'bg-sky-100 text-sky-800 border-sky-200/80';
}

function getStepStyle(status: TimelineStepStatus) {
  if (status === 'done') {
    return {
      node: 'bg-emerald-500 ring-4 ring-emerald-100',
      line: 'bg-emerald-300',
      label: 'text-slate-900',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'Selesai',
      time: 'text-slate-700',
    };
  }
  if (status === 'in_progress') {
    return {
      node: 'bg-sky-600 ring-4 ring-sky-100 shadow-[0_0_12px_2px_rgba(14,165,233,0.6)]',
      line: 'bg-sky-200',
      label: 'text-sky-700',
      badge: 'bg-sky-50 text-sky-700 border-sky-200',
      badgeText: 'Sedang Berjalan',
      time: 'text-sky-700',
    };
  }
  if (status === 'skipped') {
    return {
      node: 'bg-rose-50 border-2 border-rose-400 text-rose-600 flex items-center justify-center',
      line: 'bg-slate-200',
      label: 'text-slate-400 line-through decoration-rose-300',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      badgeText: 'Dilewati',
      time: 'text-rose-400',
    };
  }
  return {
    node: 'bg-white border-2 border-slate-300',
    line: 'bg-slate-200',
    label: 'text-slate-400',
    badge: 'bg-slate-50 text-slate-500 border-slate-200',
    badgeText: 'Belum Dimulai',
    time: 'text-slate-400',
  };
}

function normalizeSubItem(sub: TimelineSubItem | string): TimelineSubItem {
  if (typeof sub === 'string') {
    return { code: '', label: sub.trim(), done: false };
  }
  return {
    code: sub.code || '',
    label: (sub.label || '').trim(),
    done: Boolean(sub.done),
  };
}

function formatSubItem(text: string, index: number): { prefix: string | null; content: string } {
  const trimmed = text.trim();
  if (/^[a-z]\.\s+/i.test(trimmed)) {
    return { prefix: null, content: trimmed };
  }
  return { prefix: `${String.fromCharCode(97 + index)}.`, content: trimmed };
}

export default function PengajuanTimelineModal({
  item,
  onClose,
  onSelectMitra,
}: PengajuanTimelineModalProps) {
  const itemId = item?.id ?? null;
  const [maxState, setMaxState] = useState<{ itemId: string | null; maximized: boolean }>({
    itemId,
    maximized: false,
  });
  const isMaximized = maxState.itemId === itemId ? maxState.maximized : false;
  const toggleMaximized = () => setMaxState({ itemId, maximized: !isMaximized });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [visibleMap, setVisibleMap] = useState<{
    itemId: string | null;
    keys: Record<string, boolean>;
  }>({ itemId, keys: {} });

  const activeVisibleKeys = useMemo(
    () => (visibleMap.itemId === itemId ? visibleMap.keys : {}),
    [visibleMap, itemId]
  );

  const visibleSteps = useMemo(() => {
    const timeline = item?.timeline;
    if (!timeline || !Array.isArray(timeline.steps)) return [];
    return [...timeline.steps].sort((a, b) => a.order - b.order);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  useEffect(() => {
    if (!itemId || visibleSteps.length === 0) return;
    const rootEl = scrollContainerRef.current;
    if (!rootEl || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        setVisibleMap((prev) => {
          const base = prev.itemId === itemId ? prev.keys : {};
          let changed = false;
          const next: Record<string, boolean> = { ...base };
          for (const entry of entries) {
            const key = (entry.target as HTMLElement).dataset.stepKey;
            if (!key) continue;
            if (entry.isIntersecting && !next[key]) {
              next[key] = true;
              changed = true;
            }
          }
          if (!changed && prev.itemId === itemId) return prev;
          return { itemId, keys: next };
        });
      },
      {
        root: rootEl,
        rootMargin: '0px 0px -10px 0px',
        threshold: 0.15,
      }
    );

    for (const el of itemRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [itemId, visibleSteps]);

  if (!item) return null;

  const timeline = item.timeline ?? null;
  const totalHari = timeline ? computeTotalHari(timeline) : null;
  const progressPct =
    timeline && timeline.total_steps > 0
      ? Math.min(100, Math.round((timeline.completed_steps / timeline.total_steps) * 100))
      : 0;

  const rawLink = item.link_pengajuan_kerjasama?.trim() || '';
  const href = rawLink
    ? /^https?:\/\//i.test(rawLink)
      ? rawLink
      : `https://${rawLink}`
    : '';

  const judul = item.judul_dokumen?.trim() || '';
  const tentang = item.tentang?.trim() || '';

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-[95] flex items-center justify-center ${
        isMaximized ? 'p-1.5 sm:p-2.5' : 'p-4'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white shadow-2xl border border-sky-100 overflow-hidden flex flex-col transition-all duration-200 ${
          isMaximized
            ? 'w-full h-full max-w-none max-h-none rounded-xl'
            : 'max-w-3xl w-full max-h-[86vh] rounded-2xl'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-sky-100 bg-gradient-to-r from-sky-50/90 to-white flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {item.jenis_dokumen?.trim() && (
                <span
                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${getJenisDokumenStyle(
                    item.jenis_dokumen
                  )}`}
                >
                  {item.jenis_dokumen}
                </span>
              )}
              <span className="text-[11px] font-semibold text-slate-500">
                Timeline Pengerjaan
              </span>
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900 hover:underline"
                >
                  <span>Surat Permohonan</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              {judul || item.jenis_dokumen || 'Pengajuan Kerja Sama'}
            </h3>
            {tentang && (
              <p className="text-xs text-slate-600 leading-relaxed">{tentang}</p>
            )}
            {item.mitras.length > 0 && (
              <div className="text-xs text-slate-600 pt-0.5">
                <span className="text-slate-400">Mitra: </span>
                {item.mitras.map((mitra, mIdx) => (
                  <React.Fragment key={`${item.id}-${mitra.nama}-${mIdx}`}>
                    {onSelectMitra ? (
                      <button
                        type="button"
                        onClick={() => onSelectMitra(mitra)}
                        className="text-sky-700 hover:text-sky-900 hover:underline font-medium cursor-pointer"
                      >
                        {mitra.nama}
                      </button>
                    ) : (
                      <span className="font-medium text-slate-800">{mitra.nama}</span>
                    )}
                    {mIdx < item.mitras.length - 1 && (
                      <span className="text-slate-400">, </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleMaximized}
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
              aria-label="Tutup timeline pengerjaan"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50/40 p-5 sm:p-6"
        >
          {!timeline ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-200 py-14 px-6 text-center text-xs text-slate-500">
              Data timeline pengerjaan belum tersedia untuk pengajuan ini.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white rounded-xl border border-sky-100 px-4 py-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Posisi Saat Ini
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 mt-1 leading-snug">
                    {timeline.posisi_saat_ini || '-'}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-sky-100 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Progres
                    </span>
                    <span className="text-[11px] font-bold text-sky-700 tabular-nums">
                      {progressPct}%
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 mt-1 tabular-nums">
                    {timeline.completed_steps} / {timeline.total_steps} tahap
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-sky-600 rounded-full transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-sky-100 px-4 py-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Total Hari Pengerjaan
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 mt-1 tabular-nums">
                    {totalHari !== null ? `${totalHari} hari kalender` : '-'}
                  </div>
                </div>
              </div>

              {/* Vertical Timeline (adapted from CodePen ZEqvpWd) */}
              <div className="bg-white rounded-xl border border-sky-100 px-5 py-6 sm:px-7">
                {visibleSteps.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    Tidak ada tahapan timeline yang ditampilkan.
                  </p>
                ) : (
                  <ul className="list-none ml-3 md:ml-[185px]">
                    {visibleSteps.map((step, idx) => {
                      const stepKey = `${step.order}-${step.code || idx}`;
                      const isIn = Boolean(activeVisibleKeys[stepKey]);
                      const isLast = idx === visibleSteps.length - 1;
                      const style = getStepStyle(step.status);
                      const dateText = formatStepDateRange(
                        step.tanggal_mulai,
                        step.tanggal_selesai,
                        step.status
                      );

                      return (
                        <li
                          key={stepKey}
                          data-step-key={stepKey}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          className={`relative pl-6 ${isLast ? 'pb-1' : 'pb-7'}`}
                        >
                          {/* Vertical connector line */}
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className={`block absolute left-0 top-3.5 w-[2px] h-full -translate-x-1/2 transition-colors duration-300 ${style.line}`}
                            />
                          )}

                          {/* Node dot */}
                          <span
                            aria-hidden="true"
                            style={{
                              transitionTimingFunction: 'cubic-bezier(0.65,0,0.35,1)',
                            }}
                            className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full z-10 -translate-x-1/2 transition-transform duration-300 ${
                              step.status === 'skipped' ? 'flex' : 'block'
                            } ${style.node} ${isIn ? 'scale-100' : 'scale-0'}`}
                          >
                            {step.status === 'in_progress' && (
                              <span
                                aria-hidden="true"
                                className="absolute -inset-1 rounded-full bg-sky-400/60 animate-ping"
                              />
                            )}
                            {step.status === 'skipped' && (
                              <X className="w-2.5 h-2.5 stroke-[3]" />
                            )}
                          </span>

                          {/* Left column on desktop: date */}
                          <time
                            style={{
                              transitionTimingFunction: 'cubic-bezier(0.65,0,0.35,1)',
                            }}
                            className={`block text-[11px] font-bold leading-5 mb-0.5 transition-all duration-300 md:mb-0 md:absolute md:top-0.5 md:right-[calc(100%+1.5rem)] md:text-right md:w-[170px] ${
                              style.time
                            } ${
                              isIn
                                ? 'opacity-100 translate-x-0'
                                : 'opacity-0 -translate-x-3 md:translate-x-3'
                            }`}
                          >
                            {dateText}
                          </time>

                          {/* Right column: step details */}
                          <div
                            style={{
                              transitionTimingFunction: 'cubic-bezier(0.65,0,0.35,1)',
                            }}
                            className={`transition-all duration-300 ${
                              isIn
                                ? 'opacity-100 translate-x-0'
                                : 'opacity-0 -translate-x-3'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-sm font-bold leading-snug ${style.label}`}>
                                {step.label || `Tahap ${step.order}`}
                              </span>
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${style.badge}`}
                              >
                                {style.badgeText}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
                              {step.pelaksana && (
                                <span>
                                  Pelaksana:{' '}
                                  <span className="font-medium text-slate-700">
                                    {step.pelaksana}
                                  </span>
                                </span>
                              )}
                              {step.pelaksana && step.running_days !== null && (
                                <span className="text-slate-300">•</span>
                              )}
                              {step.running_days !== null && (
                                <span className="font-medium text-slate-700 tabular-nums">
                                  {step.running_days} hari
                                </span>
                              )}
                            </div>

                            {step.sub_items.length > 0 && (
                              <ul className="mt-2 space-y-1 text-xs leading-relaxed list-none">
                                {step.sub_items.map((rawSub, sIdx) => {
                                  const sub = normalizeSubItem(
                                    rawSub as TimelineSubItem | string
                                  );
                                  const { prefix, content } = formatSubItem(
                                    sub.label,
                                    sIdx
                                  );
                                  return (
                                    <li
                                      key={sub.code ? `${sub.code}-${sIdx}` : sIdx}
                                      className="flex items-start gap-1.5"
                                    >
                                      {prefix && (
                                        <span className="font-semibold text-slate-400 shrink-0 w-4">
                                          {prefix}
                                        </span>
                                      )}
                                      {sub.done ? (
                                        <Check
                                          className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5 stroke-[2.5]"
                                          aria-label="Selesai"
                                        />
                                      ) : (
                                        <X
                                          className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5 stroke-[2.5]"
                                          aria-label="Belum selesai"
                                        />
                                      )}
                                      <span
                                        className={
                                          sub.done ? 'text-slate-700' : 'text-slate-500'
                                        }
                                      >
                                        {content}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-sky-100 bg-white flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">
            {timeline && timeline.updated_at
              ? `Diperbarui: ${formatTimelineDate(timeline.updated_at) ?? timeline.updated_at}`
              : 'Timeline Pengajuan Kerja Sama'}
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
