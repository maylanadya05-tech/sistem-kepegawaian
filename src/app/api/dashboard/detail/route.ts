import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { query } from '@/lib/db';

const fmtDate = (d: any): string => {
  if (!d) return '-';
  if (d instanceof Date) return d.toISOString().split('T')[0];
  return String(d);
};

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();

    // Hanya HR yang boleh melihat detail panel manajemen
    if (!user || user.role !== 'HR') {
      return NextResponse.json({ message: 'Akses ditolak.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'pegawai' | 'antrean' | 'reimbursement'

    if (!type) {
      return NextResponse.json({ message: 'Tipe detail wajib diisi.' }, { status: 400 });
    }

    // 1. Daftar pegawai aktif
    if (type === 'pegawai') {
      const sql = `
        SELECT id, nip, nama_lengkap, jabatan, divisi, role
        FROM pegawai
        WHERE aktif = 1
        ORDER BY nama_lengkap ASC
      `;
      const raw = await query<any[]>(sql);
      const items = raw.map((r) => ({
        id: r.id,
        nip: r.nip,
        nama_lengkap: r.nama_lengkap,
        kolom_1: r.jabatan || '-',
        kolom_2: r.divisi || '-',
        badge: r.role,
      }));
      return NextResponse.json({
        title: 'Daftar Pegawai Aktif',
        columns: ['NIP', 'Nama Pegawai', 'Jabatan', 'Divisi', 'Role'],
        items,
      });
    }

    // 2. Antrean Cuti & Izin yang masih PROCESS
    if (type === 'antrean') {
      const cutiSql = `
        SELECT c.id, c.awal_cuti, c.akhir_cuti, c.durasi_hari, c.alasan, c.status, p.nama_lengkap, p.nip
        FROM cuti c
        JOIN pegawai p ON c.pegawai_id = p.id
        WHERE c.status = 'PROCESS'
        ORDER BY c.tgl_dibuat ASC
      `;
      const izinSql = `
        SELECT i.id, i.tgl_izin, i.jenis_izin, i.keterangan, i.status, p.nama_lengkap, p.nip
        FROM izin i
        JOIN pegawai p ON i.pegawai_id = p.id
        WHERE i.status = 'PROCESS'
        ORDER BY i.tgl_dibuat ASC
      `;

      const [cutiRaw, izinRaw] = await Promise.all([
        query<any[]>(cutiSql),
        query<any[]>(izinSql),
      ]);

      const cutiItems = cutiRaw.map((r) => ({
        id: r.id,
        nip: r.nip,
        nama_lengkap: r.nama_lengkap,
        kolom_1: 'Cuti',
        kolom_2: `${fmtDate(r.awal_cuti)} s.d ${fmtDate(r.akhir_cuti)} (${r.durasi_hari} hari)`,
        badge: r.status,
      }));

      const izinItems = izinRaw.map((r) => ({
        id: r.id,
        nip: r.nip,
        nama_lengkap: r.nama_lengkap,
        kolom_1: `Izin - ${r.jenis_izin}`,
        kolom_2: fmtDate(r.tgl_izin),
        badge: r.status,
      }));

      return NextResponse.json({
        title: 'Antrean Persetujuan Cuti & Izin',
        columns: ['NIP', 'Nama Pegawai', 'Jenis', 'Periode / Tanggal', 'Status'],
        items: [...cutiItems, ...izinItems],
      });
    }

    // 3. Antrean klaim reimbursement medis yang masih PROCESS
    if (type === 'reimbursement') {
      const sql = `
        SELECT r.id, r.tgl_kwitansi, r.tipe_klaim, r.total_biaya, r.status, p.nama_lengkap, p.nip
        FROM reimbursement r
        JOIN pegawai p ON r.pegawai_id = p.id
        WHERE r.status = 'PROCESS'
        ORDER BY r.tgl_dibuat ASC
      `;
      const raw = await query<any[]>(sql);
      const items = raw.map((r) => ({
        id: r.id,
        nip: r.nip,
        nama_lengkap: r.nama_lengkap,
        kolom_1: r.tipe_klaim,
        kolom_2: `Rp ${Number(r.total_biaya).toLocaleString('id-ID')}`,
        badge: r.status,
      }));

      return NextResponse.json({
        title: 'Antrean Klaim Reimbursement Medis',
        columns: ['NIP', 'Nama Pegawai', 'Tipe Klaim', 'Total Biaya', 'Status'],
        items,
      });
    }

    return NextResponse.json({ message: 'Tipe detail tidak dikenali.' }, { status: 400 });
  } catch (err: any) {
    console.error('Dashboard detail API error:', err);
    return NextResponse.json({ message: 'Gagal memuat detail data.' }, { status: 500 });
  }
}
