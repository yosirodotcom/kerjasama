'use client';

import React from 'react';
import { Building2, Compass, FileText, Handshake } from 'lucide-react';
import type { DatasetViewMode } from '@/types';

interface HeaderBannerProps {
  viewMode: DatasetViewMode;
  onChangeViewMode: (mode: DatasetViewMode) => void;
}

export default function HeaderBanner({ viewMode, onChangeViewMode }: HeaderBannerProps) {
  return (
    <header className="w-full bg-white/95 backdrop-blur-md border-b border-sky-100 shadow-xs sticky top-0 z-40">
      {/* Top Navbar Row */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left Branding & Official POLNEP Logo */}
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
            <img
              src="/assets/logo-polnep.png"
              alt="Logo Politeknik Negeri Pontianak"
              className="w-10 h-10 object-contain hover:scale-105 transition-transform duration-200"
            />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-sky-900">
                Satu Data Kerja Sama
              </span>
              <span className="text-[10px] bg-sky-100 text-sky-700 font-bold px-1.5 py-0.5 rounded-full">
                POLNEP
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
              Politeknik Negeri Pontianak
            </span>
          </div>
        </div>

        {/* Right 4-Button Data Mode Switcher */}
        <div
          role="group"
          aria-label="Pilih acuan data"
          className="bg-sky-50/80 p-1 rounded-xl border border-sky-200/80 inline-flex items-center gap-1 flex-wrap"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('kegiatan')}
            aria-pressed={viewMode === 'kegiatan'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              viewMode === 'kegiatan'
                ? 'bg-sky-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-sky-800 hover:bg-white/70 font-medium'
            }`}
          >
            <Handshake className="w-3.5 h-3.5 shrink-0" />
            <span>Data Kerja Sama</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('dokumen')}
            aria-pressed={viewMode === 'dokumen'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              viewMode === 'dokumen'
                ? 'bg-sky-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-sky-800 hover:bg-white/70 font-medium'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>Data Dokumen Kerja Sama</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('mitra')}
            aria-pressed={viewMode === 'mitra'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              viewMode === 'mitra'
                ? 'bg-sky-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-sky-800 hover:bg-white/70 font-medium'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span>Data Mitra</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('potensi')}
            aria-pressed={viewMode === 'potensi'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              viewMode === 'potensi'
                ? 'bg-sky-600 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-sky-800 hover:bg-white/70 font-medium'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>Potensi Kerja Sama</span>
          </button>
        </div>
      </div>
    </header>
  );
}
