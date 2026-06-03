'use client';

import React, { useEffect, useState } from 'react';
import { Download, X, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'hsb-install-dismissed';

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Sudah berjalan dalam mode aplikasi (terinstall) -> jangan tampilkan.
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // @ts-expect-error - properti khusus iOS Safari
      window.navigator.standalone === true;
    if (standalone) return;

    // Pernah ditutup user sebelumnya.
    if (localStorage.getItem(DISMISS_KEY) === '1') return;

    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(ios);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // iOS tidak punya beforeinstallprompt: tampilkan instruksi manual.
    if (ios) setVisible(true);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') setVisible(false);
    setDeferredPrompt(null);
  };

  if (!visible) return null;

  return (
    <div className="md:hidden fixed left-3 right-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-50 animate-slide-down">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-4 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0">
          <Download className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-bold text-slate-100">Pasang Aplikasi HSB</h4>
          {isIOS ? (
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              Ketuk <Share className="inline w-3.5 h-3.5 -mt-0.5" /> lalu pilih{' '}
              <span className="text-slate-200 font-medium">&quot;Add to Home Screen&quot;</span> untuk memasang.
            </p>
          ) : (
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              Tambahkan ke layar utama agar bisa dibuka seperti aplikasi.
            </p>
          )}

          {!isIOS && (
            <button
              onClick={handleInstall}
              className="mt-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg px-3.5 py-2 transition-all active:scale-[0.98]"
            >
              Pasang Sekarang
            </button>
          )}
        </div>
        <button
          onClick={dismiss}
          className="text-slate-500 hover:text-slate-300 p-1 shrink-0"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
