import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useBusyStore } from '../store/useBusyStore';

interface ResponsiveDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  titleId?: string;
  maxWidthClass?: string;
  disableDismiss?: boolean;
  hideCloseButton?: boolean;
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const ResponsiveDialog: React.FC<ResponsiveDialogProps> = ({
  isOpen,
  onClose,
  title,
  titleId,
  maxWidthClass = 'md:max-w-md',
  disableDismiss = false,
  hideCloseButton = false,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const setBusy = useBusyStore((state) => state.setBusy);

  useEffect(() => {
    setBusy('dialog', isOpen);
    return () => setBusy('dialog', false);
  }, [isOpen, setBusy]);

  // Lock body scroll & restore focus
  useEffect(() => {
    if (!isOpen) return;

    const previousActive = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus first focusable element inside the panel
    const focusTimer = window.setTimeout(() => {
      if (!panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        panelRef.current.focus();
      }
    }, 10);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      previousActive?.focus?.();
      setDragOffsetY(0);
    };
  }, [isOpen]);

  // Escape key & focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableDismiss) {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, disableDismiss, onClose]);

  if (!isOpen) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (disableDismiss) return;
    // Only initiate swipe-down if scrolled to top of panel
    if (panelRef.current && panelRef.current.scrollTop <= 0) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null || disableDismiss) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 0) {
      setDragOffsetY(delta);
    }
  };

  const handleTouchEnd = () => {
    if (touchStartYRef.current === null || disableDismiss) return;
    if (dragOffsetY > 90) {
      setDragOffsetY(0);
      touchStartYRef.current = null;
      onClose();
      return;
    }
    setDragOffsetY(0);
    touchStartYRef.current = null;
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={() => {
          if (!disableDismiss) onClose();
        }}
        aria-hidden="true"
      />

      {/* Sheet (mobile) / Modal (desktop) */}
      <div
        ref={panelRef}
        tabIndex={-1}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
        className={`relative z-10 w-full ${maxWidthClass} bg-[var(--card-bg)] text-[var(--text-app)] border-t md:border border-[var(--nav-border)] rounded-t-2xl md:rounded-2xl shadow-lg max-h-[90dvh] md:max-h-[90vh] flex flex-col overflow-hidden transition-transform duration-200 focus:outline-none`}
      >
        {/* Mobile drag handle */}
        <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[var(--nav-border)]" />
        </div>

        {/* Optional header */}
        {(title || !hideCloseButton) && (
          <div className="flex items-center justify-between px-5 pt-3 pb-3 md:pt-5 border-b border-[var(--nav-border)] shrink-0">
            {title ? (
              <h2 id={titleId} className="text-base font-semibold text-[var(--text-app)]">
                {title}
              </h2>
            ) : (
              <span />
            )}
            {!hideCloseButton && !disableDismiss && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-app)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        {/* Scrollable body with safe-area bottom padding */}
        <div
          className="overflow-y-auto px-5 py-4 md:p-6"
          style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ResponsiveDialog;
