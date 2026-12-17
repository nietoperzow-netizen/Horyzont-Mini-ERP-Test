import { getPercentSemanticTone } from '../../modules/resources/resourceService';

interface ProgressBarProps {
  value: number;
  label?: string;
  compact?: boolean;
}

export function ProgressBar({ value, label, compact = false }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const tone = getPercentSemanticTone(clamped);

  const barColor =
    tone === 'clear'
      ? 'var(--status-clear)'
      : tone === 'warning'
        ? 'var(--status-warning)'
        : 'var(--status-blocked)';

  return (
    <div className="flex flex-col gap-1">
      {label ? (
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
            {label}
          </span>
          <span
            className="font-mono-tabular font-medium"
            style={{ color: barColor }}
          >
            {clamped}%
          </span>
        </div>
      ) : null}
      <div
        className="w-full overflow-hidden"
        style={{
          height: compact ? '4px' : '6px',
          borderRadius: '3px',
          backgroundColor: 'var(--surface-inset)',
          border: '1px solid var(--border-subtle)',
        }}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          style={{
            width: `${clamped}%`,
            height: '100%',
            backgroundColor: barColor,
            transition: 'width 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>
    </div>
  );
}
