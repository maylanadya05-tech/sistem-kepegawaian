import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'hsb-secret-key-2026-sangat-rahasia-jangan-disebar-luaskan'
);

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { message: 'Username dan password wajib diisi.' },
        { status: 400 }
      );
    }

    // 1. Cari pegawai berdasarkan username
    const sql = 'SELECT * FROM pegawai WHERE username = ? LIMIT 1';
    const users = await query<any[]>(sql, [username]);

    if (users.length === 0) {
      return NextResponse.json(
        { message: 'Username atau password salah.' },
        { status: 401 }
      );
    }

    const user = users[0];

    // 2. Verifikasi status aktif
    if (!user.aktif) {
      return NextResponse.json(
        { message: 'Akun Anda dinonaktifkan. Hubungi HRD.' },
        { status: 403 }
      );
    }

    // 3. Bandingkan password dengan bcrypt hash
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return NextResponse.json(
        { message: 'Username atau password salah.' },
        { status: 401 }
      );
    }

    // 4. Generate JWT Token
    const token = await new SignJWT({ 
      id: user.id,
      nip: user.nip,
      nama: user.nama_lengkap,
      role: user.role
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    // 5. Buat response dan set JWT Cookie
    const response = NextResponse.json({
      message: 'Login berhasil.',
      user: {
        id: user.id,
        nip: user.nip,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
        jabatan: user.jabatan,
        divisi: user.divisi
      }
    });

    response.cookies.set({
      name: 'session',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 Hari
      path: '/'
    });

    return response;

  } catch (err: any) {
    console.error('Login API Error:', err);
    return NextResponse.json(
      { message: 'Terjadi kesalahan internal server.' },
      { status: 500 }
    );
  }
}
