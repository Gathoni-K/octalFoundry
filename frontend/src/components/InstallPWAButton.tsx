import React, { useEffect, useState, useMemo } from 'react';
import { Download, X, Info, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function getIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in window.navigator && Boolean((window.navigator as unknown as { standalone: boolean }).standalone))
  );
}

export const InstallPWAButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone] = useState(getIsStandalone);
  const [modalType, setModalType] = useState<'ios' | 'firefox' | 'other' | null>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const { isIOS, isFirefox } = useMemo(() => {
    if (typeof navigator === 'undefined') return { isIOS: false, isFirefox: false };
    const ua = navigator.userAgent;
    const iOS =
      /iphone|ipad|ipod/i.test(ua) ||
      (navigator.maxTouchPoints > 1 && /macintosh/i.test(ua));
    const ff = /firefox/i.test(ua) && !iOS;
    return { isIOS: iOS, isFirefox: ff };
  }, []);

  if (isStandalone) {
    return null;
  }

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
      return;
    }

    if (isIOS) {
      setModalType('ios');
    } else if (isFirefox) {
      setModalType('firefox');
    } else {
      setModalType('other');
    }
  };

  return (
    <>
      <div className="relative group">
        {/* "New" badge */}
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[8px] font-black text-white shadow-md shadow-primary/50 select-none"
        >
          ↓
        </span>

        <button
          type="button"
          onClick={handleInstallClick}
          className={`relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold w-full justify-center cursor-pointer transition-all duration-200
            bg-[var(--card-bg)] text-primary
            border border-primary
            shadow-[0_0_14px_rgba(230,126,34,0.18)]
            hover:bg-primary/10
            hover:shadow-[0_0_22px_rgba(230,126,34,0.35)]
            hover:scale-[1.02]
            active:scale-[0.98]
            ${className}`}
          aria-label="Install OctalFoundry app"
        >
          <Download size={14} className="transition-transform duration-300 group-hover:animate-bounce" />
          <span>Install App</span>
        </button>
      </div>

      {modalType && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary">
                {modalType === 'ios' ? <Share size={18} /> : <Info size={18} />}
                <h3 id="pwa-install-title" className="text-base font-bold text-[var(--text-app)]">
                  {modalType === 'ios'
                    ? 'Install on iOS'
                    : modalType === 'firefox'
                    ? 'Browser Not Supported'
                    : 'Install OctalFoundry'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="rounded-lg p-1 text-[var(--text-app)]/50 hover:text-[var(--text-app)] hover:bg-[var(--text-app)]/10 transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-sm text-[var(--text-app)]/80 space-y-3 leading-relaxed">
              {modalType === 'ios' ? (
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm font-medium">
                    Tap the Share icon, then scroll down and tap &apos;Add to Home Screen&apos;.
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs bg-[var(--bg-app)] border border-[var(--nav-border)] p-3 rounded-xl">
                    <li>Tap the <strong>Share</strong> button (square with arrow) in Safari.</li>
                    <li>Scroll down the options and tap <strong>&quot;Add to Home Screen&quot;</strong>.</li>
                    <li>Tap <strong>&quot;Add&quot;</strong> in the top-right corner to finish.</li>
                  </ol>
                </div>
              ) : modalType === 'firefox' ? (
                <div className="space-y-2.5">
                  <p className="text-xs sm:text-sm font-medium text-[var(--text-app)]">
                    Your browser doesn&apos;t support one-click installation. Please use Chrome, Edge, or Safari to install the app.
                  </p>
                  <p className="text-xs text-[var(--text-app)]/60">
                    Desktop Firefox does not support progressive web apps (PWAs). Open OctalFoundry in Google Chrome or Microsoft Edge for the one-click install experience.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs sm:text-sm font-medium">
                    To install the app, click the <strong>Install</strong> icon in your browser&apos;s address bar, or open your browser&apos;s menu (⋮) and select <strong>&quot;Install OctalFoundry&quot;</strong>.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setModalType(null)}
              className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/20 hover:bg-orange-600 active:scale-[0.98] transition-all cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default InstallPWAButton;
