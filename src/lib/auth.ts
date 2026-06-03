import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'hsb-secret-key-2026-sangat-rahasia-jangan-disebar-luaskan'
);

export interface SessionUser {
  id: string;
  nip: string;
  nama: string;
  role: 'Pegawai' | 'HR';
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    if (!sessionCookie || !sessionCookie.value) return null;

    const { payload } = await jwtVerify(sessionCookie.value, JWT_SECRET);
    
    return {
      id: payload.id as string,
      nip: payload.nip as string,
      nama: payload.nama as string,
      role: payload.role as 'Pegawai' | 'HR'
    };
  } catch (err) {
    return null;
  }
}
