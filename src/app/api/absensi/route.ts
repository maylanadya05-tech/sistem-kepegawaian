import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import pool, { query } from '@/lib/db';
import crypto from 'crypto';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    let sql = `
      SELECT a.id, a.tgl_absensi, a.jam_masuk, a.jam_keluar, a.keterangan, p.nama_lengkap, p.nip 
      FROM absensi a 
      JOIN pegawai p ON a.pegawai_id = p.id
    `;
    let params: any[] = [];

    if (user.role !== 'HR') {
      sql += ' WHERE a.pegawai_id = ?';
      params.push(user.id);
    }

    sql += ' ORDER BY a.tgl_absensi DESC';

    const rawRecords = await query<any[]>(sql, params);
    
    const records = rawRecords.map(r => ({
      id: r.id,
      tgl_absensi: r.tgl_absensi.toISOString().split('T')[0],
      jam_masuk: r.jam_masuk,
      jam_keluar: r.jam_keluar,
      keterangan: r.keterangan,
      pegawai: {
        nama_lengkap: r.nama_lengkap,
        nip: r.nip
      }
    }));

    return NextResponse.json(records);

  } catch (err: any) {
    console.error('Fetch absensi API error:', err);
    return NextResponse.json({ message: 'Gagal memuat data absensi.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    
    if (!user || user.role !== 'HR') {
      return NextResponse.json({ message: 'Akses ditolak.' }, { status: 403 });
    }

    const { rawExcelData } = await request.json();

    if (!rawExcelData || !Array.isArray(rawExcelData) || rawExcelData.length === 0) {
      return NextResponse.json({ message: 'Data absensi kosong.' }, { status: 400 });
    }

    // 1. Ambil semua data pegawai untuk Map NIP -> pegawai_id (UUID)
    const pegawaiList = await query<any[]>('SELECT id, nip FROM pegawai');
    const nipToIdMap = new Map<string, string>();
    pegawaiList.forEach((p) => nipToIdMap.set(p.nip.toString().trim(), p.id));

    // 2. Map data Excel ke array insert
    const insertRecords: any[] = [];
    const missingNips: string[] = [];

    rawExcelData.forEach((row: any) => {
      const nip = row['NIP']?.toString().trim();
      const tgl = row['Tanggal'];
      const masuk = row['Jam Masuk'] || null;
      const keluar = row['Jam Keluar'] || null;
      const ket = row['Keterangan'] || 'Datang Tepat Waktu';

      if (!nip || !tgl) return;

      const pegawaiId = nipToIdMap.get(nip);
      if (pegawaiId) {
        insertRecords.push([
          crypto.randomUUID(),
          pegawaiId,
          tgl,
          masuk,
          keluar,
          ket
        ]);
      } else {
        if (!missingNips.includes(nip)) missingNips.push(nip);
      }
    });

    if (insertRecords.length === 0) {
      return NextResponse.json(
        { message: 'Tidak ada data absensi valid yang cocok dengan NIP pegawai di database.' },
        { status: 400 }
      );
    }

    // 3. Bulk Insert ke MySQL
    const sql = 'INSERT INTO absensi (id, pegawai_id, tgl_absensi, jam_masuk, jam_keluar, keterangan) VALUES ?';
    await pool.query(sql, [insertRecords]);

    let message = `Berhasil mengimpor ${insertRecords.length} data absensi.`;
    if (missingNips.length > 0) {
      message += ` Catatan: NIP berikut tidak terdaftar: ${missingNips.join(', ')}`;
    }

    return NextResponse.json({ message });

  } catch (err: any) {
    console.error('Import absensi API error:', err);
    return NextResponse.json({ message: 'Gagal mengimpor data absensi.' }, { status: 500 });
  }
}
