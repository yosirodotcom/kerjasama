/**
 * Shared TypeScript declarations for the Kerjasama POLNEP app.
 */

export interface MitraInfo {
  id?: string;
  nama: string;
  kategori: string;
  sub_kategori?: string;
  negara_mitra?: string;
  provinsi_mitra?: string;
  kabupaten_kota_mitra?: string;
  kodepos?: string;
  logo?: string;
  penandatangan_mitra?: string;
  penandatangan_mitra_telepon?: string;
  penandatangan_mitra_email?: string;
  pic_mitra?: string;
  pic_mitra_telepon?: string;
  pic_mitra_email?: string;
  email_mitra?: string;
  telepon_mitra?: string;
  website_mitra?: string;
  alamat?: string;
  profil?: string;
}

export type MitraStatus = 'Active' | 'Expired' | 'None';

export interface MitraDokumenSummary {
  id: string;
  jenis_dokumen: string;
  nomor_dokumen: string;
  tentang: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  status: string;
  link_dokumen?: string;
}

export interface KegiatanMediaItem {
  file_id: string;
  name: string;
  type: 'image' | 'video';
  mime_type: string;
  folder: string;
}

export interface MitraKegiatanSummary {
  id: string;
  nama_kegiatan: string;
  program?: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  status: string;
  units: string[];
  cover_file_id?: string | null;
}

export interface JoinedMitra {
  id: string;
  nama: string;
  kategori: string;
  sub_kategori?: string;
  profil?: string;
  alamat?: string;
  negara_mitra?: string;
  provinsi_mitra?: string;
  kabupaten_kota_mitra?: string;
  lokasi: string;
  wilayah_kerjasama: string;
  email_mitra?: string;
  telepon_mitra?: string;
  kodepos?: string;
  website_mitra?: string;
  logo?: string;
  status_kerjasama: MitraStatus;
  jumlah_dokumen: number;
  jumlah_kegiatan: number;
  tahun_kerjasama: number[];
  jurusan: string;
  documents: MitraDokumenSummary[];
  activities: MitraKegiatanSummary[];
}

export interface MitraFilter {
  wilayah: StatsWilayah;
  kategori: string[];
  subKategori: string[];
  provinsi: string[];
  kabKota: string[];
  negara: string[];
  status: MitraStatus[];
  years: number[];
  jurusan: string[];
}

export interface JoinedDokumen {
  id: string;
  jenis_dokumen: string;
  nomor_dokumen: string;
  nomor_dokumen_mitra?: string;
  link_dokumen?: string;
  ref_dokumen_induk?: string;
  tentang: string;
  tanggal_penetapan: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  tgl_selesai_kegiatan?: string;
  deskripsi?: string;
  ref_mou?: string;
  ref_mou_link?: string;
  ruang_lingkup?: string;
  ruang_lingkup_list?: string[];
  unit_terafiliasi?: string;
  nama_penandatangan?: string;
  jabatan_penandatangan?: string;
  program?: string;
  sub_kategori?: string;
  iku?: string;
  wilayah_kerjasama?: string;
  judul_dokumen?: string;
  nama_inisiator?: string;
  inisiasi?: string;
  unit_pengaju?: string;
  pic_unit_pengaju?: string;
  kampus?: string;
  jurusan?: string;
  prodi?: string;
  rektorat?: string;
  alokasi_anggaran?: number | null;
  income_generate?: number | null;
  mitras: MitraInfo[];
}

export type DatasetViewMode = 'kegiatan' | 'dokumen' | 'mitra' | 'potensi';

export type PotensiStatus = 'Potensi' | 'Terealisasi' | 'Tanpa MoU';

export interface PotensiMouSummary {
  id: string;
  nomor_dokumen: string;
  tentang: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  link_dokumen?: string;
}

export interface PotensiKegiatanSummary {
  id: string;
  nama_kegiatan: string;
  jenis_dokumen: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  units: string[];
}

export interface PotensiDokumenLink {
  label: string;
  jenis_dokumen: string;
  nomor_dokumen?: string;
  url: string;
  is_mou: boolean;
}

export interface PotensiKerjaSamaRow {
  id: string;
  mitra_id?: string;
  mitra_nama: string;
  kategori_mitra: string;
  wilayah_kerjasama: string;
  ruang_lingkup: string;
  status_mou: 'Sudah MoU' | 'Tanpa MoU';
  status_potensi: PotensiStatus;
  jumlah_mou_aktif: number;
  jumlah_kegiatan: number;
  nomor_mou: string;
  tanggal_berakhir_mou: string;
  jenis_dokumen_kegiatan: string;
  unit_pelaksana: string[];
  dokumen_links: PotensiDokumenLink[];
  pks_links: PotensiDokumenLink[];
  mitras: MitraInfo[];
  mou_list: PotensiMouSummary[];
  kegiatan_list: PotensiKegiatanSummary[];
}

export interface PotensiFilter {
  status: PotensiStatus[];
  ruangLingkup: string[];
}

export interface LinkedDokumenInfo {
  id: string;
  jenis_dokumen: string;
  mitra_names: string[];
  tentang: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  nomor_dokumen_polnep: string;
  nomor_dokumen_mitra: string;
  link_dokumen?: string;
}

export interface JoinedKegiatan {
  id: string;
  nama_kegiatan: string;
  deskripsi_kegiatan?: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  wilayah_kerjasama?: string;
  program?: string;
  sub_kategori?: string;
  iku?: string;
  jurusan?: string;
  prodi?: string;
  kampus?: string;
  rektorat?: string;
  jenis_dokumen: string;
  nomor_dokumen: string;
  nomor_dokumen_mitra?: string;
  link_dokumen?: string;
  ref_dokumen_induk?: string;
  pic_kegiatan?: string;
  nilai_kontrak?: number | null;
  alokasi_anggaran?: number | null;
  income_generate?: number | null;
  sasaran_kegiatan?: string;
  indikator_kinerja?: string;
  link_laporan_kegiatan?: string;
  foto_kegiatan?: string;
  cover_file_id?: string | null;
  media_kegiatan?: KegiatanMediaItem[];
  units: string[];
  linked_dokumen: LinkedDokumenInfo[];
  mitras: MitraInfo[];
}

export type PengajuanModalStatus = 'ON PROCESS' | 'STAGNAN' | 'DISCONTINUED';

export type TimelineStepStatus = 'done' | 'in_progress' | 'upcoming' | 'skipped';

export interface TimelineSubItem {
  code: string;
  label: string;
  done: boolean;
}

export interface TimelineStep {
  order: number;
  code: string;
  label: string;
  pelaksana: string;
  status: TimelineStepStatus;
  tanggal_mulai: string | null;
  tanggal_selesai: string | null;
  running_days: number | null;
  sub_items: TimelineSubItem[];
}

export interface PengajuanTimeline {
  tanggal_mulai: string | null;
  tanggal_selesai: string | null;
  total_hari: number | null;
  posisi_saat_ini: string | null;
  completed_steps: number;
  total_steps: number;
  updated_at: string;
  steps: TimelineStep[];
}

export interface PengajuanSummary {
  id: string;
  status_pengajuan: string;
  tanggal_pengajuan: string;
  sifat_pengajuan?: string;
  jenis_dokumen: string;
  judul_dokumen?: string;
  tentang?: string;
  inisiasi?: string;
  unit_pengaju?: string;
  nama_inisiator?: string;
  wilayah_kerjasama?: string;
  jurusan?: string;
  prodi?: string;
  link_pengajuan_kerjasama?: string;
  mitras: MitraInfo[];
  timeline?: PengajuanTimeline | null;
}

export interface CooperationDataset {
  documents: JoinedDokumen[];
  activities: JoinedKegiatan[];
  mitras: JoinedMitra[];
  pengajuan: PengajuanSummary[];
  jurusanProdiMap: Record<string, string[]>;
}

/** Period granularity for the statistics filter. */
export type StatsPeriodMode = 'year' | 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'range';

/** Cooperation region filter. */
export type StatsWilayah = 'all' | 'NASIONAL' | 'INTERNASIONAL';

/** Cooperation status filter. */
export type StatsStatus = 'Active' | 'Expired';

/** Cooperation financial/funding filter. */
export type StatsKeuangan = 'alokasi_anggaran' | 'income_generate';

/**
 * Filter state for the statistics cards and cooperation table.
 * Date-based filtering is evaluated against `tanggal_mulai`.
 */
export interface StatsFilter {
  /** Selected years (min 2021, max current year). Empty array = all years. Ignored when `period === 'range'`. */
  years: number[];
  period: StatsPeriodMode;
  /** Manual range start, `yyyy-MM-dd` (only used when `period === 'range'`). */
  dateFrom: string;
  /** Manual range end, `yyyy-MM-dd` (only used when `period === 'range'`). */
  dateTo: string;
  wilayah: StatsWilayah;
  /** Selected document types (multi-select). Empty array = all types. */
  jenisDokumen: string[];
  /** Selected categories / ruang lingkup (multi-select). Empty array = all categories. */
  kategori: string[];
  /** Selected IKU values (multi-select). Empty array = all IKUs. */
  iku: string[];
  /** Selected status values (multi-select). Empty array = all statuses. */
  status: StatsStatus[];
  /** Selected financial indicators (multi-select OR, > 0). Empty array = all. */
  keuangan: StatsKeuangan[];
  /** Selected jurusan (multi-select). Empty array = all jurusan. */
  jurusan: string[];
  /** Selected prodi (multi-select, limited to selected jurusan). Empty array = all prodi. */
  prodi: string[];
}

/** Prodi options grouped under their jurusan (for cascading multi-select). */
export interface ProdiGroup {
  jurusan: string;
  prodi: string[];
}

/** Resolved inclusive date range for a filter. */
export interface StatsDateRange {
  start: Date;
  end: Date;
}

/** Progress state of the bulk "ZIP Dokumen" download. */
export interface ZipDownloadState {
  isOpen: boolean;
  total: number;
  current: number;
  currentName: string;
  stage: 'preparing' | 'downloading' | 'zipping' | 'completed' | 'error';
  errorMessage?: string;
  successCount: number;
  failedCount: number;
}
