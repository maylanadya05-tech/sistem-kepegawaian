'use client';

import React, { useEffect, useState } from 'react';
import { usePegawai } from '../layout';
import { 
  Calendar, 
  Clock, 
  FileCheck, 
  HelpCircle, 
  HeartPulse, 
  TrendingUp, 
  Users, 
  FileText,
  Loader2,
  ChevronRight,
  X,
  Inbox
} from 'lucide-react';

interface Stats {
  hadir: number;
  cutiPending: number;
  sisaCuti: number;
  reimburseMedisUsed: number;
  reimburseMedisSisa: number;
  totalPegawai?: number;
  cutiProcessCount?: number;
  reimburseProcessCount?: number;
}

type DetailType = 'pegawai' | 'antrean' | 'reimbursement';

interface DetailItem {
  id: string;
  nip: string;
  nama_lengkap: string;
  kolom_1: string;
  kolom_2: string;
  badge: string;
}

interface DetailData {
  title: string;
  columns: string[];
  items: DetailItem[];
}

export default function DashboardPage() {
  const { pegawai } = usePegawai();
  const [stats, setStats] = useState<Stats>({
    hadir: 0,
    cutiPending: 0,
    sisaCuti: 12,
    reimburseMedisUsed: 0,
    reimburseMedisSisa: 4000000,
  });
  const [loading, setLoading] = useState(true);

  // State untuk modal detail Panel Manajemen HRD
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<DetailData | null>(null);

  useEffect(() => {
    if (!pegawai) return;

    const fetchDashboardStats = async () => {
      try {
        const res = await fetch('/api/dashboard');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error('Error fetching dashboard stats via API:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, [pegawai]);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!detailOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [detailOpen]);

  const openDetail = async (type: DetailType) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await fetch(`/api/dashboard/detail?type=${type}`);
      if (res.ok) {
        const data = await res.json();
        setDetailData(data);
      } else {
        setDetailData({ title: 'Gagal Memuat', columns: [], items: [] });
      }
    } catch (err) {
      console.error('Error fetching detail:', err);
      setDetailData({ title: 'Gagal Memuat', columns: [], items: [] });
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setDetailOpen(false);
  };

  const badgeClass = (badge: string) => {
    switch (badge) {
      case 'APPROVE':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'REJECT':
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      case 'PROCESS':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'HR':
        return 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/25';
      default:
        return 'bg-slate-700/40 text-slate-300 border border-slate-600/40';
    }
  };

  if (!pegawai) return null;

  return (
    <div className="space-y-8">
      {/* Header Dashboard */}
      <div className="animate-fade-up">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">
          Selamat Datang, {pegawai.nama_lengkap} 👋
        </h1>
        <p className="text-sm text-slate-400 mt-2">
          Berikut adalah ringkasan data aktivitas kepegawaian Anda hari ini.
        </p>
      </div>

      {loading ? (
        <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          <span className="text-sm">Memuat data statistik...</span>
        </div>
      ) : (
        <>
          {/* Grid Status Karyawan */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 stagger">
            
            {/* Card Kehadiran */}
            <div className="card-interactive bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Kehadiran (Tepat Waktu)</p>
                <h3 className="text-3xl font-bold text-slate-100">{stats.hadir} <span className="text-sm font-normal text-slate-400">Hari</span></h3>
              </div>
              <div className="w-12 h-12 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300">
                <Clock className="w-6 h-6" />
              </div>
            </div>

            {/* Card Saldo Cuti */}
            <div className="card-interactive bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sisa Saldo Cuti</p>
                <h3 className="text-3xl font-bold text-slate-100">{stats.sisaCuti} <span className="text-sm font-normal text-slate-400">Hari</span></h3>
                {stats.cutiPending > 0 && (
                  <p className="text-[10px] text-amber-400 font-medium">({stats.cutiPending} pengajuan sedang diproses)</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-300">
                <Calendar className="w-6 h-6" />
              </div>
            </div>

            {/* Card Reimbursement Digunakan */}
            <div className="card-interactive bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Klaim Medis Terpakai</p>
                <h3 className="text-2xl font-bold text-slate-100">
                  Rp {stats.reimburseMedisUsed.toLocaleString('id-ID')}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300">
                <HeartPulse className="w-6 h-6" />
              </div>
            </div>

            {/* Card Sisa Saldo Medis */}
            <div className="card-interactive bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sisa Saldo Medis</p>
                <h3 className="text-2xl font-bold text-slate-100">
                  Rp {stats.reimburseMedisSisa.toLocaleString('id-ID')}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-300">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>

          </div>

          {/* Tampilan Khusus HRD */}
          {pegawai.role === 'HR' && (
            <div className="space-y-6 pt-6 border-t border-slate-800">
              <div className="animate-fade-up">
                <h2 className="text-2xl font-bold text-slate-200">Panel Manajemen HRD</h2>
                <p className="text-xs text-slate-500 mt-1">Metrik global untuk operasional PT Hara Sukses Bersama.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger">
                
                {/* Total Karyawan Aktif */}
                <button
                  type="button"
                  onClick={() => openDetail('pegawai')}
                  className="card-interactive group bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between text-left w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pegawai Aktif</p>
                    <h3 className="text-3xl font-extrabold text-slate-100">{stats.totalPegawai} Karyawan</h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400">
                      Lihat detail
                      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-300">
                    <Users className="w-6 h-6" />
                  </div>
                </button>

                {/* Antrean Persetujuan Cuti */}
                <button
                  type="button"
                  onClick={() => openDetail('antrean')}
                  className="card-interactive group bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between text-left w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Antrean Cuti & Izin</p>
                    <h3 className="text-3xl font-extrabold text-amber-400">{stats.cutiProcessCount} Pending</h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400">
                      Lihat detail
                      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <FileCheck className="w-6 h-6" />
                  </div>
                </button>

                {/* Antrean Klaim Medis */}
                <button
                  type="button"
                  onClick={() => openDetail('reimbursement')}
                  className="card-interactive group bg-slate-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between text-left w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Antrean Klaim Medis</p>
                    <h3 className="text-3xl font-extrabold text-slate-100">{stats.reimburseProcessCount} Klaim</h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400">
                      Lihat detail
                      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300">
                    <FileText className="w-6 h-6" />
                  </div>
                </button>

              </div>
            </div>
          )}
        </>
      )}

      {/* Informasi Perusahaan */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-6 mt-8 animate-fade-up">
        <h3 className="text-lg font-bold text-slate-200 mb-2 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-indigo-400" />
          Butuh Bantuan?
        </h3>
        <p className="text-sm text-slate-400 leading-relaxed">
          Sistem kepegawaian ini digunakan untuk mempermudah absensi, pengajuan cuti, klaim reimbursement medis secara digital. Untuk melakukan pengajuan, gunakan menu navigasi di sebelah kiri Anda. Data Anda akan langsung terkirim ke HRD untuk ditindaklanjuti secara <i>real-time</i>.
        </p>
      </div>

      {/* Modal Detail Panel Manajemen HRD */}
      {detailOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in"
          onClick={closeDetail}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100">
                {detailData?.title || 'Memuat detail...'}
              </h3>
              <button
                onClick={closeDetail}
                className="text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg p-1.5 transition-colors"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body Modal */}
            <div className="overflow-y-auto">
              {detailLoading ? (
                <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
                  <span className="text-sm">Memuat detail data...</span>
                </div>
              ) : !detailData || detailData.items.length === 0 ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <Inbox className="w-12 h-12 mx-auto text-slate-700" />
                  <p className="text-sm font-semibold">Tidak Ada Data</p>
                  <p className="text-xs">Belum ada catatan yang dapat ditampilkan untuk kategori ini.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold sticky top-0">
                        {detailData.columns.map((col) => (
                          <th key={col} className="p-4 whitespace-nowrap">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {detailData.items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-800/30 transition-colors text-slate-200">
                          <td className="p-4 font-mono text-xs">{item.nip}</td>
                          <td className="p-4 font-semibold">{item.nama_lengkap}</td>
                          <td className="p-4">{item.kolom_1}</td>
                          <td className="p-4 text-slate-300">{item.kolom_2}</td>
                          <td className="p-4">
                            <span className={`inline-block text-[11px] px-2.5 py-1 rounded-full font-medium ${badgeClass(item.badge)}`}>
                              {item.badge}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer Modal */}
            <div className="px-6 py-3 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                {detailData && !detailLoading ? `${detailData.items.length} data ditemukan` : ''}
              </span>
              <button
                onClick={closeDetail}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg px-4 py-2 text-sm transition-all"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
