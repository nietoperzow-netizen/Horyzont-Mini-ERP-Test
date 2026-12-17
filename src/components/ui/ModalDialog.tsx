import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { APP_NAME, APP_VERSION, BUILD_DATE } from '../../lib/version';

interface ModalDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  disableBackdropClose?: boolean;
  onBackdropBlocked?: () => void;
  onClose: () => void;
  footerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function ModalDialog({
  open,
  title,
  subtitle,
  maxWidthClass = 'max-w-[540px]',
  disableBackdropClose = false,
  onBackdropBlocked,
  onClose,
  footerActions,
  children,
}: ModalDialogProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (disableBackdropClose) {
          onBackdropBlocked?.();
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, disableBackdropClose, onBackdropBlocked, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(2px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (disableBackdropClose) {
            onBackdropBlocked?.();
            return;
          }
          onClose();
        }
      }}
    >
      <div
        className={`w-full ${maxWidthClass} flex flex-col overflow-hidden`}
        style={{
          maxHeight: '92vh',
          borderRadius: 'var(--radius-control)',
          border: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--surface-elevated)',
          boxShadow: 'var(--shadow-popover)',
        }}
      >
        <div
          className="flex items-start justify-between gap-3 px-4 py-3"
          style={{
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--canvas-bg)',
          }}
        >
          <div className="min-w-0">
            <h2
              className="font-display m-0 truncate text-[13px] font-semibold uppercase tracking-[0.05em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="m-0 mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="hz-btn hz-btn-icon"
            onClick={onClose}
            aria-label={t('app.close')}
            title={t('app.close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-4">
          {children}
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--canvas-bg)',
          }}
        >
          <span
            className="font-mono-tabular text-[10px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {APP_NAME} · v{APP_VERSION} · {BUILD_DATE}
          </span>
          {footerActions ? (
            <div className="flex items-center gap-2">{footerActions}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
