import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useIsAppBusy, useBusyStore } from '../store/useBusyStore';

const UPDATE_CHECK_INTERVAL_MS = 45 * 60 * 1000; // 45 minutes
const HEALTH_TIMEOUT_MS = 3000;
const PUBLIC_PATHS = ['/', '/login', '/signup', '/auth', '/auth/callback'];

function resolveHealthUrl(): string | null {
  const base = import.meta.env.VITE_API_BASE_URL?.trim().replace(/^["']|["']$/g, '') ?? '';
  if (!base) return null;
  return `${base.replace(/\/+$/, '')}/api/health`;
}

function isVersionBelow(current: string, minimum: string): boolean {
  const parse = (v: string) =>
    v
      .split('+')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);
  const [cMaj = 0, cMin = 0, cPat = 0] = parse(current);
  const [mMaj = 0, mMin = 0, mPat = 0] = parse(minimum);

  if (cMaj !== mMaj) return cMaj < mMaj;
  if (cMin !== mMin) return cMin < mMin;
  return cPat < mPat;
}

export function UpdatePrompt() {
  const { pathname } = useLocation();
  const isBusy = useIsAppBusy();
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const mountTimeRef = useRef<number>(Date.now());
  const [dismissed, setDismissed] = useState(false);
  const [forceUpdate, setForceUpdate] = useState(false);
  const [confirmingBusyUpdate, setConfirmingBusyUpdate] = useState(false);

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      registrationRef.current = registration;
    },
    onRegisterError(error) {
      console.error('Service worker registration failed:', error);
    },
  });

  const checkCompatibility = useCallback(async () => {
    if (!navigator.onLine) return;
    const url = resolveHealthUrl();
    if (!url) return;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

    try {
      const res = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) return;
      const health = (await res.json()) as { status?: string; minClientVersion?: string };
      if (health?.minClientVersion && isVersionBelow(__APP_SEMVER__, health.minClientVersion)) {
        setForceUpdate(true);
        setDismissed(false);
      }
    } catch {
      // Fail safe: if /api/health fails, times out, or has no minClientVersion, never block the user
    } finally {
      window.clearTimeout(timeoutId);
    }
  }, []);

  const checkForUpdate = useCallback(() => {
    if (!navigator.onLine) return;
    const reg = registrationRef.current;
    if (reg) {
      void reg.update().catch(() => {
        // Ignore transient update check failures
      });
    }
    void checkCompatibility();
  }, [checkCompatibility]);

  // Apply waiting update silently on cold start (within 2s of launch) if not busy
  useEffect(() => {
    if (!needRefresh || isBusy) return;
    const msSinceMount = Date.now() - mountTimeRef.current;
    if (msSinceMount <= 2000) {
      void updateServiceWorker(true);
    }
  }, [needRefresh, isBusy, updateServiceWorker]);

  // Initial compatibility check + periodic 45-minute check + foreground/background & online checks
  useEffect(() => {
    const initialTimerId = window.setTimeout(() => {
      void checkCompatibility();
    }, 0);

    const intervalId = window.setInterval(() => {
      checkForUpdate();
    }, UPDATE_CHECK_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setDismissed(false);
        setConfirmingBusyUpdate(false);
        checkForUpdate();
      } else if (document.visibilityState === 'hidden') {
        const busyNow = Object.keys(useBusyStore.getState().activeReasons).length > 0;
        if (needRefresh && !busyNow) {
          void updateServiceWorker(true);
        }
      }
    };

    const handleOnline = () => {
      checkForUpdate();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearTimeout(initialTimerId);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [checkCompatibility, checkForUpdate, needRefresh, updateServiceWorker]);

  const shouldShow = (needRefresh && !dismissed) || forceUpdate;
  if (!shouldShow) return null;

  const isPublicRoute = PUBLIC_PATHS.includes(pathname);
  const mobileBottomClass = isPublicRoute
    ? 'bottom-4'
    : 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]';

  const applyUpdate = () => {
    if (needRefresh) {
      void updateServiceWorker(true);
    } else {
      window.location.reload();
    }
  };

  const handleUpdateClick = () => {
    if (isBusy && !confirmingBusyUpdate) {
      setConfirmingBusyUpdate(true);
      return;
    }
    applyUpdate();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-4 right-4 ${mobileBottomClass} md:bottom-5 md:right-5 md:left-auto md:w-auto md:max-w-sm z-50 rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-4 shadow-lg flex flex-col gap-3`}
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-[var(--text-app)]">
          {confirmingBusyUpdate
            ? 'A focus session is running. Update anyway?'
            : forceUpdate
              ? 'Please update to continue.'
              : 'A new version is ready.'}
        </p>

        <div className="flex items-center gap-2 shrink-0">
          {confirmingBusyUpdate ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmingBusyUpdate(false)}
                className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-app)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyUpdate}
                className="px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-white transition-colors cursor-pointer"
              >
                Update anyway
              </button>
            </>
          ) : (
            <>
              {!forceUpdate && (
                <button
                  type="button"
                  onClick={() => setDismissed(true)}
                  className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-app)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer"
                >
                  Later
                </button>
              )}
              <button
                type="button"
                onClick={handleUpdateClick}
                className="px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-white transition-colors cursor-pointer"
              >
                Update
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
