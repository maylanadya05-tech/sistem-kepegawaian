import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    
    // Hanya HR yang bisa mengakses laporan
    if (!user || user.role !== 'HR') {
      return NextResponse.json({ message: 'Akses ditolak.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'Cuti', 'Izin', 'Reimbursement'
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (!type || !startDate || !endDate) {
      return NextResponse.json({ message: 'Tipe laporan dan periode tanggal wajib diisi.' }, { status: 400 });
    }

    let records: any[] = [];

    if (type === 'Cuti') {
      const sql = `
        SELECT c.id, c.tgl_dibuat, c.awal_cuti, c.akhir_cuti, c.durasi_hari, c.alasan, c.status, p.nama_lengkap, p.nip 
        FROM cuti c 
        JOIN pegawai p ON c.pegawai_id = p.id 
        WHERE c.awal_cuti >= ? AND c.akhir_cuti <= ?
        ORDER BY c.awal_cuti ASC
      `;
      const raw = await query<any[]>(sql, [startDate, endDate]);
      records = raw.map(r => ({
        id: r.id,
        tgl_dibuat: r.tgl_dibuat.toISOString().split('T')[0],
        nama_lengkap: r.nama_lengkap,
        nip: r.nip,
        detail_1: `${r.awal_cuti.toISOString().split('T')[0]} s.d ${r.akhir_cuti.toISOString().split('T')[0]}`,
        detail_2: `${r.durasi_hari} Hari`,
        keterangan: r.alasan,
        status: r.status
      }));

    } else if (type === 'Izin') {
      const sql = `
        SELECT i.id, i.tgl_dibuat, i.tgl_izin, i.jenis_izin, i.keterangan, i.status, p.nama_lengkap, p.nip 
        FROM izin i 
        JOIN pegawai p ON i.pegawai_id = p.id 
        WHERE i.tgl_izin >= ? AND i.tgl_izin <= ?
        ORDER BY i.tgl_izin ASC
      `;
      const raw = await query<any[]>(sql, [startDate, endDate]);
      records = raw.map(r => ({
        id: r.id,
        tgl_dibuat: r.tgl_dibuat.toISOString().split('T')[0],
        nama_lengkap: r.nama_lengkap,
        nip: r.nip,
        detail_1: r.tgl_izin.toISOString().split('T')[0],
        detail_2: r.jenis_izin,
        keterangan: r.keterangan,
        status: r.status
      }));

    } else if (type === 'Reimbursement') {
      const sql = `
        SELECT r.id, r.tgl_dibuat, r.tgl_kwitansi, r.tipe_klaim, r.total_biaya, r.status, p.nama_lengkap, p.nip 
        FROM reimbursement r 
        JOIN pegawai p ON r.pegawai_id = p.id 
        WHERE r.tgl_kwitansi >= ? AND r.tgl_kwitansi <= ?
        ORDER BY r.tgl_kwitansi ASC
      `;
      const raw = await query<any[]>(sql, [startDate, endDate]);
      records = raw.map(r => ({
        id: r.id,
        tgl_dibuat: r.tgl_dibuat.toISOString().split('T')[0],
        nama_lengkap: r.nama_lengkap,
        nip: r.nip,
        detail_1: r.tgl_kwitansi.toISOString().split('T')[0],
        detail_2: `Rp ${Number(r.total_biaya).toLocaleString('id-ID')}`,
        keterangan: `Klaim: ${r.tipe_klaim}`,
        status: r.status
      }));
    }

    return NextResponse.json(records);

  } catch (err: any) {
    console.error('Laporan API error:', err);
    return NextResponse.json({ message: 'Gagal memuat data laporan.' }, { status: 500 });
  }
}
