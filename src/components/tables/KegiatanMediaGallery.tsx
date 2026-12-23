'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Folder,
  Image as ImageIcon,
  Images,
  Maximize2,
  Play,
  X,
} from 'lucide-react';
import type { KegiatanMediaItem } from '@/types';

interface KegiatanMediaGalleryProps {
  media: KegiatanMediaItem[];
  driveFolderUrl?: string | null;
}

type MediaFilterTab = 'all' | 'image' | 'video';

function getThumbnailUrl(fileId: string, width = 800): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`;
}

function getFullImageUrl(fileId: string): string {
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}`;
}

function getVideoPreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
}

export default function KegiatanMediaGallery({
  media,
  driveFolderUrl,
}: KegiatanMediaGalleryProps) {
  const [activeTab, setActiveTab] = useState<MediaFilterTab>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Set<string>>(() => new Set());
  const [fallbackHeroId, setFallbackHeroId] = useState<string | null>(null);
  const [failedHeroIds, setFailedHeroIds] = useState<Set<string>>(() => new Set());
  const [fallbackImageId, setFallbackImageId] = useState<string | null>(null);
  const [failedFullImageIds, setFailedFullImageIds] = useState<Set<string>>(() => new Set());
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const counts = useMemo(() => {
    let image = 0;
    let video = 0;
    for (const item of media) {
      if (item.type === 'video') video++;
      else image++;
    }
    return { all: media.length, image, video };
  }, [media]);

  const filteredMedia = useMemo(() => {
    if (activeTab === 'all') return media;
    return media.filter((item) => item.type === activeTab);
  }, [media, activeTab]);

  const safeActiveIndex =
    filteredMedia.length > 0 ? Math.min(activeIndex, filteredMedia.length - 1) : 0;
  const activeItem = filteredMedia[safeActiveIndex] ?? null;

  const currentItem =
    lightboxIndex !== null && lightboxIndex >= 0 && lightboxIndex < filteredMedia.length
      ? filteredMedia[lightboxIndex]
      : null;

  useEffect(() => {
    const el = thumbRefs.current[safeActiveIndex];
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [safeActiveIndex, activeTab]);

  useEffect(() => {
    if (lightboxIndex === null || filteredMedia.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft' && filteredMedia.length > 1) {
        e.preventDefault();
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredMedia.length) % filteredMedia.length
        );
      } else if (e.key === 'ArrowRight' && filteredMedia.length > 1) {
        e.preventDefault();
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredMedia.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [lightboxIndex, filteredMedia.length]);

  if (media.length === 0) {
    if (!driveFolderUrl) return null;

    return (
      <section className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-3.5 py-2.5 rounded-xl border border-slate-200/80">
        <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
          <Images className="w-3.5 h-3.5 text-sky-600" />
          Dokumentasi Kegiatan
        </h4>
        <a
          href={driveFolderUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-semibold transition-colors"
        >
          <span>Buka Folder Drive</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </section>
    );
  }

  const handleTabChange = (tab: MediaFilterTab) => {
    setActiveTab(tab);
    setActiveIndex(0);
    setLightboxIndex(null);
  };

  const handleHeroImageError = (fileId: string) => {
    if (fallbackHeroId !== fileId) {
      setFallbackHeroId(fileId);
      return;
    }
    setFailedHeroIds((prev) => {
      if (prev.has(fileId)) return prev;
      const next = new Set(prev);
      next.add(fileId);
      return next;
    });
  };

  const handleThumbError = (fileId: string) => {
    setFailedThumbIds((prev) => {
      if (prev.has(fileId)) return prev;
      const next = new Set(prev);
      next.add(fileId);
      return next;
    });
  };

  const handleFullImageError = (fileId: string) => {
    if (fallbackImageId !== fileId) {
      setFallbackImageId(fileId);
      return;
    }
    setFailedFullImageIds((prev) => {
      if (prev.has(fileId)) return prev;
      const next = new Set(prev);
      next.add(fileId);
      return next;
    });
  };

  const tabs: { key: MediaFilterTab; label: string; count: number }[] = [
    { key: 'all', label: 'Semua', count: counts.all },
    { key: 'image', label: 'Foto', count: counts.image },
    { key: 'video', label: 'Video', count: counts.video },
  ];

  return (
    <section className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
          <Images className="w-3.5 h-3.5 text-sky-600" />
          Galeri Dokumentasi ({media.length})
        </h4>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filter tabs */}
          <div className="inline-flex items-center bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/80 gap-0.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleTabChange(tab.key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-sky-800 hover:bg-white/70'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          {driveFolderUrl && (
            <a
              href={driveFolderUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-semibold transition-colors"
            >
              <span>Buka Folder Drive</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Carousel */}
      {filteredMedia.length === 0 || !activeItem ? (
        <p className="text-xs text-slate-500 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
          Tidak ada {activeTab === 'video' ? 'video' : 'foto'} pada galeri kegiatan ini.
        </p>
      ) : (
        <div className="space-y-2.5">
          {/* Main Hero Viewer */}
          <div className="relative w-full aspect-[16/9] max-h-[420px] rounded-xl overflow-hidden bg-slate-950 border border-slate-200 flex items-center justify-center">
            {activeItem.type === 'video' ? (
              <iframe
                key={activeItem.file_id}
                src={getVideoPreviewUrl(activeItem.file_id)}
                title={activeItem.name || 'Video dokumentasi kegiatan'}
                allow="autoplay"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : failedHeroIds.has(activeItem.file_id) ? (
              <div className="flex flex-col items-center justify-center gap-2 text-slate-300 p-6">
                <ImageIcon className="w-10 h-10 text-slate-400" />
                <p className="text-xs font-medium">Gambar tidak dapat dimuat.</p>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${activeItem.file_id}-${fallbackHeroId === activeItem.file_id ? 'fb' : 'full'}`}
                src={
                  fallbackHeroId === activeItem.file_id
                    ? getThumbnailUrl(activeItem.file_id, 1200)
                    : getFullImageUrl(activeItem.file_id)
                }
                alt={activeItem.name || 'Dokumentasi kegiatan'}
                referrerPolicy="no-referrer"
                onError={() => handleHeroImageError(activeItem.file_id)}
                onClick={() => setLightboxIndex(safeActiveIndex)}
                className="w-full h-full object-contain cursor-zoom-in"
              />
            )}

            {/* Top-left counter & folder badge */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 pointer-events-none">
              <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[11px] font-semibold tabular-nums backdrop-blur-xs">
                {safeActiveIndex + 1} / {filteredMedia.length}
              </span>
              {activeItem.folder && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/75 text-sky-200 text-[11px] font-medium backdrop-blur-xs max-w-[180px] truncate">
                  <Folder className="w-3 h-3 shrink-0" />
                  <span className="truncate">{activeItem.folder}</span>
                </span>
              )}
            </div>

            {/* Top-right expand button */}
            <button
              type="button"
              onClick={() => setLightboxIndex(safeActiveIndex)}
              aria-label="Perbesar pratinjau"
              title="Perbesar pratinjau"
              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-slate-950/70 hover:bg-slate-900 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {/* Left / Right navigation arrows */}
            {filteredMedia.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex(
                      (safeActiveIndex - 1 + filteredMedia.length) % filteredMedia.length
                    )
                  }
                  aria-label="Media sebelumnya"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((safeActiveIndex + 1) % filteredMedia.length)
                  }
                  aria-label="Media berikutnya"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/70 hover:bg-slate-900 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Bottom caption (images only so video controls stay unobstructed) */}
            {activeItem.type !== 'video' && activeItem.name && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent px-3 py-2 pointer-events-none">
                <p className="text-xs text-white font-medium truncate">{activeItem.name}</p>
              </div>
            )}
          </div>

          {/* Thumbnail Strip */}
          {filteredMedia.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto py-1 custom-scrollbar">
              {filteredMedia.map((item, idx) => {
                const isVideo = item.type === 'video';
                const isSelected = idx === safeActiveIndex;
                const thumbFailed = failedThumbIds.has(item.file_id);

                return (
                  <button
                    key={`${item.file_id}-${idx}`}
                    ref={(el) => {
                      thumbRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={item.name || `Pilih media ${idx + 1}`}
                    title={item.name || (isVideo ? 'Video' : 'Foto')}
                    className={`relative shrink-0 w-20 sm:w-24 aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-sky-500 ring-2 ring-sky-400/50 opacity-100'
                        : 'border-slate-200 opacity-70 hover:opacity-100 hover:border-sky-300'
                    }`}
                  >
                    {thumbFailed ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 bg-slate-100 text-slate-400 p-1">
                        {isVideo ? (
                          <Film className="w-5 h-5 text-slate-400" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getThumbnailUrl(item.file_id, 300)}
                        alt={item.name || 'Thumbnail media'}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => handleThumbError(item.file_id)}
                        className="w-full h-full object-cover"
                      />
                    )}

                    {isVideo && (
                      <span className="absolute inset-0 flex items-center justify-center bg-slate-900/25">
                        <span className="w-6 h-6 rounded-full bg-slate-950/80 text-white flex items-center justify-center shadow-xs">
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        </span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Lightbox Modal */}
      {currentItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentItem.name || 'Pratinjau Media Kegiatan'}
          onClick={(e) => {
            e.stopPropagation();
            setLightboxIndex(null);
          }}
          className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-xs flex flex-col justify-between p-3 sm:p-6"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-3 text-white max-w-6xl w-full mx-auto"
          >
            <div className="min-w-0 flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-semibold tabular-nums shrink-0">
                {lightboxIndex + 1} / {filteredMedia.length}
              </span>
              {currentItem.folder && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-medium shrink-0">
                  <Folder className="w-3.5 h-3.5" />
                  <span>{currentItem.folder}</span>
                </span>
              )}
              {currentItem.name && (
                <p className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                  {currentItem.name}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Tutup pratinjau"
              className="w-9 h-9 shrink-0 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main Preview Area */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 flex items-center justify-center my-3 max-w-6xl w-full mx-auto min-h-0"
          >
            {filteredMedia.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + filteredMedia.length) % filteredMedia.length
                  )
                }
                aria-label="Media sebelumnya"
                className="absolute left-1 sm:left-3 z-10 w-10 h-10 rounded-full bg-slate-900/75 hover:bg-slate-800 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {currentItem.type === 'video' ? (
              <div className="w-full max-w-4xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10">
                <iframe
                  key={currentItem.file_id}
                  src={getVideoPreviewUrl(currentItem.file_id)}
                  title={currentItem.name || 'Video dokumentasi kegiatan'}
                  allow="autoplay"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            ) : failedFullImageIds.has(currentItem.file_id) ? (
              <div className="flex flex-col items-center justify-center gap-2 text-slate-300 bg-slate-900/80 border border-white/10 rounded-xl p-8">
                <ImageIcon className="w-10 h-10 text-slate-400" />
                <p className="text-xs font-medium">Gambar tidak dapat dimuat.</p>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${currentItem.file_id}-${fallbackImageId === currentItem.file_id ? 'fb' : 'full'}`}
                src={
                  fallbackImageId === currentItem.file_id
                    ? getThumbnailUrl(currentItem.file_id, 1600)
                    : getFullImageUrl(currentItem.file_id)
                }
                alt={currentItem.name || 'Foto dokumentasi kegiatan'}
                referrerPolicy="no-referrer"
                onError={() => handleFullImageError(currentItem.file_id)}
                className="max-h-full max-w-full object-contain rounded-lg shadow-2xl select-none"
              />
            )}

            {filteredMedia.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % filteredMedia.length)
                }
                aria-label="Media berikutnya"
                className="absolute right-1 sm:right-3 z-10 w-10 h-10 rounded-full bg-slate-900/75 hover:bg-slate-800 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Bottom hint */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="text-center text-[11px] text-slate-400"
          >
            Tekan <span className="text-slate-200 font-semibold">Esc</span> untuk menutup
            {filteredMedia.length > 1 && (
              <>
                {' '}
                · Gunakan tombol panah{' '}
                <span className="text-slate-200 font-semibold">← / →</span> untuk navigasi
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
