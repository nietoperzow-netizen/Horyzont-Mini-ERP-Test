import React from 'react';
import { AlertTriangle, Check, Info, OctagonAlert } from 'lucide-react';

export type NoticeVariant = 'info' | 'success' | 'warning' | 'danger';

interface StatusNoticeProps {
  variant?: NoticeVariant;
  children: React.ReactNode;
}

export function StatusNotice({ variant = 'info', children }: StatusNoticeProps) {
  const icon = (() => {
    switch (variant) {
      case 'success':
        return <Check size={16} className="mt-0.5 shrink-0" />;
      case 'warning':
        return <AlertTriangle size={16} className="mt-0.5 shrink-0" />;
      case 'danger':
        return <OctagonAlert size={16} className="mt-0.5 shrink-0" />;
      case 'info':
      default:
        return <Info size={16} className="mt-0.5 shrink-0" />;
    }
  })();

  return (
    <div className={`hz-notice hz-notice-${variant}`}>
      {icon}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
