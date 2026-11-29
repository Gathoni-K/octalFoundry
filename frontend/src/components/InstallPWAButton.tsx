import React, { useEffect, useState, useMemo } from 'react';
import { Download } from 'lucide-react';
import ResponsiveDialog from './ResponsiveDialog';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function getIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in window.navigator &&
      Boolean((window.navigator as unknown as { standalone: boolean }).standalone))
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
      <button
        type="button"
        onClick={handleInstallClick}
        className={`flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-medium w-full cursor-pointer transition-colors bg-[var(--card-bg)] text-[var(--text-app)] border border-[var(--nav-border)] hover:bg-[var(--card-muted)] ${className}`}
        aria-label="Install OctalFoundry app"
      >
        <Download size={14} aria-hidden="true" />
        <span>Install app</span>
      </button>

      <ResponsiveDialog
        isOpen={showIOSModal}
        onClose={() => setShowIOSModal(false)}
        title="Install on iOS"
        titleId="pwa-install-title"
      >
        <div className="space-y-4 text-sm text-[var(--text-app)]">
          <p className="text-[var(--text-muted)] leading-relaxed">
            Tap the Share icon in Safari, then scroll down and tap Add to Home Screen.
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-xs bg-[var(--bg-app)] border border-[var(--nav-border)] p-3 rounded-xl text-[var(--text-muted)]">
            <li>Tap the Share button (square with arrow) in Safari.</li>
            <li>Scroll down and tap &ldquo;Add to Home Screen&rdquo;.</li>
            <li>Tap &ldquo;Add&rdquo; in the top-right corner.</li>
          </ol>
          <button
            type="button"
            onClick={() => setShowIOSModal(false)}
            className="w-full py-2.5 min-h-[44px] rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        isOpen={showFallbackModal}
        onClose={() => setShowFallbackModal(false)}
        title="Install OctalFoundry"
        titleId="pwa-fallback-title"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-muted)] leading-relaxed">
            {isFirefox
              ? 'Firefox does not support one-click app install. Open this site in Chrome, Edge, or Safari to install it.'
              : 'If you do not see the install prompt, click the install icon in your browser address bar or try again in a moment.'}
          </p>
          <button
            type="button"
            onClick={() => setShowFallbackModal(false)}
            className="w-full py-2.5 min-h-[44px] rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </ResponsiveDialog>
    </>
  );
};

export default InstallPWAButton;
