'use client';

import React from 'react';
import { differenceInCalendarDays, startOfDay } from 'date-fns';
import { formatDisplayDate, getDaysRemaining, parseAppDate } from '@/lib/dateUtils';

export function InfoRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[185px_12px_1fr] gap-y-0.5 sm:gap-x-1.5 px-3.5 py-2.5 items-start odd:bg-white even:bg-slate-100/70">
      <span className="text-slate-500 font-semibold leading-relaxed">
        {label}
      </span>
      <span className="hidden sm:inline text-slate-400 font-semibold leading-relaxed">
        :
      </span>
      <div className="text-slate-800 font-medium min-w-0 break-words leading-relaxed">
        {children}
      </div>
    </div>
  );
}

function getProgressBarColor(percent: number): string {
  const clamped = Math.min(100, Math.max(0, percent));
  const t = clamped < 50 ? 0 : (clamped - 50) / 50;
  const hue = Math.round(145 * (1 - t));
  const saturation = Math.round(65 + 15 * t);
  const lightness = Math.round(74 + 4 * t);
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

export function MasaBerlakuBar({
  tanggalMulai,
  tanggalBerakhir,
}: {
  tanggalMulai: string | null | undefined;
  tanggalBerakhir: string | null | undefined;
}) {
  const startLabel = formatDisplayDate(tanggalMulai);
  const endLabel = formatDisplayDate(tanggalBerakhir);
  const start = parseAppDate(tanggalMulai);
  const end = parseAppDate(tanggalBerakhir);
  const today = startOfDay(new Date());

  let percent = 0;
  let barLabel = 'Periode tidak lengkap';
  let barColorClass = 'bg-slate-300';
  let barBgColor: string | undefined;
  let textColorClass = 'text-slate-700';

  if (start && end) {
    const startDay = startOfDay(start);
    const endDay = startOfDay(end);
    const totalDays = differenceInCalendarDays(endDay, startDay);

    if (totalDays > 0) {
      const elapsedDays = differenceInCalendarDays(today, startDay);
      const remainingDays = differenceInCalendarDays(endDay, today);

      if (remainingDays < 0) {
        percent = 100;
        barLabel = `Berakhir ${Math.abs(remainingDays)} hari lalu`;
        barBgColor = getProgressBarColor(100);
        textColorClass = 'text-rose-950';
      } else if (remainingDays === 0) {
        percent = 100;
        barLabel = 'Berakhir hari ini';
        barBgColor = getProgressBarColor(100);
        textColorClass = 'text-rose-950';
      } else if (elapsedDays < 0) {
        percent = 0;
        barLabel = `Mulai ${Math.abs(elapsedDays)} hari lagi`;
        barColorClass = 'bg-sky-200';
        textColorClass = 'text-sky-900';
      } else {
        percent = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));
        barLabel = `Sisa ${remainingDays} hari`;
        barBgColor = getProgressBarColor(percent);
        textColorClass = 'text-slate-900';
      }
    } else {
      const remainingDays = getDaysRemaining(tanggalBerakhir);
      if (remainingDays !== null) {
        if (remainingDays < 0) {
          percent = 100;
          barLabel = `Berakhir ${Math.abs(remainingDays)} hari lalu`;
          barBgColor = getProgressBarColor(100);
          textColorClass = 'text-rose-950';
        } else if (remainingDays === 0) {
          percent = 100;
          barLabel = 'Berakhir hari ini';
          barBgColor = getProgressBarColor(100);
          textColorClass = 'text-rose-950';
        } else {
          percent = 0;
          barLabel = `Sisa ${remainingDays} hari`;
          barColorClass = 'bg-sky-200';
          textColorClass = 'text-sky-900';
        }
      }
    }
  } else {
    const remainingDays = getDaysRemaining(tanggalBerakhir);
    if (remainingDays !== null) {
      if (remainingDays < 0) {
        percent = 100;
        barLabel = `Berakhir ${Math.abs(remainingDays)} hari lalu`;
        barBgColor = getProgressBarColor(100);
        textColorClass = 'text-rose-950';
      } else if (remainingDays === 0) {
        percent = 100;
        barLabel = 'Berakhir hari ini';
        barBgColor = getProgressBarColor(100);
        textColorClass = 'text-rose-950';
      } else {
        percent = 0;
        barLabel = `Sisa ${remainingDays} hari`;
        barColorClass = 'bg-sky-200';
        textColorClass = 'text-sky-900';
      }
    }
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-[auto_1fr_auto] items-center gap-x-2.5 gap-y-1.5 w-full">
      <span className="order-2 sm:order-1 text-[11px] font-semibold text-slate-700 tabular-nums">
        {startLabel}
      </span>
      <div className="order-1 col-span-2 sm:col-span-1 sm:order-2 relative h-6 w-full rounded-full bg-slate-200/75 border border-slate-300/60 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${barBgColor ? '' : barColorClass}`}
          style={{ width: `${percent}%`, ...(barBgColor ? { backgroundColor: barBgColor } : {}) }}
        />
        <span
          className={`absolute inset-0 flex items-center justify-center text-[11px] font-bold px-2 truncate ${textColorClass}`}
        >
          {barLabel}
        </span>
      </div>
      <span className="order-3 text-right sm:text-left text-[11px] font-semibold text-slate-700 tabular-nums">
        {endLabel}
      </span>
    </div>
  );
}
