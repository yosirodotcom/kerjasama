'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Folder,
  Image as ImageIcon,
  Images,
  Play,
  X,
} from 'lucide-react';
import type { KegiatanMediaItem } from '@/types';

interface KegiatanMediaGalleryProps {
  media: KegiatanMediaItem[];
  driveFolderUrl?: string | null;
}

type MediaFilterTab = 'all' | 'image' | 'video';

const INITIAL_VISIBLE_COUNT = 12;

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
  const [showAll, setShowAll] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Set<string>>(() => new Set());
  const [fallbackImageId, setFallbackImageId] = useState<string | null>(null);
  const [failedFullImageIds, setFailedFullImageIds] = useState<Set<string>>(() => new Set());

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

  const visibleMedia = showAll
    ? filteredMedia
    : filteredMedia.slice(0, INITIAL_VISIBLE_COUNT);

  const currentItem =
    lightboxIndex !== null && lightboxIndex >= 0 && lightboxIndex < filteredMedia.length
      ? filteredMedia[lightboxIndex]
      : null;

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

  if (media.length === 0) return null;

  const handleTabChange = (tab: MediaFilterTab) => {
    setActiveTab(tab);
    setShowAll(false);
    setLightboxIndex(null);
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

      {/* Grid */}
      {filteredMedia.length === 0 ? (
        <p className="text-xs text-slate-500 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center">
          Tidak ada {activeTab === 'video' ? 'video' : 'foto'} pada galeri kegiatan ini.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {visibleMedia.map((item, idx) => {
              const isVideo = item.type === 'video';
              const thumbFailed = failedThumbIds.has(item.file_id);

              return (
                <button
                  key={`${item.file_id}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  title={item.name || 'Buka pratinjau media'}
                  className="group relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200/90 hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all cursor-pointer text-left"
                >
                  {thumbFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 p-2">
                      {isVideo ? (
                        <Film className="w-6 h-6 text-slate-400" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-slate-400" />
                      )}
                      <span className="text-[10px] font-medium text-center line-clamp-2 text-slate-500">
                        {item.name || (isVideo ? 'Video' : 'Foto')}
                      </span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={getThumbnailUrl(item.file_id, 800)}
                      alt={item.name || 'Dokumentasi kegiatan'}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => handleThumbError(item.file_id)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}

                  {/* Video Play overlay & badge */}
                  {isVideo && (
                    <>
                      <span className="absolute inset-0 flex items-center justify-center bg-slate-900/20 group-hover:bg-slate-900/35 transition-colors">
                        <span className="w-10 h-10 rounded-full bg-slate-950/75 text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </span>
                      </span>
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/75 text-white text-[10px] font-bold tracking-wide uppercase">
                        Video
                      </span>
                    </>
                  )}

                  {/* Subtle bottom caption on hover */}
                  {(item.name || item.folder) && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent px-2 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {item.folder && (
                        <p className="text-[9px] text-sky-200 font-semibold truncate">
                          {item.folder}
                        </p>
                      )}
                      {item.name && (
                        <p className="text-[10px] text-white font-medium truncate">
                          {item.name}
                        </p>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {filteredMedia.length > INITIAL_VISIBLE_COUNT && !showAll && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Tampilkan Semua ({filteredMedia.length})
              </button>
            </div>
          )}
        </>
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
