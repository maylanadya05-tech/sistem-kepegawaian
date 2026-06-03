'use client';

import React, { useEffect, useState } from 'react';
import { usePegawai } from '../layout';
import { 
  Receipt, 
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

interface ReimbursementRecord {
  id: string;
  tgl_dibuat: string;
  tgl_kwitansi: string;
  tipe_klaim: 'Obat' | 'Rawat Inap/Jalan';
  total_biaya: number;
  file_attachment?: string;
  status: 'PROCESS' | 'APPROVE' | 'REJECT';
  pegawai?: {
    nama_lengkap: string;
    nip: string;
  };
}

export default function ReimbursementPage() {
  const { pegawai } = usePegawai();
  const [records, setRecords] = useState<ReimbursementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sisaSaldo, setSisaSaldo] = useState(4000000);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [tglKwitansi, setTglKwitansi] = useState('');
  const [tipeKlaim, setTipeKlaim] = useState<'Obat' | 'Rawat Inap/Jalan'>('Obat');
  const [totalBiaya, setTotalBiaya] = useState('');
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchReimbursementRecords = async () => {
    if (!pegawai) return;
    setLoading(true);
    try {
      const res = await fetch('/api/reimbursement');
      if (res.ok) {
        const data = await res.json();
        setRecords(data);

        // Jika pegawai biasa, hitung sisa saldo (khusus tipe 'Obat') & cek pending
        if (pegawai.role !== 'HR') {
          const pending = data.some((r: any) => r.status === 'PROCESS');
          setHasPendingRequest(pending);

          const currentYear = new Date().getFullYear();
          const totalUsed = data
            .filter((r: any) => r.status === 'APPROVE' && r.tipe_klaim === 'Obat' && r.tgl_kwitansi.startsWith(currentYear.toString()))
            .reduce((sum: number, r: any) => sum + Number(r.total_biaya), 0);

          setSisaSaldo(Math.max(0, 4000000 - totalUsed));
        }
      }
    } catch (err) {
      console.error('Error fetching reimbursement:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReimbursementRecords();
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
      setFormError('Pengajuan tidak dapat diproses karena ada klaim reimbursement sebelumnya yang masih diproses.');
      setSubmitting(false);
      return;
    }

    const biaya = Number(totalBiaya);
    if (isNaN(biaya) || biaya <= 0) {
      setFormError('Total biaya kwitansi harus berupa angka positif.');
      setSubmitting(false);
      return;
    }

    if (tipeKlaim === 'Obat' && biaya > sisaSaldo) {
      setFormError(`Biaya klaim (Rp ${biaya.toLocaleString('id-ID')}) melebihi sisa saldo medis tahunan Anda (Rp ${sisaSaldo.toLocaleString('id-ID')}).`);
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/reimbursement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tgl_kwitansi: tglKwitansi,
          tipe_klaim: tipeKlaim,
          total_biaya: biaya,
          file_attachment: fileBase64 // Kirim data string base64 ke MySQL
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.message || 'Gagal mengajukan reimbursement.');
      } else {
        setFormSuccess('Reimbursement medis berhasil diajukan! Menunggu verifikasi berkas oleh HRD.');
        setTglKwitansi('');
        setTotalBiaya('');
        setFileBase64(null);
        setIsFormOpen(false);
        fetchReimbursementRecords();
      }

    } catch (err: any) {
      setFormError('Terjadi kesalahan koneksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'APPROVE' | 'REJECT') => {
    try {
      const res = await fetch('/api/reimbursement', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });

      if (res.ok) {
        fetchReimbursementRecords();
      }
    } catch (err) {
      console.error('Error updating status reimbursement:', err);
    }
  };

  const openAttachment = (base64Data: string) => {
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(`<img src="${base64Data}" style="max-width:100%; height:auto;" alt="Lampiran Kwitansi" />`);
      newWindow.document.title = 'Lampiran Kwitansi';
    }
  };

  if (!pegawai) return null;

  return (
    <div className="space-y-6">
      
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100">Klaim & Reimbursement Medis</h1>
          <p className="text-sm text-slate-400 mt-1">
            {pegawai.role === 'HR'
              ? 'Kelola pengajuan reimbursement biaya obat (rawat jalan) dan subsidi rumah sakit karyawan.'
              : `Catatan sisa saldo medis rawat jalan Anda tahun ini adalah Rp ${sisaSaldo.toLocaleString('id-ID')}.`}
          </p>
        </div>

        {/* Tombol Ajukan Klaim (Khusus Karyawan) */}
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
            <span>Ajukan Klaim Baru</span>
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

      {/* Panel Form Pengajuan Reimbursement */}
      {isFormOpen && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl max-w-xl animate-slide-down">
          <h3 className="text-lg font-bold text-slate-100 mb-4">Form Pengajuan Reimbursement Baru</h3>
          {formError && (
            <div className="mb-4 flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-lg p-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block">Tanggal Kwitansi</label>
                <input
                  type="date"
                  required
                  value={tglKwitansi}
                  onChange={(e) => setTglKwitansi(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 block">Jenis Klaim</label>
                <select
                  value={tipeKlaim}
                  onChange={(e) => setTipeKlaim(e.target.value as 'Obat' | 'Rawat Inap/Jalan')}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
                >
                  <option value="Obat">Pembelian Obat / Rawat Jalan (Limit Rp 4Jt)</option>
                  <option value="Rawat Inap/Jalan">Subsidi Rawat Inap / Rumah Sakit</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Total Biaya (Rp)</label>
              <input
                type="number"
                required
                placeholder="Contoh: 150000"
                value={totalBiaya}
                onChange={(e) => setTotalBiaya(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 block">Unggah Lampiran Kwitansi (Foto/Gambar)</label>
              <input
                type="file"
                required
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
                <span>Ajukan Klaim</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabel Data Reimbursement */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg animate-fade-up">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
            <span className="text-sm">Memuat data klaim...</span>
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <Receipt className="w-12 h-12 mx-auto text-slate-700" />
            <p className="text-sm font-semibold">Tidak Ada Riwayat Klaim Medis</p>
            <p className="text-xs">Data riwayat pengajuan reimbursement akan ditampilkan di sini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 border-b border-slate-800 font-semibold">
                  {pegawai.role === 'HR' && <th className="p-4">Pegawai</th>}
                  <th className="p-4">Tanggal Diajukan</th>
                  <th className="p-4">Tanggal Kwitansi</th>
                  <th className="p-4">Tipe Klaim</th>
                  <th className="p-4">Total Biaya</th>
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
                    <td className="p-4">{rec.tgl_kwitansi}</td>
                    <td className="p-4">
                      <span className="font-semibold text-indigo-300">{rec.tipe_klaim}</span>
                    </td>
                    <td className="p-4 font-mono font-medium text-slate-200">
                      Rp {Number(rec.total_biaya).toLocaleString('id-ID')}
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
