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
      SELECT r.id, r.tgl_dibuat, r.tgl_kwitansi, r.tipe_klaim, r.total_biaya, r.file_attachment, r.status, p.nama_lengkap, p.nip 
      FROM reimbursement r 
      JOIN pegawai p ON r.pegawai_id = p.id
    `;
    let params: any[] = [];

    if (user.role !== 'HR') {
      sql += ' WHERE r.pegawai_id = ?';
      params.push(user.id);
    }

    sql += ' ORDER BY r.created_at DESC';

    const rawRecords = await query<any[]>(sql, params);
    
    const records = rawRecords.map(r => ({
      id: r.id,
      tgl_dibuat: r.tgl_dibuat.toISOString().split('T')[0],
      tgl_kwitansi: r.tgl_kwitansi.toISOString().split('T')[0],
      tipe_klaim: r.tipe_klaim,
      total_biaya: Number(r.total_biaya),
      file_attachment: r.file_attachment,
      status: r.status,
      pegawai: {
        nama_lengkap: r.nama_lengkap,
        nip: r.nip
      }
    }));

    return NextResponse.json(records);

  } catch (err: any) {
    console.error('Fetch reimbursement API error:', err);
    return NextResponse.json({ message: 'Gagal memuat data klaim.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const { tgl_kwitansi, tipe_klaim, total_biaya, file_attachment } = await request.json();

    if (!tgl_kwitansi || !tipe_klaim || !total_biaya) {
      return NextResponse.json({ message: 'Tanggal kwitansi, tipe klaim, dan total biaya wajib diisi.' }, { status: 400 });
    }

    const biaya = Number(total_biaya);

    // 1. Validasi: Cek antrean reimbursement aktif (PROCESS)
    const pendingSql = "SELECT COUNT(*) AS count FROM reimbursement WHERE pegawai_id = ? AND status = 'PROCESS'";
    const pendingRes = await query<any[]>(pendingSql, [user.id]);
    if (pendingRes[0]?.count > 0) {
      return NextResponse.json(
        { message: 'Anda masih memiliki klaim reimbursement yang sedang diproses.' },
        { status: 400 }
      );
    }

    // 2. Validasi: Hitung sisa saldo obat tahunan (Maksimal Rp 4.000.000)
    if (tipe_klaim === 'Obat') {
      const currentYear = new Date(tgl_kwitansi).getFullYear();
      const approvedSql = "SELECT SUM(total_biaya) AS total FROM reimbursement WHERE pegawai_id = ? AND status = 'APPROVE' AND tipe_klaim = 'Obat' AND YEAR(tgl_kwitansi) = ?";
      const approvedRes = await query<any[]>(approvedSql, [user.id, currentYear]);
      const approvedMedis = Number(approvedRes[0]?.total) || 0;
      const sisaSaldo = Math.max(0, 4000000 - approvedMedis);

      if (biaya > sisaSaldo) {
        return NextResponse.json(
          { message: `Biaya klaim (Rp ${biaya.toLocaleString('id-ID')}) melebihi sisa saldo medis obat Anda (Rp ${sisaSaldo.toLocaleString('id-ID')}).` },
          { status: 400 }
        );
      }
    }

    // 3. Masukkan data ke MySQL
    const id = crypto.randomUUID();
    const insertSql = `
      INSERT INTO reimbursement (id, pegawai_id, tgl_dibuat, tgl_kwitansi, tipe_klaim, total_biaya, file_attachment, status) 
      VALUES (?, ?, CURRENT_DATE(), ?, ?, ?, ?, 'PROCESS')
    `;
    await query(insertSql, [id, user.id, tgl_kwitansi, tipe_klaim, biaya, file_attachment || null]);

    return NextResponse.json({ message: 'Klaim reimbursement berhasil diajukan.' });

  } catch (err: any) {
    console.error('Submit reimbursement API error:', err);
    return NextResponse.json({ message: 'Gagal mengajukan reimbursement.' }, { status: 500 });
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

    const updateSql = 'UPDATE reimbursement SET status = ? WHERE id = ?';
    await query(updateSql, [status, id]);

    return NextResponse.json({ message: `Klaim reimbursement berhasil di-${status.toLowerCase()}.` });

  } catch (err: any) {
    console.error('Update reimbursement API error:', err);
    return NextResponse.json({ message: 'Gagal memperbarui status reimbursement.' }, { status: 500 });
  }
}
