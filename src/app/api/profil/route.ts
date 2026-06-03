import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { query } from '@/lib/db';
import crypto from 'crypto';

// Field identitas yang boleh diubah + label tampilannya
const EDITABLE_FIELDS: Record<string, string> = {
  nama_lengkap: 'Nama Lengkap',
  tempat_lahir: 'Tempat Lahir',
  tanggal_lahir: 'Tanggal Lahir',
  jabatan: 'Jabatan',
  divisi: 'Divisi',
  atasan: 'Atasan Langsung',
};

const fmtDate = (d: any): string => {
  if (!d) return '';
  if (d instanceof Date) return d.toISOString().split('T')[0];
  return String(d);
};

const fmtDateTime = (d: any): string | null => {
  if (!d) return null;
  if (d instanceof Date) return d.toISOString();
  return String(d);
};

// GET: profil terkini + daftar permintaan perubahan
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    // Profil pegawai yang sedang login
    const profilSql = `
      SELECT id, nip, nama_lengkap, tempat_lahir, tanggal_lahir, jabatan, divisi, atasan, role
      FROM pegawai WHERE id = ? LIMIT 1
    `;
    const profilRes = await query<any[]>(profilSql, [user.id]);
    const p = profilRes[0];
    const profil = p
      ? {
          id: p.id,
          nip: p.nip,
          nama_lengkap: p.nama_lengkap,
          tempat_lahir: p.tempat_lahir || '',
          tanggal_lahir: fmtDate(p.tanggal_lahir),
          jabatan: p.jabatan || '',
          divisi: p.divisi || '',
          atasan: p.atasan || '',
          role: p.role,
        }
      : null;

    // Daftar permintaan: HR melihat semua, pegawai hanya miliknya
    let listSql = `
      SELECT pi.id, pi.tgl_dibuat, pi.perubahan, pi.catatan, pi.status, pi.reviewed_at,
             p.nama_lengkap, p.nip, r.nama_lengkap AS reviewer_nama
      FROM perubahan_identitas pi
      JOIN pegawai p ON pi.pegawai_id = p.id
      LEFT JOIN pegawai r ON pi.reviewed_by = r.id
    `;
    const params: any[] = [];
    if (user.role !== 'HR') {
      listSql += ' WHERE pi.pegawai_id = ?';
      params.push(user.id);
    }
    listSql += ' ORDER BY pi.created_at DESC';

    const rawList = await query<any[]>(listSql, params);
    const requests = rawList.map((r) => {
      let perubahan: any[] = [];
      try {
        perubahan = JSON.parse(r.perubahan);
      } catch {
        perubahan = [];
      }
      return {
        id: r.id,
        tgl_dibuat: fmtDate(r.tgl_dibuat),
        perubahan,
        catatan: r.catatan || '',
        status: r.status,
        reviewed_at: fmtDateTime(r.reviewed_at),
        reviewer_nama: r.reviewer_nama || null,
        pegawai: { nama_lengkap: r.nama_lengkap, nip: r.nip },
      };
    });

    return NextResponse.json({ profil, requests });
  } catch (err: any) {
    console.error('Fetch profil API error:', err);
    return NextResponse.json({ message: 'Gagal memuat data profil.' }, { status: 500 });
  }
}

// POST: ajukan permintaan perubahan identitas
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const body = await request.json();
    const changes = body?.changes || {};
    const catatan = body?.catatan || '';

    // Ambil data terkini untuk membandingkan nilai lama vs baru
    const currentSql = `
      SELECT nama_lengkap, tempat_lahir, tanggal_lahir, jabatan, divisi, atasan
      FROM pegawai WHERE id = ? LIMIT 1
    `;
    const currentRes = await query<any[]>(currentSql, [user.id]);
    if (currentRes.length === 0) {
      return NextResponse.json({ message: 'Data pegawai tidak ditemukan.' }, { status: 404 });
    }
    const current = currentRes[0];

    // Bangun daftar perubahan hanya untuk field yang valid & benar-benar berubah
    const perubahan: { field: string; label: string; old: string; new: string }[] = [];
    for (const [field, label] of Object.entries(EDITABLE_FIELDS)) {
      if (!(field in changes)) continue;
      const newVal = String(changes[field] ?? '').trim();

      let oldVal = current[field];
      if (field === 'tanggal_lahir') oldVal = fmtDate(oldVal);
      oldVal = oldVal == null ? '' : String(oldVal);

      if (newVal !== oldVal) {
        if (field === 'nama_lengkap' && newVal === '') {
          return NextResponse.json({ message: 'Nama lengkap tidak boleh kosong.' }, { status: 400 });
        }
        perubahan.push({ field, label, old: oldVal, new: newVal });
      }
    }

    if (perubahan.length === 0) {
      return NextResponse.json({ message: 'Tidak ada perubahan data yang diajukan.' }, { status: 400 });
    }

    // Cegah pengajuan ganda saat masih ada yang berstatus PROCESS
    const pendingSql = "SELECT COUNT(*) AS count FROM perubahan_identitas WHERE pegawai_id = ? AND status = 'PROCESS'";
    const pendingRes = await query<any[]>(pendingSql, [user.id]);
    if (pendingRes[0]?.count > 0) {
      return NextResponse.json(
        { message: 'Anda masih memiliki pengajuan perubahan identitas yang sedang diproses.' },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const insertSql = `
      INSERT INTO perubahan_identitas (id, pegawai_id, tgl_dibuat, perubahan, catatan, status)
      VALUES (?, ?, CURRENT_DATE(), ?, ?, 'PROCESS')
    `;
    await query(insertSql, [id, user.id, JSON.stringify(perubahan), catatan || null]);

    return NextResponse.json({
      message: 'Permintaan perubahan identitas berhasil diajukan. Menunggu persetujuan HRD.',
    });
  } catch (err: any) {
    console.error('Submit profil API error:', err);
    return NextResponse.json({ message: 'Gagal mengajukan perubahan identitas.' }, { status: 500 });
  }
}

// PUT: HR menyetujui / menolak permintaan
export async function PUT(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'HR') {
      return NextResponse.json({ message: 'Akses ditolak. Hanya HRD yang dapat memproses.' }, { status: 403 });
    }

    const { id, status } = await request.json();
    if (!id || !['APPROVE', 'REJECT'].includes(status)) {
      return NextResponse.json({ message: 'ID dan status tidak valid.' }, { status: 400 });
    }

    // Ambil permintaan yang masih PROCESS
    const reqSql = 'SELECT pegawai_id, perubahan, status FROM perubahan_identitas WHERE id = ? LIMIT 1';
    const reqRes = await query<any[]>(reqSql, [id]);
    if (reqRes.length === 0) {
      return NextResponse.json({ message: 'Permintaan tidak ditemukan.' }, { status: 404 });
    }
    if (reqRes[0].status !== 'PROCESS') {
      return NextResponse.json({ message: 'Permintaan ini sudah diproses sebelumnya.' }, { status: 400 });
    }

    // Jika disetujui, terapkan perubahan ke tabel pegawai
    if (status === 'APPROVE') {
      let perubahan: { field: string; new: string }[] = [];
      try {
        perubahan = JSON.parse(reqRes[0].perubahan);
      } catch {
        perubahan = [];
      }

      const validChanges = perubahan.filter((c) => c.field in EDITABLE_FIELDS);
      if (validChanges.length > 0) {
        const setClause = validChanges.map((c) => `${c.field} = ?`).join(', ');
        const values = validChanges.map((c) => (c.new === '' ? null : c.new));
        const updateSql = `UPDATE pegawai SET ${setClause} WHERE id = ?`;
        await query(updateSql, [...values, reqRes[0].pegawai_id]);
      }
    }

    const updateReqSql = `
      UPDATE perubahan_identitas
      SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    await query(updateReqSql, [status, user.id, id]);

    return NextResponse.json({
      message: `Permintaan perubahan identitas berhasil di-${status.toLowerCase()}.`,
    });
  } catch (err: any) {
    console.error('Review profil API error:', err);
    return NextResponse.json({ message: 'Gagal memperbarui status permintaan.' }, { status: 500 });
  }
}
