import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import type {
  CategoryDefinition,
  OperationalStatus,
  OrgUnitNode,
  ResourceItem,
  SortDirection,
  SortField,
  TechnicalCondition,
} from '../../../contracts/erp';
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
} from '../resourceService';

interface ResourceTableProps {
  resources: ResourceItem[];
  categories: CategoryDefinition[];
  units: OrgUnitNode[];
  resourceUnitLookup: Map<string, ResourceUnitAssignmentInfo[]>;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
  onEdit: (resource: ResourceItem) => void;
  onDelete: (resource: ResourceItem) => void;
  onQuickPatch: (
    resource: ResourceItem,
    patch: Partial<Pick<ResourceItem, 'quantity' | 'condition' | 'status'>>,
  ) => void;
  onAssignUnit: (resourceId: string, unitId: string | null) => void;
}

const CONDITIONS: TechnicalCondition[] = ['operational', 'new', 'service_needed', 'damaged'];
const STATUSES: OperationalStatus[] = [
  'available',
  'in_use',
  'reserve',
  'maintenance',
  'decommissioned',
];

function toneColor(tone: 'clear' | 'warning' | 'blocked'): string {
  if (tone === 'clear') return 'var(--status-clear)';
  if (tone === 'warning') return 'var(--status-warning)';
  return 'var(--status-blocked)';
}

export function ResourceTable({
  resources,
  categories,
  units,
  resourceUnitLookup,
  sortField,
  sortDirection,
  onSort,
  onEdit,
  onDelete,
  onQuickPatch,
  onAssignUnit,
}: ResourceTableProps) {
  const { t } = useI18n();
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const unitOptions = buildIndentedUnitOptions(units);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />;
  };

  return (
    <div
      className="flex flex-col overflow-hidden"
      style={{
        borderRadius: 'var(--radius-control)',
        border: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--surface-primary)',
      }}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead>
            <tr
              style={{
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--canvas-bg)',
                color: 'var(--text-muted)',
              }}
            >
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                {t('resource.id')}
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-semibold uppercase tracking-[0.04em]"
                  style={{ color: 'inherit' }}
                  onClick={() => onSort('name')}
                >
                  <span>{t('resource.name')}</span>
                  {renderSortIcon('name')}
                </button>
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-semibold uppercase tracking-[0.04em]"
                  style={{ color: 'inherit' }}
                  onClick={() => onSort('category')}
                >
                  <span>{t('resource.category')}</span>
                  {renderSortIcon('category')}
                </button>
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                {t('resource.assignedUnitCol')}
              </th>
              <th className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center justify-end gap-1 border-0 bg-transparent p-0 font-semibold uppercase tracking-[0.04em]"
                  style={{ color: 'inherit' }}
                  onClick={() => onSort('quantity')}
                >
                  <span>{t('resource.quantity')}</span>
                  {renderSortIcon('quantity')}
                </button>
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                {t('resource.condition')}
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-semibold uppercase tracking-[0.04em]"
                  style={{ color: 'inherit' }}
                  onClick={() => onSort('status')}
                >
                  <span>{t('resource.status')}</span>
                  {renderSortIcon('status')}
                </button>
              </th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                {t('resource.parameters')}
              </th>
              <th className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap">
                {t('resource.actions')}
              </th>
            </tr>
          </thead>

          <tbody>
            {resources.map((resource) => {
              const category = categoryMap.get(resource.categoryId);
              const categoryName = getCategoryDisplayName(category, t);
              const primaryPercent = resource.parameters.find((p) => p.type === 'percent');
              const secondaryScalar = resource.parameters.find((p) => p.type !== 'percent');
              const conditionColor = toneColor(getConditionSemanticTone(resource.condition));
              const statusColor = toneColor(getStatusSemanticTone(resource.status));
              const assignments = resourceUnitLookup.get(resource.id) ?? [];
              const primaryUnitId = assignments[0]?.unitId ?? '';
              const kitSummary =
                resource.kitComponents && resource.kitComponents.length > 0
                  ? getKitCompleteness(resource.kitComponents)
                  : null;

              return (
                <tr
                  key={resource.id}
                  className="transition-colors hover:bg-[var(--surface-hover)]"
                  style={{ borderBottom: '1px solid var(--border-subtle)' }}
                >
                  <td
                    className="font-mono-tabular px-3 py-2 align-middle text-[11px] whitespace-nowrap"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {resource.id}
                  </td>

                  <td className="max-w-[220px] px-3 py-2 align-middle">
                    <div
                      className="truncate font-medium"
                      style={{ color: 'var(--text-primary)' }}
                      title={resource.name}
                    >
                      {resource.name}
                    </div>
                    {resource.resourceType ? (
                      <div
                        className="truncate text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                        title={resource.resourceType}
                      >
                        {resource.resourceType}
                      </div>
                    ) : null}
                  </td>

                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5 text-[11px]">
                      <CategoryIcon icon={category?.icon ?? 'package'} size={14} />
                      <span style={{ color: 'var(--text-secondary)' }}>{categoryName}</span>
                    </div>
                  </td>

                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <select
                      value={primaryUnitId}
                      aria-label={`${t('resource.assignedUnitCol')} ${resource.name}`}
                      onChange={(e) =>
                        onAssignUnit(resource.id, e.target.value || null)
                      }
                      className="hz-select max-w-[190px] min-w-[140px] px-2 py-1 text-[11px]"
                      style={{
                        minHeight: '30px',
                        color: primaryUnitId ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      <option value="">{t('resource.unassignedUnit')}</option>
                      {unitOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-3 py-2 text-right align-middle whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <input
                        type="number"
                        min={0}
                        step={resource.trackingMode === 'individual' ? 1 : 'any'}
                        value={resource.quantity}
                        aria-label={`${t('resource.quantity')} ${resource.name}`}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isNaN(val) && val >= 0) {
                            onQuickPatch(resource, { quantity: val });
                          }
                        }}
                        className="hz-input font-mono-tabular w-[70px] px-1.5 py-1 text-right text-[12px]"
                        style={{ minHeight: '30px' }}
                      />
                      <span
                        className="font-mono-tabular text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {resource.unit}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <select
                      value={resource.condition}
                      aria-label={`${t('resource.condition')} ${resource.name}`}
                      onChange={(e) =>
                        onQuickPatch(resource, {
                          condition: e.target.value as TechnicalCondition,
                        })
                      }
                      className="hz-select min-w-[128px] px-2 py-1 text-[11px] font-medium"
                      style={{ minHeight: '30px', color: conditionColor }}
                    >
                      {CONDITIONS.map((c) => (
                        <option key={c} value={c} style={{ color: 'var(--text-primary)' }}>
                          {t(`conditions.${c}`)}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <select
                      value={resource.status}
                      aria-label={`${t('resource.status')} ${resource.name}`}
                      onChange={(e) =>
                        onQuickPatch(resource, {
                          status: e.target.value as OperationalStatus,
                        })
                      }
                      className="hz-select min-w-[116px] px-2 py-1 text-[11px] font-medium"
                      style={{ minHeight: '30px', color: statusColor }}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s} style={{ color: 'var(--text-primary)' }}>
                          {t(`statuses.${s}`)}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="min-w-[160px] px-3 py-2 align-middle">
                    <div className="flex flex-col gap-1">
                      {primaryPercent ? (
                        <ProgressBar
                          compact
                          label={getParameterDisplayLabel(primaryPercent, t)}
                          value={Number(primaryPercent.value) || 0}
                        />
                      ) : secondaryScalar ? (
                        <div className="flex items-baseline gap-1.5 text-[11px]">
                          <span style={{ color: 'var(--text-muted)' }}>
                            {getParameterDisplayLabel(secondaryScalar, t)}:
                          </span>
                          <span
                            className="font-mono-tabular font-medium"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {secondaryScalar.value || '—'}
                            {secondaryScalar.unit ? ` ${secondaryScalar.unit}` : ''}
                          </span>
                        </div>
                      ) : null}

                      {kitSummary ? (
                        <div
                          className="font-mono-tabular text-[10px]"
                          style={{
                            color:
                              kitSummary.actual >= kitSummary.required
                                ? 'var(--status-clear)'
                                : 'var(--status-warning)',
                          }}
                        >
                          {t('resource.kitTableSummary', {
                            actual: kitSummary.actual,
                            required: kitSummary.required,
                          })}
                        </div>
                      ) : !primaryPercent && !secondaryScalar ? (
                        <span className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                          —
                        </span>
                      ) : null}
                    </div>
                  </td>

                  <td className="px-3 py-2 text-right align-middle whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        className="px-3 py-2 text-[11px]"
        style={{
          borderTop: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--canvas-bg)',
          color: 'var(--text-muted)',
        }}
      >
        {t('resource.quickEditHint')}
      </div>
    </div>
  );
}

export function buildIndentedUnitOptions(
  units: OrgUnitNode[],
): { id: string; label: string }[] {
  const byParent = new Map<string | null, OrgUnitNode[]>();
  for (const unit of units) {
    const list = byParent.get(unit.parentId) ?? [];
    list.push(unit);
    byParent.set(unit.parentId, list);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  }

  const options: { id: string; label: string }[] = [];
  const walk = (parentId: string | null, depth: number) => {
    const children = byParent.get(parentId) ?? [];
    for (const node of children) {
      const prefix = depth === 0 ? '' : `${'— '.repeat(depth)}`;
      options.push({
        id: node.id,
        label: `${prefix}${node.name}${node.callsign ? ` [${node.callsign}]` : ''}`,
      });
      walk(node.id, depth + 1);
    }
  };
  walk(null, 0);
  return options;
}
