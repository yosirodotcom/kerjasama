'use client';

import React from 'react';
import type { DatasetViewMode, JoinedDokumen, JoinedKegiatan, JoinedMitra, PengajuanModalStatus, PengajuanSummary, StatsWilayah } from '@/types';
import { FileText, ChevronRight, ChevronLeft } from 'lucide-react';
import { formatDisplayDate, getDaysRemaining } from '@/lib/dateUtils';
import { splitIku, splitMulti } from '@/lib/statsFilter';
import { resolveMitraSubKategori } from '@/lib/mitraFilter';
import MitraMapCard, { type SelectedMitraLocation } from './MitraMapCard';

interface StatsOverviewProps {
  viewMode: DatasetViewMode;
  data: (JoinedDokumen | JoinedKegiatan)[];
  unitData?: (JoinedDokumen | JoinedKegiatan)[];
  kategoriData?: (JoinedDokumen | JoinedKegiatan)[];
  mitras?: JoinedMitra[];
  mitraKategoriData?: JoinedMitra[];
  mitraSubKategoriData?: JoinedMitra[];
  mitraWilayah?: StatsWilayah;
  activeKategori?: string[];
  activeJenisDokumen?: string[];
  activeIku?: string[];
  activeUnit?: string[];
  activeMitraKategori?: string[];
  activeMitraSubKategori?: string[];
  activeMitraLokasi?: { kabKota: string[]; provinsi: string[]; negara: string[] };
  hasActiveMitraLokasi?: boolean;
  pengajuan?: PengajuanSummary[];
  onFilterProgram?: (program: string) => void;
  onFilterKategori?: (kategori: string) => void;
  onClearKategori?: () => void;
  onFilterJenisDokumen?: (values: string[]) => void;
  onClearJenisDokumen?: () => void;
  onFilterUnit?: (unit: string) => void;
  onClearUnit?: () => void;
  onFilterIku?: (iku: string) => void;
  onClearIku?: () => void;
  onFilterMitraKategori?: (kategori: string) => void;
  onClearMitraKategori?: () => void;
  onFilterMitraSubKategori?: (subKategori: string) => void;
  onClearMitraSubKategori?: () => void;
  onFilterMitraLokasi?: (loc: SelectedMitraLocation) => void;
  onClearMitraLokasi?: () => void;
  onSelectDokumen?: (dok: JoinedDokumen) => void;
  onSelectPengajuanStatus?: (status: PengajuanModalStatus) => void;
  /** Label of the active filter period, e.g. "Tahun 2026". */
  periodLabel?: string;
  /** Label of the comparison period, e.g. "vs 2025". */
  comparisonLabel?: string;
  /** Record count in the comparison period (same attribute filters). */
  previousCount?: number;
  /** Record counts per time bucket within the active period. */
  trend?: number[];
}

function buildTrendPaths(series: number[]) {
  if (series.length < 2) return null;
  const max = Math.max(1, ...series);
  const step = 200 / (series.length - 1);
  const pts = series.map((v, i) => ({ x: +(i * step).toFixed(2), y: +(54 - (v / max) * 46).toFixed(2) }));
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  return { line, area: `${line} L 200 60 L 0 60 Z`, pts, max };
}

export default function StatsOverview({
  viewMode,
  data,
  unitData,
  kategoriData,
  mitras = [],
  mitraKategoriData,
  mitraSubKategoriData,
  mitraWilayah = 'all',
  activeKategori = [],
  activeJenisDokumen = [],
  activeIku = [],
  activeUnit = [],
  activeMitraKategori = [],
  activeMitraSubKategori = [],
  activeMitraLokasi,
  hasActiveMitraLokasi = false,
  pengajuan = [],
  onFilterProgram,
  onFilterKategori,
  onClearKategori,
  onFilterJenisDokumen,
  onClearJenisDokumen,
  onFilterUnit,
  onClearUnit,
  onFilterIku,
  onClearIku,
  onFilterMitraKategori,
  onClearMitraKategori,
  onFilterMitraSubKategori,
  onClearMitraSubKategori,
  onFilterMitraLokasi,
  onClearMitraLokasi,
  onSelectDokumen,
  onSelectPengajuanStatus,
  periodLabel = 'Semua Periode',
  comparisonLabel = '',
  previousCount,
  trend = [],
}: StatsOverviewProps) {
  const expiringDocuments = React.useMemo(() => {
    if (viewMode !== 'dokumen') return [];
    return (data as JoinedDokumen[])
      .map((doc) => {
        const daysRemaining = getDaysRemaining(doc.tanggal_berakhir);
        if (daysRemaining === null || daysRemaining < 0) return null;
        const mitraName =
          doc.mitras
            .map((m) => m.nama)
            .filter(Boolean)
            .join(', ') || '-';
        return { doc, mitraName, daysRemaining };
      })
      .filter(
        (item): item is { doc: JoinedDokumen; mitraName: string; daysRemaining: number } =>
          item !== null
      )
      .sort(
        (a, b) =>
          a.daysRemaining - b.daysRemaining ||
          a.mitraName.localeCompare(b.mitraName, 'id')
      );
  }, [data, viewMode]);

  // Mode 'dokumen': breakdown jenis dokumen & tindak lanjut MoU
  const detailedDocCounts = React.useMemo(() => {
    const buckets = {
      pks: { count: 0, values: new Map<string, string>() },
      mou: { count: 0, values: new Map<string, string>() },
      psm: { count: 0, values: new Map<string, string>() },
      kontrak: { count: 0, values: new Map<string, string>() },
      lainnya: { count: 0, values: new Map<string, string>() },
    };

    const addValue = (map: Map<string, string>, raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      const key = trimmed.toUpperCase();
      if (!map.has(key)) map.set(key, trimmed);
    };

    data.forEach((d) => {
      const raw = d.jenis_dokumen || '';
      const j = raw.toUpperCase();
      if (j.includes('PKS') || j.includes('PERJANJIAN KERJASAMA') || j.includes('PERJANJIAN KERJA SAMA')) {
        buckets.pks.count++;
        addValue(buckets.pks.values, raw);
      } else if (j.includes('MOU')) {
        buckets.mou.count++;
        addValue(buckets.mou.values, raw);
      } else if (j.includes('PSM')) {
        buckets.psm.count++;
        addValue(buckets.psm.values, raw);
      } else if (j.includes('KONTRAK')) {
        buckets.kontrak.count++;
        addValue(buckets.kontrak.values, raw);
      } else {
        buckets.lainnya.count++;
        addValue(buckets.lainnya.values, raw);
      }
    });

    return {
      pks: buckets.pks.count,
      mou: buckets.mou.count,
      psm: buckets.psm.count,
      kontrak: buckets.kontrak.count,
      lainnya: buckets.lainnya.count,
      values: {
        pks: Array.from(buckets.pks.values.values()),
        mou: Array.from(buckets.mou.values.values()),
        psm: Array.from(buckets.psm.values.values()),
        kontrak: Array.from(buckets.kontrak.values.values()),
        lainnya: Array.from(buckets.lainnya.values.values()),
      },
    };
  }, [data]);

  const activeJenisSet = React.useMemo(
    () => new Set(activeJenisDokumen.map((x) => x.trim().toUpperCase())),
    [activeJenisDokumen]
  );

  const docTypeBadges = React.useMemo(
    () => [
      {
        key: 'pks' as const,
        label: 'PKS',
        title: 'Perjanjian Kerja Sama',
        count: detailedDocCounts.pks,
        values: detailedDocCounts.values.pks,
        alwaysShow: true,
        tone: 'sky' as const,
      },
      {
        key: 'psm' as const,
        label: 'PSM',
        title: 'Perjanjian Swakelola Mitra',
        count: detailedDocCounts.psm,
        values: detailedDocCounts.values.psm,
        alwaysShow: false,
        tone: 'sky' as const,
      },
      {
        key: 'kontrak' as const,
        label: 'Kontrak',
        title: 'Kontrak',
        count: detailedDocCounts.kontrak,
        values: detailedDocCounts.values.kontrak,
        alwaysShow: false,
        tone: 'sky' as const,
      },
      {
        key: 'mou' as const,
        label: 'MoU',
        title: 'Nota Kesepahaman (Payung)',
        count: detailedDocCounts.mou,
        values: detailedDocCounts.values.mou,
        alwaysShow: true,
        tone: 'slate' as const,
      },
      {
        key: 'lainnya' as const,
        label: 'Lainnya',
        title: 'Rencana Implementasi / Lainnya',
        count: detailedDocCounts.lainnya,
        values: detailedDocCounts.values.lainnya,
        alwaysShow: false,
        tone: 'slate' as const,
      },
    ],
    [detailedDocCounts]
  );

  const pksFollowUpCount = React.useMemo(() => {
    if (viewMode !== 'dokumen') return 0;
    return (data as JoinedDokumen[]).filter((d) => {
      const j = (d.jenis_dokumen || '').toUpperCase();
      const isPks = j.includes('PKS') || j.includes('PERJANJIAN KERJASAMA') || j.includes('PERJANJIAN KERJA SAMA');
      return isPks && Boolean(d.ref_mou && d.ref_mou.trim());
    }).length;
  }, [data, viewMode]);

  // Mode 'kegiatan': dukungan IKU, jenis dokumen (MoU, PKS, Kontrak, IA, PSM), & jumlah mitra unik
  const kegiatanSummary = React.useMemo(() => {
    const empty = {
      withIku: 0,
      ikuPct: 0,
      uniqueMitraCount: 0,
      ikuBreakdown: [] as { name: string; count: number; stroke: string; dotClass: string }[],
      ikuSlices: [] as { name: string; pct: number; offset: number; stroke: string }[],
      docTypeList: [] as { label: string; count: number; dotClass: string; barClass: string; title: string }[],
      totalDocs: 0,
    };
    if (viewMode !== 'kegiatan') return empty;

    let withIku = 0;
    const ikuMap = new Map<string, { name: string; count: number }>();
    const docTypeCounts = { mou: 0, pks: 0, kontrak: 0, ia: 0, psm: 0 };
    const uniqueMitras = new Set<string>();

    (data as JoinedKegiatan[]).forEach((k) => {
      k.mitras.forEach((m) => {
        const mName = (m.nama || '').trim().toUpperCase();
        if (mName) uniqueMitras.add(mName);
      });

      const ikus = splitIku(k.iku);
      if (ikus.length > 0) {
        withIku++;
        const seenIku = new Set<string>();
        ikus.forEach((item) => {
          const key = item.toUpperCase();
          if (seenIku.has(key)) return;
          seenIku.add(key);
          const existing = ikuMap.get(key);
          if (existing) existing.count++;
          else ikuMap.set(key, { name: item, count: 1 });
        });
      }

      const rawTypes = k.linked_dokumen.length > 0
        ? k.linked_dokumen.map((doc) => doc.jenis_dokumen)
        : splitMulti(k.jenis_dokumen);
      const flags = { mou: false, pks: false, kontrak: false, ia: false, psm: false };

      rawTypes.forEach((raw) => {
        const j = (raw || '').trim().toUpperCase();
        if (!j) return;
        if (j.includes('MOU') || j.includes('NOTA KESEPAHAMAN')) flags.mou = true;
        if (j.includes('PKS') || j.includes('PERJANJIAN KERJA')) flags.pks = true;
        if (j.includes('KONTRAK')) flags.kontrak = true;
        if (j === 'IA' || j.includes('IMPLEMENTATION') || j.includes('RENCANA IMPLEMENTASI')) flags.ia = true;
        if (j.includes('PSM') || j.includes('SWAKELOLA')) flags.psm = true;
      });

      if (flags.mou) docTypeCounts.mou++;
      if (flags.pks) docTypeCounts.pks++;
      if (flags.kontrak) docTypeCounts.kontrak++;
      if (flags.ia) docTypeCounts.ia++;
      if (flags.psm) docTypeCounts.psm++;
    });

    const ikuPalette = [
      { stroke: '#0284C7', dotClass: 'bg-sky-600' },
      { stroke: '#0D9488', dotClass: 'bg-teal-600' },
      { stroke: '#7C3AED', dotClass: 'bg-violet-600' },
      { stroke: '#EA580C', dotClass: 'bg-orange-600' },
      { stroke: '#059669', dotClass: 'bg-emerald-600' },
      { stroke: '#2563EB', dotClass: 'bg-blue-600' },
      { stroke: '#D97706', dotClass: 'bg-amber-600' },
      { stroke: '#E11D48', dotClass: 'bg-rose-600' },
    ];

    const ikuBreakdown = Array.from(ikuMap.values())
      .sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))
      .map((item, idx) => ({
        ...item,
        ...ikuPalette[idx % ikuPalette.length],
      }));

    const nonIkuCount = Math.max(0, data.length - withIku);
    const ikuMentionSum = ikuBreakdown.reduce((acc, item) => acc + item.count, 0);
    const ikuDenom = ikuMentionSum + nonIkuCount || 1;
    const ikuSlices: { name: string; pct: number; offset: number; stroke: string }[] = [];
    let ikuOffset = 0;
    ikuBreakdown.forEach((item) => {
      const pct = (item.count / ikuDenom) * 100;
      ikuSlices.push({ name: item.name, pct, offset: ikuOffset, stroke: item.stroke });
      ikuOffset += pct;
    });
    if (nonIkuCount > 0) {
      ikuSlices.push({
        name: 'Non-IKU',
        pct: (nonIkuCount / ikuDenom) * 100,
        offset: ikuOffset,
        stroke: '#E2E8F0',
      });
    }

    const docTypeList = [
      { label: 'MoU', count: docTypeCounts.mou, dotClass: 'bg-teal-500', barClass: 'bg-teal-500', title: 'Nota Kesepahaman' },
      { label: 'PKS', count: docTypeCounts.pks, dotClass: 'bg-sky-600', barClass: 'bg-sky-600', title: 'Perjanjian Kerja Sama' },
      { label: 'Kontrak', count: docTypeCounts.kontrak, dotClass: 'bg-orange-500', barClass: 'bg-orange-500', title: 'Kontrak' },
      { label: 'IA', count: docTypeCounts.ia, dotClass: 'bg-violet-600', barClass: 'bg-violet-600', title: 'Implementation Arrangement' },
      { label: 'PSM', count: docTypeCounts.psm, dotClass: 'bg-emerald-600', barClass: 'bg-emerald-600', title: 'Perjanjian Swakelola Mitra' },
    ];

    const totalDocs = docTypeList.reduce((acc, d) => acc + d.count, 0);

    return {
      withIku,
      ikuPct: Math.round((withIku / (data.length || 1)) * 100),
      uniqueMitraCount: uniqueMitras.size,
      ikuBreakdown,
      ikuSlices,
      docTypeList,
      totalDocs,
    };
  }, [data, viewMode]);

  const growth = React.useMemo(() => {
    if (previousCount === undefined) return null;
    if (previousCount === 0) return data.length > 0 ? { text: 'Baru', positive: true } : null;
    const pct = ((data.length - previousCount) / previousCount) * 100;
    return { text: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`, positive: pct >= 0 };
  }, [data.length, previousCount]);

  const trendPaths = React.useMemo(() => buildTrendPaths(trend), [trend]);

  // Ranking Kategori / Ruang Lingkup (Top 5 per halaman)
  const [categoryPage, setCategoryPage] = React.useState(0);
  const [unitPage, setUnitPage] = React.useState(0);
  const [expiringPage, setExpiringPage] = React.useState(0);
  const [mitraGroupTab, setMitraGroupTab] = React.useState<'kategori' | 'sub_kategori'>('kategori');
  const [mitraCatPage, setMitraCatPage] = React.useState(0);
  const [mitraSubCatPage, setMitraSubCatPage] = React.useState(0);

  const mitraStats = React.useMemo(() => {
    if (viewMode !== 'mitra') {
      return {
        rankedCategories: [] as { name: string; count: number }[],
        rankedSubCategories: [] as { name: string; count: number }[],
        nasionalCount: 0,
        internasionalCount: 0,
      };
    }
    const counts: Record<string, { label: string; count: number }> = {};
    const subCounts: Record<string, { label: string; count: number }> = {};
    let nasionalCount = 0;
    let internasionalCount = 0;

    mitras.forEach((m) => {
      const w = (m.wilayah_kerjasama || '').toUpperCase();
      if (w === 'NASIONAL') nasionalCount++;
      else if (w === 'INTERNASIONAL') internasionalCount++;
    });

    (mitraKategoriData ?? mitras).forEach((m) => {
      const label = (m.kategori || '').trim() || 'Lainnya';
      const key = label.toUpperCase();
      if (!counts[key]) counts[key] = { label, count: 0 };
      counts[key].count++;
    });

    (mitraSubKategoriData ?? mitras).forEach((m) => {
      const subLabel = resolveMitraSubKategori(m);
      const subKey = subLabel.toUpperCase();
      if (!subCounts[subKey]) subCounts[subKey] = { label: subLabel, count: 0 };
      subCounts[subKey].count++;
    });

    const rankedCategories = Object.values(counts)
      .map((item) => ({ name: item.label, count: item.count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'id'));

    const rankedSubCategories = Object.values(subCounts)
      .map((item) => ({ name: item.label, count: item.count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'id'));

    return { rankedCategories, rankedSubCategories, nasionalCount, internasionalCount };
  }, [mitras, mitraKategoriData, mitraSubKategoriData, viewMode]);

  const rankedUnits = React.useMemo(() => {
    if (viewMode !== 'kegiatan') return [];
    const source = unitData ?? data;
    const counts: Record<string, number> = {};
    (source as JoinedKegiatan[]).forEach((k) => {
      new Set(k.units).forEach((u) => {
        if (u) counts[u] = (counts[u] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'id'));
  }, [unitData, data, viewMode]);

  const rankedCategories = React.useMemo(() => {
    const source = kategoriData ?? data;
    const counts: Record<string, number> = {};
    source.forEach((d) => {
      const items = splitMulti(d.program);
      if (items.length === 0) {
        counts['Lainnya'] = (counts['Lainnya'] || 0) + 1;
      } else {
        new Set(items).forEach((cat) => {
          counts[cat] = (counts[cat] || 0) + 1;
        });
      }
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'id'));
  }, [kategoriData, data]);

  const isKegiatan = viewMode === 'kegiatan';
  const activeIkuSet = React.useMemo(
    () => new Set(activeIku.map((x) => x.trim().toUpperCase())),
    [activeIku]
  );

  if (viewMode === 'mitra') {
    return (
      <div className="w-full space-y-4">
        {mitras.length === 0 && (
          <div className="flex items-center gap-2 rounded-2xl border border-dashed border-orange-200 bg-orange-50/70 px-4 py-3 text-xs font-medium text-orange-800">
            <FileText className="h-4 w-4 shrink-0 text-orange-500" />
            Tidak ada data mitra yang cocok dengan filter saat ini.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MitraMapCard
            mitras={mitras}
            activeWilayah={mitraWilayah}
            activeLocations={activeMitraLokasi}
            hasActiveLocationFilter={hasActiveMitraLokasi}
            onSelectLocation={onFilterMitraLokasi}
            onClearLocation={onClearMitraLokasi}
          />

          <RankedBarCard
            title={mitraGroupTab === 'kategori' ? 'Jumlah Mitra per Kategori' : 'Jumlah Mitra per Sub Kategori'}
            unitNoun={mitraGroupTab === 'kategori' ? 'Kategori' : 'Sub Kategori'}
            emptyText={
              mitraGroupTab === 'kategori'
                ? 'Tidak ada data kategori mitra'
                : 'Tidak ada data sub kategori mitra'
            }
            countSuffix="Mitra"
            footerRight={`${mitras.length} Mitra (${mitraStats.nasionalCount} Nas · ${mitraStats.internasionalCount} Int)`}
            items={mitraGroupTab === 'kategori' ? mitraStats.rankedCategories : mitraStats.rankedSubCategories}
            page={mitraGroupTab === 'kategori' ? mitraCatPage : mitraSubCatPage}
            onPageChange={mitraGroupTab === 'kategori' ? setMitraCatPage : setMitraSubCatPage}
            tone="sky"
            activeItems={mitraGroupTab === 'kategori' ? activeMitraKategori : activeMitraSubKategori}
            onClear={mitraGroupTab === 'kategori' ? onClearMitraKategori : onClearMitraSubKategori}
            onSelect={(name) =>
              mitraGroupTab === 'kategori'
                ? onFilterMitraKategori?.(name)
                : onFilterMitraSubKategori?.(name)
            }
            headerSlot={
              <div
                role="tablist"
                aria-label="Pilih pengelompokan mitra"
                className="mt-2 inline-flex items-center bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/80 gap-0.5 self-start"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mitraGroupTab === 'kategori'}
                  onClick={() => setMitraGroupTab('kategori')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    mitraGroupTab === 'kategori'
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-sky-700'
                  }`}
                >
                  Kategori
                  {activeMitraKategori.length > 0 && (
                    <span className="ml-1 opacity-80">({activeMitraKategori.length})</span>
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mitraGroupTab === 'sub_kategori'}
                  onClick={() => setMitraGroupTab('sub_kategori')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    mitraGroupTab === 'sub_kategori'
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-sky-700'
                  }`}
                >
                  Sub Kategori
                  {activeMitraSubKategori.length > 0 && (
                    <span className="ml-1 opacity-80">({activeMitraSubKategori.length})</span>
                  )}
                </button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {data.length === 0 && (
        <div className="flex items-center gap-2 rounded-2xl border border-dashed border-orange-200 bg-orange-50/70 px-4 py-3 text-xs font-medium text-orange-800">
          <FileText className="h-4 w-4 shrink-0 text-orange-500" />
          Tidak ada data {isKegiatan ? 'kerja sama' : 'dokumen kerja sama'} yang cocok dengan filter pada periode {periodLabel}.
        </div>
      )}

      {/* 3 Main Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Total Kerja Sama / Total Dokumen Kerja Sama */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-xs p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-sky-800 uppercase tracking-wider">
                {isKegiatan ? 'Total Kerja Sama' : 'Total Dokumen Kerja Sama'}
              </span>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <span className="text-3xl font-extrabold text-slate-900">{data.length}</span>
                <span className="text-xs text-slate-500 font-semibold">
                  {isKegiatan ? 'kegiatan' : 'dokumen'}
                </span>
                {isKegiatan && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200/80 text-[11px] font-bold">
                    {kegiatanSummary.uniqueMitraCount} Mitra
                  </span>
                )}
              </div>
            </div>
            {growth && (
              <span
                title={`${previousCount} ${isKegiatan ? 'kegiatan' : 'dokumen'} ${comparisonLabel}`}
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                  growth.positive
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-rose-700 bg-rose-50 border-rose-200'
                }`}
              >
                {growth.text} <span className="font-medium opacity-75">{comparisonLabel}</span>
              </span>
            )}
          </div>

          {isKegiatan ? (
            <div className="my-2 space-y-2.5 flex-1 flex flex-col justify-center">
              {/* Single Compact Donut Row: Dukungan IKU */}
              <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-sky-50/50 border border-sky-100">
                <MiniDonut
                  slices={kegiatanSummary.ikuSlices}
                  centerPrimary={`${kegiatanSummary.ikuPct}%`}
                  centerSecondary={`${kegiatanSummary.withIku} KS`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-900">
                      Dukungan IKU
                    </span>
                    <span className="text-[10px] font-semibold text-sky-700">
                      {kegiatanSummary.withIku}/{data.length}
                    </span>
                  </div>
                  {kegiatanSummary.ikuBreakdown.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Belum ada IKU</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
                      {kegiatanSummary.ikuBreakdown.map((item) => {
                        const isItemActive = activeIkuSet.has(item.name.trim().toUpperCase());
                        return (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => onFilterIku?.(item.name)}
                            title={
                              isItemActive
                                ? `Klik lagi untuk tampilkan semua (${item.name})`
                                : `Klik untuk filter ${item.name} (${item.count} kegiatan)`
                            }
                            className={`flex items-center justify-between px-1 py-0.5 rounded transition-colors cursor-pointer ${
                              isItemActive
                                ? 'bg-sky-100 ring-1 ring-sky-400/60'
                                : 'hover:bg-sky-100/70'
                            }`}
                          >
                            <span className="flex items-center gap-1 text-slate-700 font-medium truncate">
                              <span className={`w-2 h-2 rounded-full ${item.dotClass} shrink-0`} />
                              <span className="truncate">{item.name}</span>
                            </span>
                            <span className="font-bold text-slate-900 tabular-nums shrink-0 ml-1">
                              {item.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Segmented Bar + Inline Legend: Jenis Dokumen */}
              <div className="space-y-1.5 px-0.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold uppercase tracking-wider text-slate-600">
                    Dokumen Pendukung
                  </span>
                  <span className="font-bold text-slate-800">
                    {kegiatanSummary.totalDocs} Dokumen
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
                  {kegiatanSummary.totalDocs > 0 &&
                    kegiatanSummary.docTypeList.map((doc) => {
                      if (doc.count === 0) return null;
                      const pct = (doc.count / kegiatanSummary.totalDocs) * 100;
                      return (
                        <div
                          key={doc.label}
                          style={{ width: `${pct}%` }}
                          className={`h-full ${doc.barClass} transition-all duration-500`}
                          title={`${doc.label} (${doc.title}): ${doc.count}`}
                        />
                      );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px]">
                  {kegiatanSummary.docTypeList.map((doc) => (
                    <span
                      key={doc.label}
                      title={doc.title}
                      className="inline-flex items-center gap-1 text-slate-600"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${doc.dotClass} shrink-0`} />
                      <span className="font-medium">{doc.label}</span>
                      <span className="font-bold text-slate-800 tabular-nums">{doc.count}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="my-2.5 space-y-2">
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-50/80 border border-sky-200/60 text-xs">
                  <span className="text-slate-600 font-medium">Tindak Lanjut MoU Sebelumnya:</span>
                  <span className="font-bold text-sky-800">{pksFollowUpCount} PKS</span>
                </div>

                <div className="pt-1.5 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-600">
                    {docTypeBadges.map((badge) => {
                      const isActive =
                        badge.values.length > 0 &&
                        badge.values.some((v) => activeJenisSet.has(v.trim().toUpperCase()));
                      if (!badge.alwaysShow && badge.count === 0 && !isActive) return null;
                      const isClickable = badge.values.length > 0 && Boolean(onFilterJenisDokumen);
                      const baseClass =
                        badge.tone === 'sky'
                          ? isActive
                            ? 'bg-sky-600 text-white font-semibold ring-1 ring-sky-400/60'
                            : 'bg-sky-100 text-sky-800 font-semibold'
                          : isActive
                            ? 'bg-sky-600 text-white font-semibold ring-1 ring-sky-400/60'
                            : 'bg-slate-100 font-medium text-slate-600';

                      return (
                        <button
                          key={badge.key}
                          type="button"
                          disabled={!isClickable}
                          onClick={() => onFilterJenisDokumen?.(badge.values)}
                          title={
                            !isClickable
                              ? badge.title
                              : isActive
                                ? `Klik lagi untuk tampilkan semua (${badge.label})`
                                : `Klik untuk filter ${badge.title} (${badge.count})`
                          }
                          className={`px-1.5 py-0.5 rounded transition-all ${baseClass} ${
                            isClickable
                              ? 'cursor-pointer hover:brightness-95'
                              : 'opacity-50 cursor-default'
                          }`}
                        >
                          {badge.label}: {badge.count}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Trend Line Chart (dokumen mode only) */}
              <div className="w-full h-12 my-1 relative">
                {trendPaths ? (
                  <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0284C7" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#0284C7" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={trendPaths.area} fill="url(#areaGradient)" className="transition-all duration-500" />
                    <path
                      d={trendPaths.line}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                      className="transition-all duration-500"
                    />
                  </svg>
                ) : (
                  <div className="h-full flex items-center justify-center text-[11px] text-slate-400">
                    Tren tidak tersedia
                  </div>
                )}
              </div>
            </>
          )}

          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>{periodLabel}</span>
            {isKegiatan && activeIku.length > 0 && onClearIku && (
              <button
                type="button"
                onClick={onClearIku}
                className="text-rose-600 hover:text-rose-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>✕ Tampilkan Semua</span>
              </button>
            )}
            {!isKegiatan && activeJenisDokumen.length > 0 && onClearJenisDokumen && (
              <button
                type="button"
                onClick={onClearJenisDokumen}
                className="text-rose-600 hover:text-rose-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>✕ Tampilkan Semua</span>
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Top Unit (kegiatan) or Dokumen Akan Berakhir (dokumen) */}
        {isKegiatan ? (
          <RankedBarCard
            title="Top Unit Kerja Sama"
            unitNoun="Unit"
            emptyText="Tidak ada data unit"
            countSuffix="KS"
            footerRight={`${rankedUnits.length} Unit Aktif`}
            items={rankedUnits}
            page={unitPage}
            onPageChange={setUnitPage}
            tone="teal"
            activeItems={activeUnit}
            onClear={onClearUnit}
            onSelect={(name) => onFilterUnit?.(name)}
          />
        ) : (
          <ExpiringDocumentsCard
            items={expiringDocuments}
            page={expiringPage}
            onPageChange={setExpiringPage}
            onSelect={onSelectDokumen}
          />
        )}

        {/* Card 3: Top Kategori (kegiatan) or Statistik Pengajuan (dokumen) */}
        {isKegiatan ? (
          <RankedBarCard
            title="Top Kategori Kerja Sama"
            unitNoun="Kategori"
            emptyText="Tidak ada data kategori"
            countSuffix="KS"
            footerRight={`${data.length} Kegiatan`}
            items={rankedCategories}
            page={categoryPage}
            onPageChange={setCategoryPage}
            tone="sky"
            activeItems={activeKategori}
            onClear={onClearKategori}
            onSelect={(name) => {
              if (onFilterKategori) onFilterKategori(name);
              else onFilterProgram?.(name);
            }}
          />
        ) : (
          <PengajuanStatsCard
            pengajuan={pengajuan}
            periodLabel={periodLabel}
            onSelectStatus={onSelectPengajuanStatus}
          />
        )}
      </div>
    </div>
  );
}

function PengajuanStatsCard({
  pengajuan,
  periodLabel,
  onSelectStatus,
}: {
  pengajuan: PengajuanSummary[];
  periodLabel: string;
  onSelectStatus?: (status: PengajuanModalStatus) => void;
}) {
  const counts = React.useMemo(() => {
    let onProcess = 0;
    let stagnan = 0;
    let discontinued = 0;
    let success = 0;

    pengajuan.forEach((p) => {
      const s = (p.status_pengajuan || '').trim().toUpperCase();
      if (s === 'ON PROCESS') onProcess++;
      else if (s === 'STAGNAN') stagnan++;
      else if (s === 'DISCONTINUED') discontinued++;
      else if (s === 'FINISHED' || s === 'SUCCESS') success++;
    });

    const total = onProcess + stagnan + discontinued + success;
    const denom = total || 1;
    const successPct = total > 0 ? Math.round((success / denom) * 100) : 0;

    const items: {
      label: string;
      statusKey: PengajuanModalStatus | null;
      count: number;
      pct: number;
      barWidth: number;
      dotClass: string;
      badgeClass: string;
      rowClass: string;
    }[] = [
      {
        label: 'On Process',
        statusKey: 'ON PROCESS',
        count: onProcess,
        pct: total > 0 ? Math.round((onProcess / denom) * 100) : 0,
        barWidth: total > 0 ? (onProcess / denom) * 100 : 0,
        dotClass: 'bg-sky-500',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200/80',
        rowClass: 'bg-sky-50/50 border-sky-100',
      },
      {
        label: 'Stagnan',
        statusKey: 'STAGNAN',
        count: stagnan,
        pct: total > 0 ? Math.round((stagnan / denom) * 100) : 0,
        barWidth: total > 0 ? (stagnan / denom) * 100 : 0,
        dotClass: 'bg-amber-500',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
        rowClass: 'bg-amber-50/50 border-amber-100',
      },
      {
        label: 'Discontinued',
        statusKey: 'DISCONTINUED',
        count: discontinued,
        pct: total > 0 ? Math.round((discontinued / denom) * 100) : 0,
        barWidth: total > 0 ? (discontinued / denom) * 100 : 0,
        dotClass: 'bg-rose-500',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200/80',
        rowClass: 'bg-rose-50/50 border-rose-100',
      },
      {
        label: 'Success',
        statusKey: null,
        count: success,
        pct: successPct,
        barWidth: total > 0 ? (success / denom) * 100 : 0,
        dotClass: 'bg-emerald-500',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
        rowClass: 'bg-emerald-50/50 border-emerald-100',
      },
    ];

    return { total, successPct, items };
  }, [pengajuan]);

  return (
    <div className="bg-white rounded-2xl border border-sky-100 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2 pb-1">
        <div>
          <span className="text-xs font-bold text-sky-800 uppercase tracking-wider block">
            Statistik Pengajuan
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            {counts.total} Pengajuan
          </span>
        </div>
        {counts.total > 0 && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0">
            {counts.successPct}% Success
          </span>
        )}
      </div>

      <div className="my-2 space-y-2.5 flex-1 flex flex-col justify-center">
        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
          {counts.total > 0 &&
            counts.items.map((item) => {
              if (item.count === 0) return null;
              return (
                <div
                  key={item.label}
                  style={{ width: `${item.barWidth}%` }}
                  className={`h-full ${item.dotClass} transition-all duration-500`}
                  title={`${item.label}: ${item.count} (${item.pct}%)`}
                />
              );
            })}
        </div>

        <div className="space-y-1.5">
          {counts.items.map((item) => {
            const content = (
              <>
                <span className="flex items-center gap-2 font-semibold text-slate-700">
                  <span className={`w-2 h-2 rounded-full ${item.dotClass} shrink-0`} />
                  <span>{item.label}</span>
                </span>
                <span className="flex items-center gap-1.5 tabular-nums">
                  <span className="font-bold text-slate-900">{item.count}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full border text-[10px] font-bold ${item.badgeClass}`}
                  >
                    {item.pct}%
                  </span>
                  {item.statusKey !== null && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                </span>
              </>
            );

            if (item.statusKey !== null) {
              const targetStatus = item.statusKey;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSelectStatus?.(targetStatus)}
                  title={`Klik untuk lihat daftar pengajuan ${item.label}`}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer hover:shadow-2xs hover:brightness-[0.98] transition-all ${item.rowClass}`}
                >
                  {content}
                </button>
              );
            }

            return (
              <div
                key={item.label}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs ${item.rowClass}`}
              >
                {content}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
        <span>{periodLabel}</span>
        <span className="font-semibold text-slate-600">Success Rate: {counts.successPct}%</span>
      </div>
    </div>
  );
}

function RankedBarCard({
  title,
  unitNoun,
  emptyText,
  countSuffix,
  footerRight,
  items,
  page,
  onPageChange,
  tone,
  activeItems = [],
  onClear,
  headerSlot,
  onSelect,
}: {
  title: string;
  unitNoun: string;
  emptyText: string;
  countSuffix: string;
  footerRight: string;
  items: { name: string; count: number }[];
  page: number;
  onPageChange: React.Dispatch<React.SetStateAction<number>>;
  tone: 'sky' | 'teal';
  activeItems?: string[];
  onClear?: () => void;
  headerSlot?: React.ReactNode;
  onSelect: (name: string) => void;
}) {
  const pageSize = 5;
  const totalPages = Math.ceil(items.length / pageSize) || 1;
  const safePage = Math.min(page, totalPages - 1);
  const currentItems = items.slice(safePage * pageSize, (safePage + 1) * pageSize);
  const maxCount = items[0]?.count || 1;
  const activeSet = new Set(activeItems.map((x) => x.trim().toUpperCase()));
  const hasActiveFilter = activeSet.size > 0;

  const fillClasses =
    tone === 'teal'
      ? 'from-teal-200 via-teal-100 to-teal-50 border-teal-500 group-hover:from-teal-300 group-hover:via-teal-200'
      : 'from-sky-200 via-sky-100 to-sky-50 border-sky-500 group-hover:from-sky-300 group-hover:via-sky-200';
  const rankTextClass = tone === 'teal' ? 'text-teal-900' : 'text-sky-900';

  return (
    <div className="bg-white rounded-2xl border border-sky-100 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between pb-1">
        <div>
          <span className="text-xs font-bold text-sky-800 uppercase tracking-wider block">
            {title}
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            {items.length === 0
              ? `0 ${unitNoun}`
              : `Rank ${safePage * pageSize + 1}–${Math.min(
                  (safePage + 1) * pageSize,
                  items.length
                )} dari ${items.length} ${unitNoun}`}
          </span>
        </div>

        <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => onPageChange((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title={`5 ${unitNoun} Sebelumnya`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-bold text-slate-600 px-1 select-none">
            {safePage + 1}/{totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title={`5 ${unitNoun} Berikutnya`}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {headerSlot}

      <div className="my-2 space-y-1.5 flex-1 flex flex-col justify-center">
        {currentItems.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400">{emptyText}</div>
        ) : (
          currentItems.map((item, idx) => {
            const rank = safePage * pageSize + idx + 1;
            const pct = Math.max(8, Math.round((item.count / maxCount) * 100));
            const isItemActive = activeSet.has(item.name.trim().toUpperCase());
            const isDimmed = hasActiveFilter && !isItemActive;
            return (
              <div
                key={item.name}
                onClick={() => onSelect(item.name)}
                className={`group relative w-full h-7 rounded-lg bg-slate-100/80 overflow-hidden border transition-all cursor-pointer ${
                  isItemActive
                    ? tone === 'teal'
                      ? 'border-teal-500 ring-1 ring-teal-400/40'
                      : 'border-sky-500 ring-1 ring-sky-400/40'
                    : 'border-slate-200/60 hover:border-sky-300'
                } ${isDimmed ? 'opacity-40 hover:opacity-80' : ''}`}
                title={
                  isItemActive
                    ? `Klik lagi untuk tampilkan semua (${item.name})`
                    : `Klik untuk filter: ${item.name} (${item.count})`
                }
              >
                <div
                  className={`h-full bg-gradient-to-r border-r-2 transition-all duration-300 ${fillClasses}`}
                  style={{ width: `${pct}%` }}
                />
                <div className="absolute inset-0 px-2.5 flex items-center justify-between pointer-events-none">
                  <div className="flex items-center gap-1.5 truncate pr-2">
                    <span className={`text-[10px] font-extrabold shrink-0 ${rankTextClass}`}>
                      #{rank}
                    </span>
                    <span
                      className="truncate font-semibold text-slate-800 text-[11px]"
                      title={item.name}
                    >
                      {item.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-900 shrink-0">
                    {item.count}{' '}
                    <span className="font-normal text-[10px] text-slate-500">
                      {countSuffix}
                    </span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
        {hasActiveFilter && onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="text-rose-600 hover:text-rose-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <span>✕ Tampilkan Semua</span>
          </button>
        ) : (
          <span className="text-sky-600 font-medium">Klik bar untuk filter tabel</span>
        )}
        <span className="font-semibold text-slate-600">{footerRight}</span>
      </div>
    </div>
  );
}

function MiniDonut({
  slices,
  centerPrimary,
  centerSecondary,
  sizeClass = 'w-16 h-16',
}: {
  slices: { name: string; pct: number; offset: number; stroke: string }[];
  centerPrimary: string;
  centerSecondary: string;
  sizeClass?: string;
}) {
  return (
    <div className={`relative ${sizeClass} flex items-center justify-center shrink-0`}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 42 42">
        <circle cx="21" cy="21" r="16" fill="none" stroke="#E2E8F0" strokeWidth="5" />
        {slices.map((slice) => (
          <circle
            key={slice.name}
            cx="21"
            cy="21"
            r="16"
            pathLength={100}
            fill="none"
            stroke={slice.stroke}
            strokeWidth="5"
            strokeDasharray={`${slice.pct} 100`}
            strokeDashoffset={-slice.offset}
            className="transition-all duration-500"
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="text-xs font-black text-slate-900">{centerPrimary}</span>
        <span className="text-[9px] font-semibold text-slate-500">{centerSecondary}</span>
      </div>
    </div>
  );
}

function ExpiringDocumentsCard({
  items,
  page,
  onPageChange,
  onSelect,
}: {
  items: { doc: JoinedDokumen; mitraName: string; daysRemaining: number }[];
  page: number;
  onPageChange: React.Dispatch<React.SetStateAction<number>>;
  onSelect?: (dok: JoinedDokumen) => void;
}) {
  const pageSize = 5;
  const totalPages = Math.ceil(items.length / pageSize) || 1;
  const safePage = Math.min(page, totalPages - 1);
  const currentItems = items.slice(safePage * pageSize, (safePage + 1) * pageSize);

  return (
    <div className="bg-white rounded-2xl border border-sky-100 shadow-xs p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between pb-1">
        <div>
          <span className="text-xs font-bold text-sky-800 uppercase tracking-wider block">
            Dokumen Akan Berakhir
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            {items.length === 0
              ? '0 Dokumen'
              : `${safePage * pageSize + 1}–${Math.min(
                  (safePage + 1) * pageSize,
                  items.length
                )} dari ${items.length} Dokumen`}
          </span>
        </div>

        <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => onPageChange((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="5 Dokumen Sebelumnya"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-bold text-slate-600 px-1 select-none">
            {safePage + 1}/{totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="5 Dokumen Berikutnya"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="my-2 flex-1 flex flex-col">
        {currentItems.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-6 text-xs text-slate-400 text-center">
            Tidak ada dokumen yang akan berakhir
          </div>
        ) : (
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-1 pr-2 font-bold">Mitra</th>
                <th className="py-1 w-24 text-right font-bold">Sisa Hari</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentItems.map((item) => {
                const badgeClass =
                  item.daysRemaining <= 30
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : item.daysRemaining <= 90
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200';
                const remainingLabel =
                  item.daysRemaining === 0 ? 'Hari ini' : `${item.daysRemaining} hari`;

                return (
                  <tr
                    key={item.doc.id}
                    onClick={() => onSelect?.(item.doc)}
                    className="hover:bg-sky-50/70 transition-colors cursor-pointer"
                    title={`${item.mitraName} • ${item.doc.jenis_dokumen || 'Dokumen'} • Berakhir ${formatDisplayDate(item.doc.tanggal_berakhir)}`}
                  >
                    <td className="py-1.5 pr-2">
                      <span className="block truncate text-[11px] font-semibold text-slate-800">
                        {item.mitraName}
                      </span>
                    </td>
                    <td className="py-1.5 text-right">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold tabular-nums ${badgeClass}`}
                      >
                        {remainingLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
        <span className="text-sky-600 font-medium">Klik baris untuk detail</span>
        <span className="font-semibold text-slate-600">{items.length} Dokumen</span>
      </div>
    </div>
  );
}
