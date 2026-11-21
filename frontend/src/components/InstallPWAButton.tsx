import React, { useEffect, useState } from 'react';
import { Download, X, Info } from 'lucide-react';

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
  const [showModal, setShowModal] = useState(false);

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
    } else {
      // Fallback for Firefox, iOS Safari, or when beforeinstallprompt has not fired
      setShowModal(true);
    }
  };

  const isFirefox = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);
  const isIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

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

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-md rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary">
                <Info size={18} />
                <h3 id="pwa-install-title" className="text-base font-bold text-[var(--text-app)]">
                  Install OctalFoundry
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-[var(--text-app)]/50 hover:text-[var(--text-app)] hover:bg-[var(--text-app)]/10 transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-sm text-[var(--text-app)]/80 space-y-3 leading-relaxed">
              {isFirefox && !isAndroid ? (
                <div className="space-y-2">
                  <p className="font-semibold text-orange-500">
                    Desktop Firefox does not support native PWA installation.
                  </p>
                  <p className="text-xs">
                    Mozilla discontinued Site-Specific Browser (PWA) installation in desktop Firefox.
                  </p>
                  <div className="p-3 bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-xl text-xs space-y-1.5">
                    <p className="font-semibold text-[var(--text-app)]">How to install as an app:</p>
                    <p>• <strong>Desktop:</strong> Open OctalFoundry in Google Chrome, Microsoft Edge, or Brave, and click the install icon in the address bar.</p>
                    <p>• <strong>Firefox Mobile (Android):</strong> Tap the three dots (⋮) menu and select <strong>&quot;Install&quot;</strong> or <strong>&quot;Add to Home screen&quot;</strong>.</p>
                  </div>
                </div>
              ) : isIOS ? (
                <div className="space-y-2">
                  <p className="font-semibold text-[var(--text-app)]">Install on iPhone / iPad (Safari):</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>Tap the <strong>Share</strong> button (box with an arrow pointing up) in Safari.</li>
                    <li>Scroll down and tap <strong>&quot;Add to Home Screen&quot;</strong>.</li>
                    <li>Tap <strong>&quot;Add&quot;</strong> in the top right corner.</li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="font-semibold text-[var(--text-app)]">Install via your browser menu:</p>
                  <p className="text-xs">
                    Look for the <strong>Install</strong> icon in your browser&apos;s address bar, or open your browser&apos;s menu (⋮) and click <strong>&quot;Install OctalFoundry&quot;</strong> or <strong>&quot;Add to Home screen&quot;</strong>.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowModal(false)}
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
