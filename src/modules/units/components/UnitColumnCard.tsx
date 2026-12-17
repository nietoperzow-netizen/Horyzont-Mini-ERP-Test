import { ChevronRight, Pencil, Trash2, User } from 'lucide-react';
import type { OrgUnitNode, ResourceItem } from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import type { UnitBalanceSummary } from '../unitBalanceService';

interface UnitColumnCardProps {
  unit: OrgUnitNode;
  selected: boolean;
  childCount: number;
  subtreeResourceCount: number;
  directResources: ResourceItem[];
  balance?: UnitBalanceSummary;
  onSelect: () => void;
  onEdit: (unit: OrgUnitNode) => void;
  onDelete: (unit: OrgUnitNode) => void;
}

function getBalanceToneColor(percent: number): string {
  if (percent >= 80) return 'var(--status-clear)';
  if (percent >= 40) return 'var(--status-warning)';
  return 'var(--status-blocked)';
}

export function UnitColumnCard({
  unit,
  selected,
  childCount,
  subtreeResourceCount,
  directResources,
  balance,
  onSelect,
  onEdit,
  onDelete,
}: UnitColumnCardProps) {
  const { t } = useI18n();
  const isLeaf = unit.echelon === 'role_slot';

  return (
    <div
      className="hz-card flex flex-col gap-2 p-3 transition-colors"
      style={{
        borderColor: selected ? 'var(--border-strong)' : 'var(--border-subtle)',
        backgroundColor: selected ? 'var(--surface-hover)' : 'var(--surface-primary)',
        boxShadow: selected ? 'var(--ring-card)' : undefined,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onSelect}
          className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left"
          aria-pressed={selected}
        >
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span
              className="text-[13px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {unit.name}
            </span>
            {unit.callsign ? (
              <span
                className="font-mono-tabular text-[11px] font-medium"
                style={{ color: 'var(--accent-cyan)' }}
              >
                {unit.callsign}
              </span>
            ) : null}
          </div>

          <div
            className="font-mono-tabular mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px]"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>{unit.id}</span>
            <span style={{ color: 'var(--text-subtle)' }}>·</span>
            <span>{t(`units.presets.${unit.rolePreset}`)}</span>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            className="hz-btn hz-btn-icon"
            style={{ width: '30px', minWidth: '30px', height: '30px' }}
            onClick={() => onEdit(unit)}
            title={t('app.edit')}
            aria-label={`${t('app.edit')} ${unit.name}`}
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            className="hz-btn hz-btn-icon hz-btn-danger"
            style={{ width: '30px', minWidth: '30px', height: '30px' }}
            onClick={() => onDelete(unit)}
            title={t('app.delete')}
            aria-label={`${t('app.delete')} ${unit.name}`}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {unit.personnelName ? (
        <div
          className="flex items-center gap-1.5 text-[11px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <User size={12} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
          <span className="truncate">{unit.personnelName}</span>
        </div>
      ) : null}

      {directResources.length > 0 ? (
        <div
          className="flex flex-col gap-0.5 pt-1.5 text-[11px]"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          {directResources.map((res) => (
            <div
              key={res.id}
              className="flex items-baseline justify-between gap-2 truncate"
            >
              <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                {res.name}
              </span>
              <span
                className="font-mono-tabular shrink-0 text-[10px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {res.id}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {!isLeaf && balance && (balance.totalSlots > 0 || balance.requiredEquipmentTotal > 0) ? (
        <div
          className="font-mono-tabular flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1.5 text-[10px]"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          {balance.totalSlots > 0 ? (
            <span style={{ color: getBalanceToneColor(balance.personnelPercent) }}>
              {t('units.balance.slotsShort', {
                filled: balance.filledSlots,
                total: balance.totalSlots,
              })}
            </span>
          ) : null}
          {balance.totalSlots > 0 && balance.requiredEquipmentTotal > 0 ? (
            <span style={{ color: 'var(--text-subtle)' }}>·</span>
          ) : null}
          {balance.requiredEquipmentTotal > 0 ? (
            <span style={{ color: getBalanceToneColor(balance.equipmentPercent) }}>
              {t('units.balance.equipmentShort', {
                assigned: balance.assignedMatchingEquipmentTotal,
                required: balance.requiredEquipmentTotal,
              })}
            </span>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={onSelect}
        className="flex w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent pt-1.5 p-0 text-left text-[11px]"
        style={{
          borderTop: '1px solid var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="font-mono-tabular flex flex-wrap items-center gap-1.5">
          {!isLeaf ? (
            <>
              <span>{t('units.childrenCount', { count: childCount })}</span>
              <span style={{ color: 'var(--text-subtle)' }}>·</span>
            </>
          ) : null}
          <span>{t('units.resourcesCount', { count: subtreeResourceCount })}</span>
        </div>
        {!isLeaf ? (
          <ChevronRight
            size={14}
            style={{
              color: selected ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          />
        ) : null}
      </button>
    </div>
  );
}
