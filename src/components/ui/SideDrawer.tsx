import React, { useEffect } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { useI18n } from '../../lib/i18n';

interface SideDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function SideDrawer({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: SideDrawerProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.28)', backdropFilter: 'blur(1px)' }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        className="flex h-full w-full max-w-[460px] flex-col"
        style={{
          backgroundColor: 'var(--surface-primary)',
          borderLeft: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-popover)',
        }}
      >
        <div
          className="flex items-center justify-between gap-3 px-4 py-3"
          style={{
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--canvas-bg)',
          }}
        >
          <div className="min-w-0">
            <h2
              className="font-display m-0 truncate text-[13px] font-semibold uppercase tracking-[0.04em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </h2>
            {subtitle ? (
              <p
                className="font-mono-tabular m-0 mt-0.5 truncate text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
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
            <ChevronRight size={16} className="hidden md:block" />
            <X size={16} className="md:hidden" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">{children}</div>

        {footer ? (
          <div
            className="flex items-center justify-end gap-2 px-4 py-3"
            style={{
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--canvas-bg)',
            }}
          >
            {footer}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
