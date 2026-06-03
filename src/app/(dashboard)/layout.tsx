'use client';

import React, { useEffect, useState, createContext, useContext } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  CalendarCheck2, 
  FileSpreadsheet, 
  UserCheck, 
  Receipt, 
  FileText, 
  LogOut, 
  Loader2, 
  X, 
  User,
  IdCard,
  MoreHorizontal
} from 'lucide-react';
import InstallPrompt from './install-prompt';

interface PegawaiData {
  id: string;
  nip: string;
  nama_lengkap: string;
  role: 'Pegawai' | 'HR';
  jabatan?: string;
  divisi?: string;
  atasan?: string;
}

const PegawaiContext = createContext<{
  pegawai: PegawaiData | null;
  loading: boolean;
} | null>(null);

export const usePegawai = () => {
  const context = useContext(PegawaiContext);
  if (!context) throw new Error('usePegawai harus digunakan di dalam PegawaiProvider');
  return context;
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pegawai, setPegawai] = useState<PegawaiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  useEffect(() => {
    const fetchPegawaiProfile = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.push('/login');
          return;
        }

        const data = await res.json();
        setPegawai(data.user as PegawaiData);
      } catch (err) {
        console.error('Session verify error:', err);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchPegawaiProfile();
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-400" />
        <span className="text-sm font-medium tracking-wide text-slate-400">Memuat Sistem Kepegawaian...</span>
      </div>
    );
  }

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      roles: ['Pegawai', 'HR'],
    },
    {
      name: 'Absensi',
      path: '/absensi',
      icon: FileSpreadsheet,
      roles: ['Pegawai', 'HR'],
    },
    {
      name: 'Cuti',
      path: '/cuti',
      icon: CalendarCheck2,
      roles: ['Pegawai', 'HR'],
    },
    {
      name: 'Izin',
      path: '/izin',
      icon: UserCheck,
      roles: ['Pegawai', 'HR'],
    },
    {
      name: 'Reimbursement Medis',
      path: '/reimbursement',
      icon: Receipt,
      roles: ['Pegawai', 'HR'],
    },
    {
      name: 'Identitas Diri',
      path: '/profil',
      icon: IdCard,
      roles: ['Pegawai', 'HR'],
    },
    {
      name: 'Laporan',
      path: '/laporan',
      icon: FileText,
      roles: ['HR'],
    },
  ];

  const filteredMenu = menuItems.filter(item => pegawai && item.roles.includes(pegawai.role));

  // Untuk bottom-nav mobile: tampilkan maksimal 4 menu utama + tombol "Lainnya".
  const primaryMobileMenu = filteredMenu.slice(0, 4);
  const overflowMobileMenu = filteredMenu.slice(4);
  const currentTitle = filteredMenu.find(item => item.path === pathname)?.name || 'Sistem Kepegawaian';

  const navigateTo = (path: string) => {
    router.push(path);
    setIsSidebarOpen(false);
    setIsMoreOpen(false);
  };

  return (
    <PegawaiContext.Provider value={{ pegawai, loading }}>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex relative">
        
        {/* Mobile Header (app-style: judul halaman + avatar) */}
        <header className="md:hidden w-full bg-slate-900/85 backdrop-blur-md border-b border-slate-800 fixed top-0 left-0 right-0 z-40 safe-top">
          <div className="h-14 px-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-[11px] font-extrabold tracking-wider text-indigo-300 shrink-0">
                HSB
              </span>
              <span className="text-base font-bold text-slate-100 truncate">{currentTitle}</span>
            </div>
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="w-9 h-9 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold text-sm shrink-0"
              aria-label="Menu & Profil"
            >
              {pegawai ? pegawai.nama_lengkap[0].toUpperCase() : <User className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Backdrop for sidebar/drawer */}
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          />
        )}

        {/* Sidebar Navigation (drawer di mobile, statis di desktop) */}
        <aside className={`
          fixed top-0 bottom-0 left-0 z-50 w-72 max-w-[85vw] bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 ease-in-out safe-top safe-bottom
          md:translate-x-0 md:static md:z-10 md:w-64 md:max-w-none
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          {/* Logo Brand */}
          <div className="h-20 border-b border-slate-800 flex items-center justify-between px-6">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-base font-extrabold tracking-wider text-indigo-300">
                HSB
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-100 leading-tight">Hara Sukses</span>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Bersama</span>
              </div>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Profile Card */}
          <div className="p-4 border-b border-slate-800 bg-slate-950/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold shrink-0">
                {pegawai ? pegawai.nama_lengkap[0].toUpperCase() : <User className="w-5 h-5" />}
              </div>
              <div className="overflow-hidden">
                <h4 className="text-sm font-bold text-slate-100 truncate">{pegawai?.nama_lengkap}</h4>
                <p className="text-xs text-slate-500 truncate">{pegawai?.nip}</p>
                <span className={`inline-block text-[9px] font-bold px-2 py-0.5 mt-1.5 rounded-full border ${
                  pegawai?.role === 'HR' ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25' : 'bg-slate-700/40 text-slate-300 border-slate-600/40'
                }`}>
                  {pegawai?.role}
                </span>
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            {filteredMenu.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <button
                  key={item.name}
                  onClick={() => navigateTo(item.path)}
                  className={`relative w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group ${
                    isActive 
                      ? 'bg-indigo-500/10 text-indigo-200' 
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 hover:translate-x-0.5'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-indigo-400" />
                  )}
                  <Icon className={`w-5 h-5 transition-colors ${
                    isActive ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-300'
                  }`} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>

          {/* Logout button */}
          <div className="p-4 border-t border-slate-800">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all"
            >
              <LogOut className="w-5 h-5 text-slate-500" />
              <span>Keluar (Logout)</span>
            </button>
          </div>
        </aside>

        {/* Content Panel */}
        <div className="flex-1 flex flex-col min-w-0 md:pt-0 pt-[calc(3.5rem+env(safe-area-inset-top,0px))]">
          <main key={pathname} className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto bg-slate-950 animate-fade-up pb-safe-nav md:pb-8">
            {children}
          </main>
        </div>

        {/* ===== Mobile Bottom Tab Bar (native app feel) ===== */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 safe-bottom">
          <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${primaryMobileMenu.length + (overflowMobileMenu.length > 0 ? 1 : 0)}, minmax(0, 1fr))` }}>
            {primaryMobileMenu.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <button
                  key={item.name}
                  onClick={() => navigateTo(item.path)}
                  className="flex flex-col items-center justify-center gap-1 relative"
                >
                  {isActive && (
                    <span className="absolute top-0 h-0.5 w-8 rounded-full bg-indigo-400" />
                  )}
                  <Icon className={`w-[22px] h-[22px] transition-colors ${isActive ? 'text-indigo-400' : 'text-slate-500'}`} />
                  <span className={`text-[10px] font-medium leading-none truncate max-w-[64px] ${isActive ? 'text-indigo-300' : 'text-slate-500'}`}>
                    {item.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}

            {overflowMobileMenu.length > 0 && (
              <button
                onClick={() => setIsMoreOpen(true)}
                className="flex flex-col items-center justify-center gap-1 relative"
              >
                {overflowMobileMenu.some((m) => m.path === pathname) && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-indigo-400" />
                )}
                <MoreHorizontal className={`w-[22px] h-[22px] ${overflowMobileMenu.some((m) => m.path === pathname) ? 'text-indigo-400' : 'text-slate-500'}`} />
                <span className={`text-[10px] font-medium leading-none ${overflowMobileMenu.some((m) => m.path === pathname) ? 'text-indigo-300' : 'text-slate-500'}`}>
                  Lainnya
                </span>
              </button>
            )}
          </div>
        </nav>

        {/* ===== Bottom Sheet "Lainnya" ===== */}
        {isMoreOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <div
              onClick={() => setIsMoreOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
            />
            <div className="relative bg-slate-900 border-t border-slate-800 rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] animate-slide-up">
              <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-4" />
              <h3 className="text-sm font-bold text-slate-200 px-2 mb-3">Menu Lainnya</h3>
              <div className="grid grid-cols-3 gap-3">
                {overflowMobileMenu.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.path;
                  return (
                    <button
                      key={item.name}
                      onClick={() => navigateTo(item.path)}
                      className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition-all ${
                        isActive
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                          : 'bg-slate-950/40 border-slate-800 text-slate-400 active:bg-slate-800/60'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="text-[11px] font-medium text-center leading-tight">{item.name}</span>
                    </button>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border bg-slate-950/40 border-slate-800 text-rose-400 active:bg-rose-500/10 transition-all"
                >
                  <LogOut className="w-6 h-6" />
                  <span className="text-[11px] font-medium text-center leading-tight">Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Prompt pasang aplikasi (PWA) */}
        <InstallPrompt />

      </div>
    </PegawaiContext.Provider>
  );
}
