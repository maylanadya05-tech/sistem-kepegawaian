'use client';

import React, { useEffect, useState } from 'react';
import { usePegawai } from '../layout';
import {
  IdCard,
  UserPen,
  Save,
  Check,
  X,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
  History,
  ArrowRight,
} from 'lucide-react';

interface Profil {
  id: string;
  nip: string;
  nama_lengkap: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jabatan: string;
  divisi: string;
  atasan: string;
  role: 'Pegawai' | 'HR';
}

interface PerubahanItem {
  field: string;
  label: string;
  old: string;
  new: string;
}

interface RequestRecord {
  id: string;
  tgl_dibuat: string;
  perubahan: PerubahanItem[];
  catatan: string;
  status: 'PROCESS' | 'APPROVE' | 'REJECT';
  reviewed_at: string | null;
  reviewer_nama: string | null;
  pegawai: { nama_lengkap: string; nip: string };
}

const FIELDS: { key: keyof Profil; label: string; type?: string }[] = [
  { key: 'nama_lengkap', label: 'Nama Lengkap' },
  { key: 'tempat_lahir', label: 'Tempat Lahir' },
  { key: 'tanggal_lahir', label: 'Tanggal Lahir', type: 'date' },
  { key: 'jabatan', label: 'Jabatan' },
  { key: 'divisi', label: 'Divisi' },
  { key: 'atasan', label: 'Atasan Langsung' },
];

const emptyForm = {
  nama_lengkap: '',
  tempat_lahir: '',
  tanggal_lahir: '',
  jabatan: '',
  divisi: '',
  atasan: '',
};

export default function ProfilPage() {
  const { pegawai } = usePegawai();
  const [profil, setProfil] = useState<Profil | null>(null);
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState<Record<string, string>>(emptyForm);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/profil');
      if (res.ok) {
        const data = await res.json();
        setProfil(data.profil);
        setRequests(data.requests || []);
        if (data.profil) {
          setForm({
            nama_lengkap: data.profil.nama_lengkap || '',
            tempat_lahir: data.profil.tempat_lahir || '',
            tanggal_lahir: data.profil.tanggal_lahir || '',
            jabatan: data.profil.jabatan || '',
            divisi: data.profil.divisi || '',
            atasan: data.profil.atasan || '',
          });
        }
      }
    } catch (err) {
      console.error('Error fetching profil:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pegawai) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pegawai]);

  const hasPending = requests.some((r) => r.status === 'PROCESS');

  // Hitung field yang berubah dibanding profil saat ini
  const changedFields = profil
    ? FIELDS.filter((f) => (form[f.key] ?? '').trim() !== (profil[f.key] ?? '').trim())
    : [];

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (hasPending) {
      setFormError('Anda masih memiliki pengajuan perubahan identitas yang sedang diproses.');
      return;
    }
    if (changedFields.length === 0) {
      setFormError('Belum ada data identitas yang Anda ubah.');
      return;
    }

    setSubmitting(true);
    try {
      const changes: Record<string, string> = {};
      changedFields.forEach((f) => {
        changes[f.key] = (form[f.key] ?? '').trim();
      });

      const res = await fetch('/api/profil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changes, catatan }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFormError(data.message || 'Gagal mengajukan perubahan.');
      } else {
        setFormSuccess(data.message);
        setCatatan('');
        fetchData();
      }
    } catch (err) {
      setFormError('Terjadi kesalahan koneksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (id: string, status: 'APPROVE' | 'REJECT') => {
    try {
      const res = await fetch('/api/profil', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Error reviewing request:', err);
    }
  };

  const statusBadge = (status: string) => {
    const base = 'inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ';
    if (status === 'APPROVE') return base + 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
    if (status === 'REJECT') return base + 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
    return base + 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
  };

  if (!pegawai) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-fade-up">
        <h1 className="text-3xl font-extrabold text-slate-100">Identitas & Data Diri</h1>
        <p className="text-sm text-slate-400 mt-1">
          Perbarui data identitas Anda. Setiap perubahan wajib mendapat persetujuan HRD sebelum diterapkan.
        </p>
      </div>

      {loading ? (
        <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          <span className="text-sm">Memuat data identitas...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Form Edit Identitas */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-lg animate-fade-up">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-300">
                  <UserPen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">Formulir Perubahan Identitas</h3>
                  <p className="text-xs text-slate-500">NIP {profil?.nip} tidak dapat diubah.</p>
                </div>
              </div>

              {hasPending && (
                <div className="mb-4 flex items-start gap-2 bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs rounded-lg p-3">
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Anda memiliki pengajuan yang masih diproses. Tunggu hingga selesai sebelum mengajukan perubahan baru.</span>
                </div>
              )}

              {formError && (
                <div className="mb-4 flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-lg p-3 animate-slide-down">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="mb-4 flex items-start gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs rounded-lg p-3 animate-slide-down">
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {FIELDS.map((f) => {
                    const isChanged = profil && (form[f.key] ?? '').trim() !== (profil[f.key] ?? '').trim();
                    return (
                      <div key={f.key} className={f.key === 'nama_lengkap' ? 'sm:col-span-2 space-y-1.5' : 'space-y-1.5'}>
                        <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                          {f.label}
                          {isChanged && (
                            <span className="text-[9px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-1.5 py-0.5 rounded-full uppercase">
                              Diubah
                            </span>
                          )}
                        </label>
                        <input
                          type={f.type || 'text'}
                          value={form[f.key] ?? ''}
                          onChange={(e) => handleChange(f.key, e.target.value)}
                          disabled={hasPending}
                          className={`w-full bg-slate-950 border rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none transition-all focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed ${
                            isChanged ? 'border-indigo-500/50' : 'border-slate-800 focus:border-indigo-500'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 block">Catatan / Alasan Perubahan (Opsional)</label>
                  <textarea
                    rows={2}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    disabled={hasPending}
                    placeholder="Contoh: Perbaikan ejaan nama sesuai KTP terbaru."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-slate-200 rounded-lg p-2.5 text-sm focus:outline-none transition-all disabled:opacity-50"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-500">
                    {changedFields.length > 0
                      ? `${changedFields.length} field akan diajukan`
                      : 'Belum ada perubahan'}
                  </span>
                  <button
                    type="submit"
                    disabled={submitting || hasPending || changedFields.length === 0}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg px-4 py-2.5 text-sm flex items-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Ajukan Perubahan</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Kartu Identitas Saat Ini */}
          <div className="lg:col-span-2">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-lg animate-fade-up">
              <div className="flex items-center gap-2 mb-5">
                <IdCard className="w-5 h-5 text-indigo-300" />
                <h3 className="text-base font-bold text-slate-100">Data Tercatat Saat Ini</h3>
              </div>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">NIP</dt>
                  <dd className="text-slate-200 font-mono text-right">{profil?.nip}</dd>
                </div>
                {FIELDS.map((f) => (
                  <div key={f.key} className="flex justify-between gap-4">
                    <dt className="text-slate-500">{f.label}</dt>
                    <dd className="text-slate-200 text-right">{profil?.[f.key] || '-'}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 pt-3 border-t border-slate-800">
                  <dt className="text-slate-500">Role</dt>
                  <dd>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/25">
                      {profil?.role}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* Riwayat & Persetujuan */}
      {!loading && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg animate-fade-up">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2">
            <History className="w-4 h-4 text-slate-400" />
            <h3 className="text-base font-bold text-slate-200">
              {pegawai.role === 'HR' ? 'Permintaan Perubahan Identitas (Seluruh Pegawai)' : 'Riwayat Pengajuan Anda'}
            </h3>
          </div>

          {requests.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-2">
              <UserPen className="w-12 h-12 mx-auto text-slate-700" />
              <p className="text-sm font-semibold">Belum Ada Permintaan Perubahan</p>
              <p className="text-xs">Pengajuan perubahan identitas akan muncul di sini.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {requests.map((req) => (
                <div key={req.id} className="p-5 hover:bg-slate-800/20 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="space-y-1">
                      {pegawai.role === 'HR' && (
                        <div className="text-sm font-semibold text-slate-100">
                          {req.pegawai.nama_lengkap}
                          <span className="text-[10px] text-slate-500 font-mono ml-2">{req.pegawai.nip}</span>
                        </div>
                      )}
                      <div className="text-xs text-slate-500">Diajukan: {req.tgl_dibuat}</div>
                    </div>
                    <span className={statusBadge(req.status)}>
                      {req.status === 'APPROVE' && <CheckCircle className="w-3.5 h-3.5" />}
                      {req.status === 'REJECT' && <XCircle className="w-3.5 h-3.5" />}
                      {req.status === 'PROCESS' && <Clock className="w-3.5 h-3.5" />}
                      {req.status}
                    </span>
                  </div>

                  {/* Daftar perubahan field */}
                  <div className="mt-3 space-y-1.5">
                    {req.perubahan.map((c, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-2 text-xs bg-slate-950/50 border border-slate-800 rounded-lg px-3 py-2">
                        <span className="font-semibold text-slate-300 min-w-[110px]">{c.label}</span>
                        <span className="text-slate-500 line-through">{c.old || '(kosong)'}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span className="text-indigo-300 font-medium">{c.new || '(kosong)'}</span>
                      </div>
                    ))}
                  </div>

                  {req.catatan && (
                    <p className="mt-2 text-xs text-slate-400 italic">Catatan: {req.catatan}</p>
                  )}

                  {/* Aksi HR untuk permintaan PROCESS */}
                  {pegawai.role === 'HR' && req.status === 'PROCESS' && (
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => handleReview(req.id, 'APPROVE')}
                        className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-600/30 text-emerald-400 hover:text-white rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Setujui & Terapkan
                      </button>
                      <button
                        onClick={() => handleReview(req.id, 'REJECT')}
                        className="flex items-center gap-1.5 bg-rose-600/20 hover:bg-rose-600 border border-rose-600/30 text-rose-400 hover:text-white rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
                      >
                        <X className="w-3.5 h-3.5" />
                        Tolak
                      </button>
                    </div>
                  )}

                  {req.status !== 'PROCESS' && req.reviewer_nama && (
                    <p className="mt-2 text-[11px] text-slate-500">
                      Diproses oleh {req.reviewer_nama}
                      {req.reviewed_at ? ` pada ${new Date(req.reviewed_at).toLocaleDateString('id-ID')}` : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
