'use client';

import React, { useEffect, useState } from 'react';
import { usePegawai } from '../layout';
import { 
  UserCheck, 
  Plus, 
  Check, 
  X, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  AlertCircle 
} from 'lucide-react';

interface IzinRecord {
  id: string;
  tgl_dibuat: string;
  tgl_izin: string;
  jenis_izin: string;
  keterangan: string;
  status: 'PROCESS' | 'APPROVE' | 'REJECT';
  pegawai?: {
    nama_lengkap: string;
    nip: string;
  };
}

export default function IzinPage() {
  const { pegawai } = usePegawai();
  const [records, setRecords] = useState<IzinRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [tglIzin, setTglIzin] = useState('');
  const [jenisIzin, setJenisIzin] = useState('Sakit');
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchIzinRecords = async () => {
    if (!pegawai) return;
    setLoading(true);
    try {
      const res = await fetch('/api/izin');
      if (res.ok) {
        const data = await res.json();
        setRecords(data);

        if (pegawai.role !== 'HR') {
          const pending = data.some((r: any) => r.status === 'PROCESS');
          setHasPendingRequest(pending);
        }
      }
    } catch (err) {
      console.error('Error fetching izin:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIzinRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pegawai]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setSubmitting(true);

    if (!pegawai) return;

    if (hasPendingRequest) {
      setFormError('Pengajuan tidak dapat diproses karena ada pengajuan sebelumnya yang masih berjalan (status PROCESS).');
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/izin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tgl_izin: tglIzin,
          jenis_izin: jenisIzin,
          keterangan: keterangan
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.message || 'Gagal mengirim pengajuan izin.');
      } else {
        setFormSuccess('Pengajuan izin berhasil diajukan! Mohon tunggu persetujuan HRD.');
        setTglIzin('');
        setJenisIzin('Sakit');
        setKeterangan('');
        setIsFormOpen(false);
        fetchIzinRecords();
      }

    } catch (err: any) {
      setFormError('Terjadi kesalahan koneksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'APPROVE' | 'REJECT') => {
    try {
      const res = await fetch('/api/izin', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });

      if (res.ok) {
        fetchIzinRecords();
      }
    } catch (err) {
      console.error('Error updating status izin:', err);
    }
  };

  if (!pegawai) return null;

  return (
    <div className="space-y-6">
      
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100">Pengajuan Izin Kerja</h1>
          <p className="text-sm text-slate-400 mt-1">
            {pegawai.role === 'HR'
              ? 'Kelola permintaan izin kerja karyawan (sakit, keperluan mendesak, dsb).'
              : 'Daftar catatan izin dan dispensasi kerja Anda.'}
          </p>
        </div>

        {/* Tombol Ajukan Izin (Khusus Karyawan) */}
        {pegawai.role !== 'HR' && (
          <button
            onClick={() => {
              setFormError('');
              setFormSuccess('');
              setIsFormOpen(!isFormOpen);
            }}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg px-4 py-2.5 text-sm transition-all active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Ajukan Izin Baru</span>
          </button>
        )}
      </div>

      {/* Tampilan Notifikasi Pengajuan */}
      {formSuccess && (
        <div className="p-4 rounded-xl border bg-emerald-500/10 border-emerald-500/20 text-emerald-400 text-sm flex items-start gap-2 animate-slide-down">
          <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{formSuccess}</span>
        </div>
      )}

      {/* Panel Form Pengajuan Izin */}
      {isFormOpen && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl max-w-xl animate-slide-down">
          <h3 className="text-lg font-bold text-slate-100 mb-4">Form Pengajuan Izin Baru</h3>
          {formError && (
            <div className="mb-4 flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-lg p-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block">Tanggal Izin</label>
                <input
                  type="date"
                  required
                  value={tglIzin}
                  onChange={(e) => setTglIzin(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block">Jenis Izin</label>
                <select
                  value={jenisIzin}
                  onChange={(e) => setJenisIzin(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
                >
                  <option value="Sakit">Sakit (Dengan Surat Dokter)</option>
                  <option value="Izin Penting">Keperluan Keluarga / Penting</option>
                  <option value="Dispensasi">Tugas Luar / Kegiatan Instansi</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Keterangan / Alasan</label>
              <textarea
                required
                rows={3}
                placeholder="Tulis rincian atau keterangan keperluan izin Anda..."
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg px-4 py-2 text-sm transition-all"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg px-4 py-2 text-sm flex items-center gap-1 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Ajukan Izin</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabel Data Izin */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg animate-fade-up">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
            <span className="text-sm">Memuat data izin...</span>
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <UserCheck className="w-12 h-12 mx-auto text-slate-700" />
            <p className="text-sm font-semibold">Tidak Ada Data Pengajuan Izin</p>
            <p className="text-xs">Data riwayat pengajuan izin akan ditampilkan di sini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                  {pegawai.role === 'HR' && <th className="p-4">Pegawai</th>}
                  <th className="p-4">Tanggal Dibuat</th>
                  <th className="p-4">Tanggal Izin</th>
                  <th className="p-4">Jenis Izin</th>
                  <th className="p-4">Keterangan</th>
                  <th className="p-4">Status</th>
                  {pegawai.role === 'HR' && <th className="p-4 text-center">Tindakan</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-800/30 transition-colors text-slate-200">
                    {pegawai.role === 'HR' && (
                      <td className="p-4">
                        <div className="font-semibold">{rec.pegawai?.nama_lengkap}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{rec.pegawai?.nip}</div>
                      </td>
                    )}
                    <td className="p-4">{rec.tgl_dibuat}</td>
                    <td className="p-4 font-medium">{rec.tgl_izin}</td>
                    <td className="p-4">
                      <span className="font-semibold text-indigo-300">{rec.jenis_izin}</span>
                    </td>
                    <td className="p-4 max-w-xs truncate text-slate-400" title={rec.keterangan}>
                      {rec.keterangan}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${
                        rec.status === 'APPROVE' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : rec.status === 'REJECT'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {rec.status === 'APPROVE' && <CheckCircle className="w-3.5 h-3.5" />}
                        {rec.status === 'REJECT' && <XCircle className="w-3.5 h-3.5" />}
                        {rec.status === 'PROCESS' && <Clock className="w-3.5 h-3.5" />}
                        {rec.status}
                      </span>
                    </td>
                    {pegawai.role === 'HR' && (
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          {rec.status === 'PROCESS' ? (
                            <>
                              <button
                                onClick={() => handleUpdateStatus(rec.id, 'APPROVE')}
                                className="p-1.5 bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-600/30 text-emerald-400 hover:text-white rounded-md transition-all"
                                title="Setujui"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(rec.id, 'REJECT')}
                                className="p-1.5 bg-rose-600/20 hover:bg-rose-600 border border-rose-600/30 text-rose-400 hover:text-white rounded-md transition-all"
                                title="Tolak"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-slate-500 italic">Selesai dikelola</span>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
