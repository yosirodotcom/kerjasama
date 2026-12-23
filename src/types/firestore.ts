/**
 * Raw Firestore collection types matching `schema.txt` (1:1 with `data-kerjasama` sync).
 */

import type { KegiatanMediaItem, PengajuanTimeline } from './index';

type NullableString = string | null | undefined;
type NullableNumber = number | null | undefined;
type NullableBoolean = boolean | null | undefined;

export interface FsPengajuanKerjasama {
  id: string;
  status_pengajuan?: NullableString;
  tanggal_pengajuan?: NullableString;
  sifat_pengajuan?: NullableString;
  jenis_dokumen?: NullableString;
  judul_dokumen?: NullableString;
  tentang?: NullableString;
  durasi_perjanjian?: NullableNumber;
  satuan_durasi_perjanjian?: NullableString;
  inisiasi?: NullableString;
  ref_unit_polnep?: NullableString;
  ref_inisiator?: NullableString;
  link_pengajuan_kerjasama?: NullableString;
  timeline?: PengajuanTimeline | string | null;
}

export interface FsDokumenKerjasama {
  id: string;
  status_laporkerma?: NullableString;
  ref_pengajuan_kerjasama?: NullableString;
  ref_dokumen_induk?: NullableString;
  deskripsi?: NullableString;
  link_dokumen?: NullableString;
  nomor_dokumen?: NullableString;
  tanggal_penetapan?: NullableString;
  ref_penandatangan?: NullableString;
  tanggal_mulai?: NullableString;
  tanggal_berakhir?: NullableString;
  kelengkapan_data?: NullableBoolean;
}

export interface FsMitra {
  id: string;
  mitra?: NullableString;
  kategori_mitra?: NullableString;
  profil?: NullableString;
  sub_kategori_mitra?: NullableString;
  alamat?: NullableString;
  negara_mitra?: NullableString;
  provinsi_mitra?: NullableString;
  kabupaten_kota_mitra?: NullableString;
  email?: NullableString;
  telepon?: NullableString;
  kodepos?: NullableString;
  website?: NullableString;
  logo?: NullableString;
}

export interface FsPerson {
  id: string;
  nama?: NullableString;
  email?: NullableString;
  telepon?: NullableString;
  alamat?: NullableString;
  salutation?: NullableString;
}

export interface FsKegiatan {
  id: string;
  link_pengajuan_kerjasama?: NullableString;
  link_laporan_kegiatan?: NullableString;
  foto_kegiatan?: NullableString;
  cover_file_id?: NullableString;
  media_kegiatan?: KegiatanMediaItem[] | string | null;
  ref_pic?: NullableString;
  wilayah_kerjasama?: NullableString;
  ref_ruang_lingkup?: NullableString;
  sub_kategori?: NullableString;
  nama_kegiatan?: NullableString;
  deskripsi_kegiatan?: NullableString;
  tgl_mulai?: NullableString;
  tgl_selesai?: NullableString;
  nilai_kontrak?: NullableNumber;
  alokasi_anggaran?: NullableNumber;
  income_generate?: NullableNumber;
  sasaran_kegiatan?: NullableString;
  indikator_kinerja?: NullableString;
}

export interface FsRuangLingkupMap {
  id: string;
  ref_dokumen_kerjasama?: NullableString;
  ref_ruang_lingkup?: NullableString;
}

export interface FsAfiliasiPerson {
  id: string;
  ref_person?: NullableString;
  jenis_afiliasi?: NullableString;
  ref_mitra?: NullableString;
  ref_unit_polnep?: NullableString;
  jabatan?: NullableString;
  status_aktif?: NullableBoolean;
}

export interface FsMitraBekerjasama {
  id: string;
  ref_pengajuan_kerjasama?: NullableString;
  ref_mitra?: NullableString;
  ref_pic_mitra?: NullableString;
  ref_penandatangan_mitra?: NullableString;
  nomor_dokumen_mitra?: NullableString;
}

export interface FsIkuMap {
  id: string;
  ref_kegiatan?: NullableString;
  ref_IKU?: NullableString;
}

export interface FsKegiatanMap {
  id: string;
  ref_dokumen_kerjasama?: NullableString;
  ref_kegiatan?: NullableString;
}

export interface FsUnitPelaksana {
  id: string;
  ref_kegiatan?: NullableString;
  ref_person?: NullableString;
  ref_unit?: NullableString;
  status?: NullableString;
  no_id?: NullableString;
  jabatan?: NullableString;
}

export interface FsUnit {
  id: string;
  unit?: NullableString;
  kategori?: NullableString;
  kampus?: NullableString;
  jurusan?: NullableString;
}

export interface FsRuangLingkup {
  id: string;
  ruang_lingkup?: NullableString;
  jenis_kerjasama?: NullableString;
  kategori?: NullableString;
  keterangan?: NullableString;
}

export interface FsIku {
  id: string;
  iku?: NullableString;
  keterangan?: NullableString;
}

export interface FsKategoriMitra {
  id: string;
  kategori_mitra?: NullableString;
}
