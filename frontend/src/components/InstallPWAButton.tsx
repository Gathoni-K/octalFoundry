import React, { useEffect, useState, useMemo } from 'react';
import { Download, X, Share } from 'lucide-react';
import OttoAvatar from './OttoAvatar';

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
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(getIsStandalone);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [showFallbackModal, setShowFallbackModal] = useState(false);

  const { isIOS, isFirefox } = useMemo(() => {
    if (typeof navigator === 'undefined') return { isIOS: false, isFirefox: false };
    const ua = navigator.userAgent;
    const iOS =
      /iphone|ipad|ipod/i.test(ua) ||
      (navigator.maxTouchPoints > 1 && /macintosh/i.test(ua));
    const ff = /firefox/i.test(ua) && !iOS;
    return { isIOS: iOS, isFirefox: ff };
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // If already installed in standalone mode, hide the button
  if (isStandalone) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    setShowFallbackModal(true);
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

      {/* iOS Instructions Modal */}
      {showIOSModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary">
                <Share size={18} />
                <h3 id="pwa-install-title" className="text-base font-bold text-[var(--text-app)]">
                  Install on iOS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                className="rounded-lg p-1 text-[var(--text-app)]/50 hover:text-[var(--text-app)] hover:bg-[var(--text-app)]/10 transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-sm text-[var(--text-app)]/80 space-y-3 leading-relaxed">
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
            </div>

            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/20 hover:bg-orange-600 active:scale-[0.98] transition-all cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Branded Fallback Modal (Firefox & Cold Chrome Load) */}
      {showFallbackModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-fallback-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 shadow-2xl text-center space-y-4">
            <button
              type="button"
              onClick={() => setShowFallbackModal(false)}
              className="absolute top-4 right-4 rounded-lg p-1 text-[var(--text-app)]/50 hover:text-[var(--text-app)] hover:bg-[var(--text-app)]/10 transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="flex justify-center pt-2">
              <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20 shadow-inner">
                <OttoAvatar size="md" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 id="pwa-fallback-title" className="text-lg font-bold text-[var(--text-app)]">
                Install OctalFoundry
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-app)]/80 leading-relaxed max-w-sm mx-auto">
                {isFirefox
                  ? "Otto's app store doesn't support one-click install. Please open this site in Chrome, Edge, or Safari to install the app."
                  : "Otto is still waking up! If you don't see the install prompt, click the download icon in your browser's address bar, or give it a few seconds and try again."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowFallbackModal(false)}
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
