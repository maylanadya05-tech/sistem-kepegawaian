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
      SELECT i.id, i.tgl_dibuat, i.tgl_izin, i.jenis_izin, i.keterangan, i.status, p.nama_lengkap, p.nip 
      FROM izin i 
      JOIN pegawai p ON i.pegawai_id = p.id
    `;
    let params: any[] = [];

    if (user.role !== 'HR') {
      sql += ' WHERE i.pegawai_id = ?';
      params.push(user.id);
    }

    sql += ' ORDER BY i.created_at DESC';

    const rawRecords = await query<any[]>(sql, params);
    
    const records = rawRecords.map(r => ({
      id: r.id,
      tgl_dibuat: r.tgl_dibuat.toISOString().split('T')[0],
      tgl_izin: r.tgl_izin.toISOString().split('T')[0],
      jenis_izin: r.jenis_izin,
      keterangan: r.keterangan,
      status: r.status,
      pegawai: {
        nama_lengkap: r.nama_lengkap,
        nip: r.nip
      }
    }));

    return NextResponse.json(records);

  } catch (err: any) {
    console.error('Fetch izin API error:', err);
    return NextResponse.json({ message: 'Gagal memuat data izin.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const { tgl_izin, jenis_izin, keterangan } = await request.json();

    if (!tgl_izin || !jenis_izin) {
      return NextResponse.json({ message: 'Tanggal izin dan jenis izin wajib diisi.' }, { status: 400 });
    }

    // 1. Validasi: Cek antrean izin aktif (PROCESS)
    const pendingSql = "SELECT COUNT(*) AS count FROM izin WHERE pegawai_id = ? AND status = 'PROCESS'";
    const pendingRes = await query<any[]>(pendingSql, [user.id]);
    if (pendingRes[0]?.count > 0) {
      return NextResponse.json(
        { message: 'Anda masih memiliki pengajuan izin yang sedang diproses.' },
        { status: 400 }
      );
    }

    // 2. Masukkan data ke MySQL
    const id = crypto.randomUUID();
    const insertSql = `
      INSERT INTO izin (id, pegawai_id, tgl_dibuat, tgl_izin, jenis_izin, keterangan, status) 
      VALUES (?, ?, CURRENT_DATE(), ?, ?, ?, 'PROCESS')
    `;
    await query(insertSql, [id, user.id, tgl_izin, jenis_izin, keterangan]);

    return NextResponse.json({ message: 'Pengajuan izin berhasil diajukan.' });

  } catch (err: any) {
    console.error('Submit izin API error:', err);
    return NextResponse.json({ message: 'Gagal mengajukan izin.' }, { status: 500 });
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

    const updateSql = 'UPDATE izin SET status = ? WHERE id = ?';
    await query(updateSql, [status, id]);

    return NextResponse.json({ message: `Pengajuan izin berhasil di-${status.toLowerCase()}.` });

  } catch (err: any) {
    console.error('Update izin API error:', err);
    return NextResponse.json({ message: 'Gagal memperbarui status izin.' }, { status: 500 });
  }
}
