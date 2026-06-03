'use client';

import React, { useState } from 'react';
import { usePegawai } from '../layout';
import { 
  FileText, 
  Printer, 
  Search, 
  Loader2, 
  AlertCircle 
} from 'lucide-react';

interface ReportData {
  id: string;
  tgl_dibuat: string;
  nama_lengkap: string;
  nip: string;
  detail_1: string;
  detail_2: string;
  keterangan: string;
  status: string;
}

export default function LaporanPage() {
  const { pegawai } = usePegawai();
  const [reportType, setReportType] = useState<'Cuti' | 'Izin' | 'Reimbursement'>('Cuti');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dataList, setDataList] = useState<ReportData[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  if (pegawai?.role !== 'HR') {
    return (
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl text-center space-y-3">
        <AlertCircle className="w-12 h-12 mx-auto text-rose-500" />
        <h3 className="text-lg font-bold text-slate-200">Akses Ditolak</h3>
        <p className="text-sm text-slate-400">Halaman ini hanya dapat diakses oleh Admin HRD.</p>
      </div>
    );
  }

  const handleFetchReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSearched(true);
    setDataList([]);

    try {
      const queryParams = new URLSearchParams({
        type: reportType,
        startDate: startDate,
        endDate: endDate
      });

      const res = await fetch(`/api/laporan?${queryParams.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setDataList(data);
      }
    } catch (err) {
      console.error('Error fetching report:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Kontrol Filter (Sembunyi saat cetak) */}
      <div className="print:hidden space-y-6">
        <div className="animate-fade-up">
          <h1 className="text-3xl font-extrabold text-slate-100">Cetak Laporan Kepegawaian</h1>
          <p className="text-sm text-slate-400 mt-1">
            Gunakan filter di bawah untuk memilah dan mencetak dokumen laporan resmi.
          </p>
        </div>

        <form onSubmit={handleFetchReport} className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md space-y-4 animate-fade-up">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Jenis Laporan</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as 'Cuti' | 'Izin' | 'Reimbursement')}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
              >
                <option value="Cuti">Laporan Pengajuan Cuti Karyawan</option>
                <option value="Izin">Laporan Izin Tidak Masuk</option>
                <option value="Reimbursement">Laporan Reimbursement Medis</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Dari Tanggal</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Sampai Tanggal</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
              />
            </div>

          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg px-4 py-2.5 text-sm transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memuat Data...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Cari Data Laporan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Tombol Cetak PDF Preview (Sembunyi saat cetak) */}
      {dataList.length > 0 && (
        <div className="print:hidden flex justify-end animate-fade-up">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium rounded-lg px-5 py-2.5 text-sm shadow-md transition-all active:scale-[0.98]"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan (PDF)</span>
          </button>
        </div>
      )}

      {/* 3. Dokumen Format Cetak (Hanya muncul saat dicetak/print) */}
      <div className="hidden print:block text-black bg-white p-8 font-serif leading-relaxed text-sm">
        {/* Kop Surat Formal */}
        <div className="text-center border-b-2 border-black pb-4 mb-6">
          <h2 className="text-2xl font-bold uppercase tracking-wide">PT HARA SUKSES BERSAMA</h2>
          <p className="text-xs italic mt-1">
            Jl. Raya Vila Mutiara Cikarang 2 Blok D3 No. 25, Cikarang Selatan, Bekasi, Jawa Barat
          </p>
          <p className="text-[10px] text-slate-600">Email: info@harasukses.com | Telp: (021) 8900-xxxx</p>
        </div>

        {/* Judul Laporan */}
        <div className="text-center mb-6">
          <h3 className="text-lg font-bold uppercase tracking-wider underline">
            LAPORAN REKAPITULASI {reportType.toUpperCase()} PEGAWAI
          </h3>
          <p className="text-xs mt-1">Periode: {startDate} s.d {endDate}</p>
        </div>

        {/* Tabel Data Laporan Print */}
        <table className="w-full border-collapse border border-black text-xs text-left mb-12">
          <thead>
            <tr className="bg-slate-100 border-b border-black">
              <th className="border border-black p-2 font-bold">No</th>
              <th className="border border-black p-2 font-bold">NIP</th>
              <th className="border border-black p-2 font-bold">Nama Pegawai</th>
              <th className="border border-black p-2 font-bold">Tanggal/Periode</th>
              <th className="border border-black p-2 font-bold">
                {reportType === 'Cuti' ? 'Durasi' : reportType === 'Izin' ? 'Jenis Izin' : 'Total Biaya'}
              </th>
              <th className="border border-black p-2 font-bold">Keterangan</th>
              <th className="border border-black p-2 font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {dataList.map((rec, index) => (
              <tr key={rec.id} className="border-b border-black">
                <td className="border border-black p-2">{index + 1}</td>
                <td className="border border-black p-2 font-mono">{rec.nip}</td>
                <td className="border border-black p-2 font-bold">{rec.nama_lengkap}</td>
                <td className="border border-black p-2">{rec.detail_1}</td>
                <td className="border border-black p-2">{rec.detail_2}</td>
                <td className="border border-black p-2">{rec.keterangan}</td>
                <td className="border border-black p-2 font-bold uppercase text-[10px]">{rec.status}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Tanda Tangan HRD */}
        <div className="flex justify-end">
          <div className="text-center w-64 space-y-16">
            <div>
              <p>Bekasi, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="font-semibold mt-1">Mengetahui, HRD PT HSB</p>
            </div>
            <div>
              <p className="font-bold underline">({pegawai.nama_lengkap})</p>
              <p className="text-xs text-slate-600">NIP. {pegawai.nip}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Tampilan Web Preview (Sembunyi saat cetak) */}
      <div className="print:hidden space-y-4">
        {searched && dataList.length === 0 && !loading && (
          <div className="p-12 text-center text-slate-500 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
            <FileText className="w-12 h-12 mx-auto text-slate-700" />
            <p className="text-sm font-semibold">Data Tidak Ditemukan</p>
            <p className="text-xs">Tidak ada riwayat {reportType} pada rentang tanggal yang dipilih.</p>
          </div>
        )}

        {dataList.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg animate-fade-up">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/20">
              <h3 className="text-base font-bold text-slate-200">Pratinjau Data Laporan</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                    <th className="p-4">NIP</th>
                    <th className="p-4">Nama Pegawai</th>
                    <th className="p-4">Tanggal/Periode</th>
                    <th className="p-4">
                      {reportType === 'Cuti' ? 'Durasi' : reportType === 'Izin' ? 'Jenis Izin' : 'Total Biaya'}
                    </th>
                    <th className="p-4">Keterangan</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {dataList.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-800/30 transition-colors text-slate-200">
                      <td className="p-4 font-mono text-xs">{rec.nip}</td>
                      <td className="p-4 font-semibold">{rec.nama_lengkap}</td>
                      <td className="p-4">{rec.detail_1}</td>
                      <td className="p-4 text-slate-300 font-medium">{rec.detail_2}</td>
                      <td className="p-4 max-w-xs truncate text-slate-400">{rec.keterangan}</td>
                      <td className="p-4">
                        <span className={`inline-block text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          rec.status === 'APPROVE' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : rec.status === 'REJECT'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
