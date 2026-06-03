'use client';

import React, { useEffect, useState, useRef } from 'react';
import { usePegawai } from '../layout';
import * as XLSX from 'xlsx';
import { 
  FileSpreadsheet, 
  Upload, 
  CheckCircle, 
  AlertTriangle, 
  Search, 
  Loader2 
} from 'lucide-react';

interface AbsensiRecord {
  id?: string;
  tgl_absensi: string;
  jam_masuk: string;
  jam_keluar: string;
  keterangan: string;
  pegawai?: {
    nama_lengkap: string;
    nip: string;
  };
}

export default function AbsensiPage() {
  const { pegawai } = usePegawai();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [records, setRecords] = useState<AbsensiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Excel Import states
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const fetchAttendance = async () => {
    if (!pegawai) return;
    setLoading(true);
    try {
      const res = await fetch('/api/absensi');
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      }
    } catch (err) {
      console.error('Error fetching absensi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pegawai]);

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadStatus(null);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const rawData = XLSX.utils.sheet_to_json(ws);

        if (rawData.length === 0) {
          setUploadStatus({ success: false, message: 'File Excel kosong atau tidak sesuai template.' });
          setUploading(false);
          return;
        }

        // Kirim data mentah hasil parsing Excel ke API backend
        const res = await fetch('/api/absensi', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ rawExcelData: rawData })
        });

        const data = await res.json();

        if (!res.ok) {
          setUploadStatus({ success: false, message: data.message || 'Gagal mengimpor absensi.' });
        } else {
          setUploadStatus({ success: true, message: data.message });
          fetchAttendance(); // Refresh tabel
        }

      } catch (err: any) {
        console.error('Import error:', err);
        setUploadStatus({ success: false, message: `Gagal mengimpor file: ${err.message || 'Format tidak didukung'}` });
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = ''; // Reset file input
      }
    };

    reader.readAsBinaryString(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const filteredRecords = records.filter((rec) => {
    const searchString = searchTerm.toLowerCase();
    const namaMatch = rec.pegawai?.nama_lengkap.toLowerCase().includes(searchString);
    const nipMatch = rec.pegawai?.nip.toLowerCase().includes(searchString);
    const tglMatch = rec.tgl_absensi.includes(searchString);
    const ketMatch = rec.keterangan.toLowerCase().includes(searchString);
    return namaMatch || nipMatch || tglMatch || ketMatch;
  });

  if (!pegawai) return null;

  return (
    <div className="space-y-6">
      
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100">Riwayat Kehadiran (Absensi)</h1>
          <p className="text-sm text-slate-400 mt-1">
            {pegawai.role === 'HR' 
              ? 'Kelola dan unggah berkas rekap absensi seluruh karyawan.'
              : 'Daftar catatan kehadiran Anda yang tercatat oleh sistem.'}
          </p>
        </div>

        {/* Panel Excel Upload untuk HRD */}
        {pegawai.role === 'HR' && (
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleExcelImport}
              accept=".xlsx, .xls"
              className="hidden"
            />
            <button
              onClick={triggerFileInput}
              disabled={uploading}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg px-4 py-2.5 text-sm transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses File...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Impor Excel Absensi</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Notifikasi Impor Status */}
      {uploadStatus && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 text-sm animate-slide-down ${
          uploadStatus.success 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {uploadStatus.success ? (
            <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{uploadStatus.message}</span>
        </div>
      )}

      {/* Filter / Pencarian */}
      <div className="flex items-center bg-slate-900 border border-slate-800 focus-within:border-indigo-500/50 rounded-xl px-4 py-3 max-w-md transition-colors animate-fade-up">
        <Search className="text-slate-500 w-5 h-5 shrink-0" />
        <input
          type="text"
          placeholder="Cari berdasarkan tanggal, nama, atau NIP..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-transparent text-sm text-slate-200 pl-3 focus:outline-none"
        />
      </div>

      {/* Tabel Data Absensi */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg animate-fade-up">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
            <span className="text-sm">Memuat data absensi...</span>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <FileSpreadsheet className="w-12 h-12 mx-auto text-slate-700" />
            <p className="text-sm font-semibold">Tidak Ada Data Absensi</p>
            <p className="text-xs max-w-md mx-auto">
              {pegawai.role === 'HR'
                ? 'Belum ada absensi yang diunggah. Gunakan tombol "Impor Excel Absensi" untuk memasukkan data.'
                : 'Belum ada data absensi bulanan Anda yang diunggah oleh HR.'}
            </p>
          </div>
        ) : (
          <>
          <div className="overflow-x-auto hidden md:block">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                  {pegawai.role === 'HR' && (
                    <>
                      <th className="p-4">NIP</th>
                      <th className="p-4">Nama Pegawai</th>
                    </>
                  )}
                  <th className="p-4">Tanggal Absen</th>
                  <th className="p-4">Jam Masuk</th>
                  <th className="p-4">Jam Keluar</th>
                  <th className="p-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredRecords.map((rec, idx) => (
                  <tr key={rec.id || idx} className="hover:bg-slate-800/30 transition-colors text-slate-200">
                    {pegawai.role === 'HR' && (
                      <>
                        <td className="p-4 font-mono text-xs">{rec.pegawai?.nip}</td>
                        <td className="p-4 font-semibold">{rec.pegawai?.nama_lengkap}</td>
                      </>
                    )}
                    <td className="p-4">{rec.tgl_absensi}</td>
                    <td className="p-4 font-mono text-xs text-slate-300">{rec.jam_masuk || '-'}</td>
                    <td className="p-4 font-mono text-xs text-slate-300">{rec.jam_keluar || '-'}</td>
                    <td className="p-4">
                      <span className={`inline-block text-xs px-2.5 py-1 rounded-full font-medium ${
                        rec.keterangan === 'Datang Tepat Waktu' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : rec.keterangan === 'Terlambat'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {rec.keterangan}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Daftar kartu absensi versi mobile */}
          <div className="md:hidden divide-y divide-slate-800/60">
            {filteredRecords.map((rec, idx) => (
              <div key={rec.id || idx} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {pegawai.role === 'HR' && (
                      <>
                        <p className="text-sm font-semibold text-slate-100 truncate">{rec.pegawai?.nama_lengkap}</p>
                        <p className="text-[11px] text-slate-500 font-mono">{rec.pegawai?.nip}</p>
                      </>
                    )}
                    <p className={`text-sm text-slate-300 ${pegawai.role === 'HR' ? 'mt-1' : ''}`}>{rec.tgl_absensi}</p>
                  </div>
                  <span className={`shrink-0 inline-block text-[11px] px-2.5 py-1 rounded-full font-medium ${
                    rec.keterangan === 'Datang Tepat Waktu' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : rec.keterangan === 'Terlambat'
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}>
                    {rec.keterangan}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800/60 text-xs">
                  <div>
                    <span className="text-slate-500 block">Jam Masuk</span>
                    <span className="text-slate-200 font-mono">{rec.jam_masuk || '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Jam Keluar</span>
                    <span className="text-slate-200 font-mono">{rec.jam_keluar || '-'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>

    </div>
  );
}
