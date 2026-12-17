import { Minus, Pencil, Plus, Shield, Trash2 } from 'lucide-react';
import type { CategoryDefinition, ResourceItem } from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { CategoryIcon } from '../../../components/ui/CategoryIcon';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { getCategoryDisplayName } from '../../categories/categoryService';
import type { ResourceUnitAssignmentInfo } from '../../units/unitService';
import {
  getConditionSemanticTone,
  getKitCompleteness,
  getParameterDisplayLabel,
  getStatusSemanticTone,
  type SemanticTone,
} from '../resourceService';

interface ResourceCardProps {
  resource: ResourceItem;
  category: CategoryDefinition | undefined;
  unitAssignments?: ResourceUnitAssignmentInfo[];
  onEdit: (resource: ResourceItem) => void;
  onDelete: (resource: ResourceItem) => void;
  onQuickPatch: (
    resource: ResourceItem,
    patch: Partial<Pick<ResourceItem, 'quantity' | 'condition' | 'status'>>,
  ) => void;
}

function toneToColor(tone: SemanticTone): string {
  switch (tone) {
    case 'clear':
      return 'var(--status-clear)';
    case 'warning':
      return 'var(--status-warning)';
    case 'blocked':
      return 'var(--status-blocked)';
  }
}

export function ResourceCard({
  resource,
  category,
  unitAssignments = [],
  onEdit,
  onDelete,
  onQuickPatch,
}: ResourceCardProps) {
  const { t } = useI18n();
  const categoryName = getCategoryDisplayName(category, t);
  const percentParams = resource.parameters.filter((p) => p.type === 'percent');
  const scalarParams = resource.parameters.filter((p) => p.type !== 'percent');
  const hasKit = Boolean(resource.kitComponents && resource.kitComponents.length > 0);
  const kitSummary = hasKit ? getKitCompleteness(resource.kitComponents) : null;

  const statusColor = toneToColor(getStatusSemanticTone(resource.status));
  const conditionColor = toneToColor(getConditionSemanticTone(resource.condition));
  const primaryAssignment = unitAssignments[0];

  return (
    <article
      className="hz-card flex flex-col justify-between gap-3 p-3.5 transition-colors"
      aria-label={`${resource.name} (${resource.id})`}
    >
      <div className="flex flex-col gap-2">
        {/* Card Header: Category icon, Name, Persistent ID, Actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            <div
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center"
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
                color: 'var(--text-primary)',
              }}
            >
              <CategoryIcon icon={category?.icon ?? 'package'} size={16} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h3
                  className="m-0 truncate text-[13px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {resource.name}
                </h3>
                <span
                  className="font-mono-tabular text-[11px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {resource.id}
                </span>
              </div>
              <div
                className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>{categoryName}</span>
                {resource.resourceType ? (
                  <>
                    <span style={{ color: 'var(--text-subtle)' }}>·</span>
                    <span className="truncate">{resource.resourceType}</span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="hz-btn hz-btn-icon"
              onClick={() => onEdit(resource)}
              title={t('app.edit')}
              aria-label={`${t('app.edit')} ${resource.name}`}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="hz-btn hz-btn-icon hz-btn-danger"
              onClick={() => onDelete(resource)}
              title={t('app.delete')}
              aria-label={`${t('app.delete')} ${resource.name}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Assigned Organizational Unit Line */}
        <div
          className="flex items-center gap-1.5 text-[11px]"
          style={{
            color: primaryAssignment ? 'var(--text-secondary)' : 'var(--text-subtle)',
          }}
          title={
            unitAssignments.length > 0
              ? unitAssignments.map((a) => a.pathLabel).join(' | ')
              : t('resource.unassignedUnit')
          }
        >
          <Shield size={12} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
          <span className="truncate">
            {primaryAssignment ? primaryAssignment.pathLabel : t('resource.unassignedUnit')}
          </span>
        </div>

        {/* Clean Unboxed Status + Condition + Quantity Row */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2"
          style={{
            borderRadius: '4px',
            backgroundColor: 'var(--surface-inset)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-medium" style={{ color: statusColor }}>
              {t(`statuses.${resource.status}`)}
            </span>
            <span style={{ color: 'var(--text-subtle)' }}>/</span>
            <span style={{ color: conditionColor }}>
              {t(`conditions.${resource.condition}`)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {resource.trackingMode === 'quantity' ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="hz-btn flex h-7 min-h-[28px] w-7 min-w-[28px] items-center justify-center p-0 md:h-7 md:min-h-[28px]"
                  onClick={() =>
                    onQuickPatch(resource, { quantity: Math.max(0, resource.quantity - 1) })
                  }
                  disabled={resource.quantity <= 0}
                  title={t('resource.decrement')}
                  aria-label={t('resource.decrement')}
                >
                  <Minus size={12} />
                </button>
                <span
                  className="font-mono-tabular min-w-[54px] text-center text-[12px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {resource.quantity} {resource.unit}
                </span>
                <button
                  type="button"
                  className="hz-btn flex h-7 min-h-[28px] w-7 min-w-[28px] items-center justify-center p-0 md:h-7 md:min-h-[28px]"
                  onClick={() => onQuickPatch(resource, { quantity: resource.quantity + 1 })}
                  title={t('resource.increment')}
                  aria-label={t('resource.increment')}
                >
                  <Plus size={12} />
                </button>
              </div>
            ) : (
              <span
                className="font-mono-tabular text-[12px] font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                {resource.quantity} {resource.unit}
              </span>
            )}
          </div>
        </div>

        {/* Percentage Parameter Bars (Fuel, Battery, Readiness) */}
        {percentParams.length > 0 ? (
          <div className="flex flex-col gap-2 pt-0.5">
            {percentParams.map((param) => (
              <ProgressBar
                key={param.key}
                label={getParameterDisplayLabel(param, t)}
                value={Number(param.value) || 0}
              />
            ))}
          </div>
        ) : null}

        {/* UAV / Hardware Kit Completeness Breakdown */}
        {hasKit && kitSummary && resource.kitComponents ? (
          <div
            className="flex flex-col gap-1.5 pt-2"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t('resource.kitCompleteness')}
              </span>
              <span
                className="font-mono-tabular font-semibold"
                style={{
                  color:
                    kitSummary.actual >= kitSummary.required
                      ? 'var(--status-clear)'
                      : 'var(--status-warning)',
                }}
              >
                {kitSummary.actual}/{kitSummary.required} ({kitSummary.percent}%)
              </span>
            </div>
            <ProgressBar compact value={kitSummary.percent} />
            <div className="flex flex-col gap-0.5 pt-0.5 text-[10px]">
              {resource.kitComponents.map((comp) => {
                const deficit = comp.actualQty < comp.requiredQty || comp.condition === 'damaged';
                return (
                  <div
                    key={comp.id}
                    className="flex items-baseline justify-between gap-2 truncate"
                  >
                    <span
                      className="truncate"
                      style={{
                        color: deficit ? 'var(--status-warning)' : 'var(--text-muted)',
                      }}
                    >
                      {comp.name}
                    </span>
                    <span
                      className="font-mono-tabular shrink-0"
                      style={{
                        color: deficit ? 'var(--status-warning)' : 'var(--text-primary)',
                      }}
                    >
                      {comp.actualQty}/{comp.requiredQty} {comp.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Scalar & Custom Parameters Grid */}
        {scalarParams.length > 0 ? (
          <div
            className="grid grid-cols-2 gap-x-3 gap-y-1 pt-2 text-[11px]"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            {scalarParams.map((param) => (
              <div
                key={param.key}
                className="flex items-baseline justify-between gap-2 truncate"
              >
                <span className="truncate" style={{ color: 'var(--text-muted)' }}>
                  {getParameterDisplayLabel(param, t)}
                </span>
                <span
                  className="font-mono-tabular shrink-0 font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {param.value !== '' ? param.value : '—'}
                  {param.unit ? ` ${param.unit}` : ''}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {resource.notes ? (
        <div
          className="truncate pt-1.5 text-[11px]"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
          title={resource.notes}
        >
          {resource.notes}
        </div>
      ) : null}
    </article>
  );
}
