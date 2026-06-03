import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const currentYear = new Date().getFullYear();

    // 1. Ambil jumlah kehadiran pribadi
    const absensiSql = "SELECT COUNT(*) AS count FROM absensi WHERE pegawai_id = ? AND keterangan = 'Datang Tepat Waktu'";
    const absensiRes = await query<any[]>(absensiSql, [user.id]);
    const hadir = absensiRes[0]?.count || 0;

    // 2. Hitung sisa saldo cuti pribadi (Maksimal 12)
    const cutiApprovedSql = "SELECT SUM(durasi_hari) AS total FROM cuti WHERE pegawai_id = ? AND status = 'APPROVE' AND YEAR(awal_cuti) = ?";
    const cutiApprovedRes = await query<any[]>(cutiApprovedSql, [user.id, currentYear]);
    const approvedDays = Number(cutiApprovedRes[0]?.total) || 0;
    const sisaCuti = Math.max(0, 12 - approvedDays);

    // 3. Ambil jumlah pengajuan cuti pending
    const cutiPendingSql = "SELECT COUNT(*) AS count FROM cuti WHERE pegawai_id = ? AND status = 'PROCESS'";
    const cutiPendingRes = await query<any[]>(cutiPendingSql, [user.id]);
    const cutiPending = cutiPendingRes[0]?.count || 0;

    // 4. Hitung reimbursement medis obat terpakai & sisa (Maksimal 4Jt)
    const medicalSql = "SELECT SUM(total_biaya) AS total FROM reimbursement WHERE pegawai_id = ? AND status = 'APPROVE' AND tipe_klaim = 'Obat' AND YEAR(tgl_kwitansi) = ?";
    const medicalRes = await query<any[]>(medicalSql, [user.id, currentYear]);
    const reimburseMedisUsed = Number(medicalRes[0]?.total) || 0;
    const reimburseMedisSisa = Math.max(0, 4000000 - reimburseMedisUsed);

    let hrStats = {};

    // Jika user memiliki role HR, ambil metrik HR global
    if (user.role === 'HR') {
      const activePegawaiSql = "SELECT COUNT(*) AS count FROM pegawai WHERE aktif = 1";
      const activePegawaiRes = await query<any[]>(activePegawaiSql);
      
      const cutiGlobalSql = "SELECT COUNT(*) AS count FROM cuti WHERE status = 'PROCESS'";
      const cutiGlobalRes = await query<any[]>(cutiGlobalSql);

      const reimburseGlobalSql = "SELECT COUNT(*) AS count FROM reimbursement WHERE status = 'PROCESS'";
      const reimburseGlobalRes = await query<any[]>(reimburseGlobalSql);

      hrStats = {
        totalPegawai: activePegawaiRes[0]?.count || 0,
        cutiProcessCount: cutiGlobalRes[0]?.count || 0,
        reimburseProcessCount: reimburseGlobalRes[0]?.count || 0,
      };
    }

    return NextResponse.json({
      hadir,
      cutiPending,
      sisaCuti,
      reimburseMedisUsed,
      reimburseMedisSisa,
      ...hrStats
    });

  } catch (err: any) {
    console.error('Dashboard stats API error:', err);
    return NextResponse.json({ message: 'Gagal mengambil data statistik.' }, { status: 500 });
  }
}
