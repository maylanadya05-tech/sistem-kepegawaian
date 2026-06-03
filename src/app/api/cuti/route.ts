import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { query } from '@/lib/db';
import crypto from 'crypto';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    let sql = `
      SELECT c.id, c.tgl_dibuat, c.awal_cuti, c.akhir_cuti, c.durasi_hari, c.alasan, c.file_attachment, c.status, p.nama_lengkap, p.nip 
      FROM cuti c 
      JOIN pegawai p ON c.pegawai_id = p.id
    `;
    let params: any[] = [];

    if (user.role !== 'HR') {
      sql += ' WHERE c.pegawai_id = ?';
      params.push(user.id);
    }

    sql += ' ORDER BY c.created_at DESC';

    const rawRecords = await query<any[]>(sql, params);
    
    const records = rawRecords.map(r => ({
      id: r.id,
      tgl_dibuat: r.tgl_dibuat.toISOString().split('T')[0],
      awal_cuti: r.awal_cuti.toISOString().split('T')[0],
      akhir_cuti: r.akhir_cuti.toISOString().split('T')[0],
      durasi_hari: r.durasi_hari,
      alasan: r.alasan,
      file_attachment: r.file_attachment,
      status: r.status,
      pegawai: {
        nama_lengkap: r.nama_lengkap,
        nip: r.nip
      }
    }));

    return NextResponse.json(records);

  } catch (err: any) {
    console.error('Fetch cuti API error:', err);
    return NextResponse.json({ message: 'Gagal memuat data cuti.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const { awal_cuti, akhir_cuti, durasi_hari, alasan, file_attachment } = await request.json();

    if (!awal_cuti || !akhir_cuti || !durasi_hari) {
      return NextResponse.json({ message: 'Tanggal awal, akhir, dan durasi cuti wajib diisi.' }, { status: 400 });
    }

    // 1. Validasi: Cek antrean cuti aktif (PROCESS)
    const pendingSql = "SELECT COUNT(*) AS count FROM cuti WHERE pegawai_id = ? AND status = 'PROCESS'";
    const pendingRes = await query<any[]>(pendingSql, [user.id]);
    if (pendingRes[0]?.count > 0) {
      return NextResponse.json(
        { message: 'Anda masih memiliki pengajuan cuti yang sedang diproses.' },
        { status: 400 }
      );
    }

    // 2. Validasi: Hitung sisa saldo cuti tahunan
    const currentYear = new Date().getFullYear();
    const approvedSql = "SELECT SUM(durasi_hari) AS total FROM cuti WHERE pegawai_id = ? AND status = 'APPROVE' AND YEAR(awal_cuti) = ?";
    const approvedRes = await query<any[]>(approvedSql, [user.id, currentYear]);
    const approvedDays = Number(approvedRes[0]?.total) || 0;
    const sisaCuti = Math.max(0, 12 - approvedDays);

    if (durasi_hari > sisaCuti) {
      return NextResponse.json(
        { message: `Durasi cuti (${durasi_hari} hari) melebihi sisa saldo cuti Anda (${sisaCuti} hari).` },
        { status: 400 }
      );
    }

    // 3. Masukkan data ke MySQL
    const id = crypto.randomUUID();
    const insertSql = `
      INSERT INTO cuti (id, pegawai_id, tgl_dibuat, awal_cuti, akhir_cuti, durasi_hari, alasan, file_attachment, status) 
      VALUES (?, ?, CURRENT_DATE(), ?, ?, ?, ?, ?, 'PROCESS')
    `;
    await query(insertSql, [id, user.id, awal_cuti, akhir_cuti, durasi_hari, alasan, file_attachment || null]);

    return NextResponse.json({ message: 'Pengajuan cuti berhasil diajukan.' });

  } catch (err: any) {
    console.error('Submit cuti API error:', err);
    return NextResponse.json({ message: 'Gagal mengajukan cuti.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'HR') {
      return NextResponse.json({ message: 'Akses ditolak.' }, { status: 403 });
    }

    const { id, status } = await request.json();

    if (!id || !status || !['APPROVE', 'REJECT'].includes(status)) {
      return NextResponse.json({ message: 'ID dan status tidak valid.' }, { status: 400 });
    }

    const updateSql = 'UPDATE cuti SET status = ? WHERE id = ?';
    await query(updateSql, [status, id]);

    return NextResponse.json({ message: `Pengajuan cuti berhasil di-${status.toLowerCase()}.` });

  } catch (err: any) {
    console.error('Update cuti API error:', err);
    return NextResponse.json({ message: 'Gagal memperbarui status cuti.' }, { status: 500 });
  }
}
