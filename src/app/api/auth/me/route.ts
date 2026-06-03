import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { query } from '@/lib/db';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'hsb-secret-key-2026-sangat-rahasia-jangan-disebar-luaskan'
);

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    if (!sessionCookie || !sessionCookie.value) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    // 1. Verifikasi JWT Token
    const { payload } = await jwtVerify(sessionCookie.value, JWT_SECRET);
    const userId = payload.id as string;

    if (!userId) {
      return NextResponse.json({ message: 'Sesi tidak valid.' }, { status: 401 });
    }

    // 2. Ambil profil ter-update dari MySQL
    const sql = 'SELECT id, nip, nama_lengkap, tempat_lahir, tanggal_lahir, jabatan, divisi, atasan, role, aktif FROM pegawai WHERE id = ? LIMIT 1';
    const users = await query<any[]>(sql, [userId]);

    if (users.length === 0 || !users[0].aktif) {
      return NextResponse.json({ message: 'Pegawai tidak ditemukan atau tidak aktif.' }, { status: 401 });
    }

    const user = users[0];

    return NextResponse.json({
      user: {
        id: user.id,
        nip: user.nip,
        nama_lengkap: user.nama_lengkap,
        tempat_lahir: user.tempat_lahir,
        tanggal_lahir: user.tanggal_lahir,
        jabatan: user.jabatan,
        divisi: user.divisi,
        atasan: user.atasan,
        role: user.role
      }
    });

  } catch (err: any) {
    console.error('Session verify API error:', err);
    return NextResponse.json({ message: 'Sesi kedaluwarsa atau tidak valid.' }, { status: 401 });
  }
}
