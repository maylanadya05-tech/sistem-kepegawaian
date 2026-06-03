'use client';

import React, { useEffect, useState } from 'react';
import { usePegawai } from '../layout';
import { 
  CalendarRange, 
  Plus, 
  Check, 
  X, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  AlertCircle,
  FileImage
} from 'lucide-react';

interface CutiRecord {
  id: string;
  tgl_dibuat: string;
  awal_cuti: string;
  akhir_cuti: string;
  durasi_hari: number;
  alasan: string;
  file_attachment?: string;
  status: 'PROCESS' | 'APPROVE' | 'REJECT';
  pegawai?: {
    nama_lengkap: string;
    nip: string;
  };
}

export default function CutiPage() {
  const { pegawai } = usePegawai();
  const [records, setRecords] = useState<CutiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sisaCuti, setSisaCuti] = useState(12);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [awalCuti, setAwalCuti] = useState('');
  const [akhirCuti, setAkhirCuti] = useState('');
  const [alasan, setAlasan] = useState('');
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchCutiRecords = async () => {
    if (!pegawai) return;
    setLoading(true);
    try {
      const res = await fetch('/api/cuti');
      if (res.ok) {
        const data = await res.json();
        setRecords(data);

        // Jika pegawai biasa, hitung sisa cuti & cek status pending
        if (pegawai.role !== 'HR') {
          const pending = data.some((r: any) => r.status === 'PROCESS');
          setHasPendingRequest(pending);

          const currentYear = new Date().getFullYear();
          const approvedDays = data
            .filter((r: any) => r.status === 'APPROVE' && r.awal_cuti.startsWith(currentYear.toString()))
            .reduce((sum: number, r: any) => sum + r.durasi_hari, 0);

          setSisaCuti(Math.max(0, 12 - approvedDays));
        }
      }
    } catch (err) {
      console.error('Error fetching cuti:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCutiRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pegawai]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setSubmitting(true);

    if (!pegawai) return;

    if (hasPendingRequest) {
      setFormError('Pengajuan tidak dapat diproses karena ada cuti sebelumnya yang sedang diajukan (status PROCESS).');
      setSubmitting(false);
      return;
    }

    const tglAwal = new Date(awalCuti);
    const tglAkhir = new Date(akhirCuti);

    if (tglAkhir < tglAwal) {
      setFormError('Tanggal akhir cuti tidak boleh mendahului tanggal awal cuti.');
      setSubmitting(false);
      return;
    }

    const diffTime = Math.abs(tglAkhir.getTime() - tglAwal.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (diffDays > sisaCuti) {
      setFormError(`Jumlah hari cuti yang diajukan (${diffDays} hari) melebihi sisa saldo cuti Anda (${sisaCuti} hari).`);
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/cuti', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          awal_cuti: awalCuti,
          akhir_cuti: akhirCuti,
          durasi_hari: diffDays,
          alasan: alasan,
          file_attachment: fileBase64 // Unggah lampiran opsional
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.message || 'Gagal mengirim pengajuan cuti.');
      } else {
        setFormSuccess('Pengajuan cuti berhasil diajukan! Mohon tunggu persetujuan HRD.');
        setAwalCuti('');
        setAkhirCuti('');
        setAlasan('');
        setFileBase64(null);
        setIsFormOpen(false);
        fetchCutiRecords();
      }

    } catch (err: any) {
      setFormError('Terjadi kesalahan koneksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'APPROVE' | 'REJECT') => {
    try {
      const res = await fetch('/api/cuti', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });

      if (res.ok) {
        fetchCutiRecords();
      }
    } catch (err) {
      console.error('Error updating status cuti:', err);
    }
  };

  const openAttachment = (base64Data: string) => {
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(`<img src="${base64Data}" style="max-width:100%; height:auto;" alt="Dokumen Pendukung Cuti" />`);
      newWindow.document.title = 'Dokumen Pendukung Cuti';
    }
  };

  if (!pegawai) return null;

  return (
    <div className="space-y-6">
      
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 font-sans">Pengajuan Cuti Tahunan</h1>
          <p className="text-sm text-slate-400 mt-1">
            {pegawai.role === 'HR'
              ? 'Kelola permintaan cuti tahunan karyawan.'
              : `Catatan sisa saldo cuti Anda semester ini adalah ${sisaCuti} hari.`}
          </p>
        </div>

        {/* Tombol Ajukan Cuti (Khusus Pegawai) */}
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
            <span>Ajukan Cuti Baru</span>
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

      {/* Panel Form Pengajuan Cuti */}
      {isFormOpen && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl max-w-xl animate-slide-down">
          <h3 className="text-lg font-bold text-slate-100 mb-4">Form Pengajuan Cuti Baru</h3>
          {formError && (
            <div className="mb-4 flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-lg p-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block">Tanggal Awal</label>
                <input
                  type="date"
                  required
                  value={awalCuti}
                  onChange={(e) => setAwalCuti(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block">Tanggal Akhir</label>
                <input
                  type="date"
                  required
                  value={akhirCuti}
                  onChange={(e) => setAkhirCuti(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Alasan Cuti</label>
              <textarea
                required
                rows={3}
                placeholder="Alasan mengajukan cuti tahunan..."
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Unggah Surat Keterangan / Dokumen Pendukung (Opsional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-slate-400 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-slate-850 file:text-slate-200 hover:file:bg-slate-800 file:cursor-pointer"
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
                <span>Ajukan Sekarang</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabel Pengajuan Cuti */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg animate-fade-up">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
            <span className="text-sm">Memuat data cuti...</span>
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <CalendarRange className="w-12 h-12 mx-auto text-slate-700" />
            <p className="text-sm font-semibold">Tidak Ada Data Pengajuan Cuti</p>
            <p className="text-xs">Pengajuan cuti Anda akan ditampilkan di sini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                  {pegawai.role === 'HR' && <th className="p-4">Pegawai</th>}
                  <th className="p-4">Tanggal Dibuat</th>
                  <th className="p-4">Periode Cuti</th>
                  <th className="p-4">Durasi</th>
                  <th className="p-4">Alasan</th>
                  <th className="p-4 text-center">Lampiran</th>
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
                    <td className="p-4">
                      <div className="font-medium">{rec.awal_cuti} s.d {rec.akhir_cuti}</div>
                    </td>
                    <td className="p-4 font-mono text-slate-300">{rec.durasi_hari} Hari</td>
                    <td className="p-4 max-w-xs truncate text-slate-400" title={rec.alasan}>
                      {rec.alasan}
                    </td>
                    <td className="p-4 text-center">
                      {rec.file_attachment ? (
                        <button
                          onClick={() => openAttachment(rec.file_attachment!)}
                          className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 hover:underline"
                        >
                          <FileImage className="w-4 h-4" />
                          <span>Lihat</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500 italic">Tidak ada</span>
                      )}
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
