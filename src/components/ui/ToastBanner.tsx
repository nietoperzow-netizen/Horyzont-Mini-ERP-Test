interface ToastBannerProps {
  message: string | null;
}

export function ToastBanner({ message }: ToastBannerProps) {
  if (!message) return null;

  return (
    <div
      className="font-mono-tabular fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 px-3.5 py-2 text-[11px]"
      style={{
        borderRadius: 'var(--radius-control)',
        border: '1px solid var(--border-strong)',
        backgroundColor: 'var(--accent-primary)',
        color: 'var(--accent-primary-fg)',
        boxShadow: 'var(--shadow-popover)',
      }}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
