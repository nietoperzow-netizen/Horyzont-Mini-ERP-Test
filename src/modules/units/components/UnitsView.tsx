import { useEffect, useMemo, useState } from 'react';
import { Columns3, Layers, LayoutPanelTop, Plus, RotateCcw } from 'lucide-react';
import type {
  CategoryDefinition,
  OrgUnitDraft,
  OrgUnitNode,
  ResourceItem,
  UnitEchelon,
  UnitsLayoutMode,
  UnitTemplateDefinition,
  UnitTemplateDraft,
} from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { computeUnitBalance } from '../unitBalanceService';
import { getChildrenForUnit, unitService } from '../unitService';
import { DeleteUnitModal } from './DeleteUnitModal';
import { UnitColumnCard } from './UnitColumnCard';
import { UnitEditorModal } from './UnitEditorModal';
import { UnitTemplateManagerView } from './UnitTemplateManagerView';

interface UnitsViewProps {
  units: OrgUnitNode[];
  resources: ResourceItem[];
  categories: CategoryDefinition[];
  unitTemplates: UnitTemplateDefinition[];
  layoutMode: UnitsLayoutMode;
  onLayoutModeChange: (mode: UnitsLayoutMode) => void;
  onSaveUnit: (draft: OrgUnitDraft, existing: OrgUnitNode | null) => Promise<OrgUnitNode>;
  onExpandTemplate: (options: {
    template: UnitTemplateDefinition;
    parentId: string | null;
    startOrder: number;
    rootName?: string;
    callsignPrefix?: string;
  }) => Promise<OrgUnitNode>;
  onDeleteUnit: (unit: OrgUnitNode) => Promise<void>;
  onSeedLightInfantry: () => Promise<void>;
  onSaveUnitTemplate: (
    draft: UnitTemplateDraft,
    existing: UnitTemplateDefinition | null,
  ) => Promise<UnitTemplateDefinition>;
  onDeleteUnitTemplate: (template: UnitTemplateDefinition) => Promise<void>;
  onBackdropBlocked: () => void;
}

export function UnitsView({
  units,
  resources,
  categories,
  unitTemplates,
  layoutMode,
  onLayoutModeChange,
  onSaveUnit,
  onExpandTemplate,
  onDeleteUnit,
  onSeedLightInfantry,
  onSaveUnitTemplate,
  onDeleteUnitTemplate,
  onBackdropBlocked,
}: UnitsViewProps) {
  const { t } = useI18n();

  const companies = useMemo(
    () => getChildrenForUnit(units, null, 'company'),
    [units],
  );

  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(
    companies[0]?.id ?? null,
  );
  const [selectedPlatoonId, setSelectedPlatoonId] = useState<string | null>(null);
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [mobileLevel, setMobileLevel] = useState<UnitEchelon>('company');
  const [templateManagerOpen, setTemplateManagerOpen] = useState(false);

  const [editorState, setEditorState] = useState<{
    open: boolean;
    editingUnit: OrgUnitNode | null;
    echelon: UnitEchelon;
    parentId: string | null;
    nextOrder: number;
  }>({
    open: false,
    editingUnit: null,
    echelon: 'company',
    parentId: null,
    nextOrder: 1,
  });

  const [deletingUnit, setDeletingUnit] = useState<OrgUnitNode | null>(null);

  const resourceMap = useMemo(
    () => new Map(resources.map((r) => [r.id, r])),
    [resources],
  );

  useEffect(() => {
    if (companies.length === 0) {
      setSelectedCompanyId(null);
      setSelectedPlatoonId(null);
      setSelectedSquadId(null);
      setSelectedRoleId(null);
      return;
    }
    const validCompany = companies.find((c) => c.id === selectedCompanyId) ?? companies[0];
    if (validCompany.id !== selectedCompanyId) {
      setSelectedCompanyId(validCompany.id);
    }
  }, [companies, selectedCompanyId]);

  const platoons = useMemo(
    () =>
      selectedCompanyId
        ? getChildrenForUnit(units, selectedCompanyId, 'platoon')
        : [],
    [units, selectedCompanyId],
  );

  useEffect(() => {
    if (platoons.length === 0) {
      setSelectedPlatoonId(null);
      setSelectedSquadId(null);
      setSelectedRoleId(null);
      return;
    }
    const validPlatoon = platoons.find((p) => p.id === selectedPlatoonId) ?? platoons[0];
    if (validPlatoon.id !== selectedPlatoonId) {
      setSelectedPlatoonId(validPlatoon.id);
    }
  }, [platoons, selectedPlatoonId]);

  const squads = useMemo(
    () =>
      selectedPlatoonId
        ? getChildrenForUnit(units, selectedPlatoonId, 'squad')
        : [],
    [units, selectedPlatoonId],
  );

  useEffect(() => {
    if (squads.length === 0) {
      setSelectedSquadId(null);
      setSelectedRoleId(null);
      return;
    }
    const validSquad = squads.find((s) => s.id === selectedSquadId) ?? squads[0];
    if (validSquad.id !== selectedSquadId) {
      setSelectedSquadId(validSquad.id);
    }
  }, [squads, selectedSquadId]);

  const roleSlots = useMemo(
    () =>
      selectedSquadId
        ? getChildrenForUnit(units, selectedSquadId, 'role_slot')
        : [],
    [units, selectedSquadId],
  );

  useEffect(() => {
    if (roleSlots.length === 0) {
      setSelectedRoleId(null);
      return;
    }
    const validRole = roleSlots.find((r) => r.id === selectedRoleId) ?? roleSlots[0];
    if (validRole.id !== selectedRoleId) {
      setSelectedRoleId(validRole.id);
    }
  }, [roleSlots, selectedRoleId]);

  const openCreateModal = (
    echelon: UnitEchelon,
    parentId: string | null,
    siblingCount: number,
  ) => {
    setEditorState({
      open: true,
      editingUnit: null,
      echelon,
      parentId,
      nextOrder: siblingCount + 1,
    });
  };

  const openEditModal = (unit: OrgUnitNode) => {
    setEditorState({
      open: true,
      editingUnit: unit,
      echelon: unit.echelon,
      parentId: unit.parentId,
      nextOrder: unit.order,
    });
  };

  const handleSave = async (draft: OrgUnitDraft, existing: OrgUnitNode | null) => {
    const saved = await onSaveUnit(draft, existing);
    if (saved.echelon === 'company') setSelectedCompanyId(saved.id);
    if (saved.echelon === 'platoon') setSelectedPlatoonId(saved.id);
    if (saved.echelon === 'squad') setSelectedSquadId(saved.id);
    if (saved.echelon === 'role_slot') setSelectedRoleId(saved.id);
  };

  const handleExpandTemplate = async (options: {
    template: UnitTemplateDefinition;
    parentId: string | null;
    startOrder: number;
    rootName?: string;
    callsignPrefix?: string;
  }) => {
    const rootUnit = await onExpandTemplate(options);
    if (rootUnit.echelon === 'platoon') setSelectedPlatoonId(rootUnit.id);
    if (rootUnit.echelon === 'squad') setSelectedSquadId(rootUnit.id);
  };

  const resolveDirectResources = (unit: OrgUnitNode): ResourceItem[] =>
    unit.assignedResourceIds
      .map((id) => resourceMap.get(id))
      .filter((item): item is ResourceItem => Boolean(item));

  const selectedCompany = companies.find((c) => c.id === selectedCompanyId);
  const selectedPlatoon = platoons.find((p) => p.id === selectedPlatoonId);
  const selectedSquad = squads.find((s) => s.id === selectedSquadId);

  const activeBalanceUnit = selectedPlatoon ?? selectedCompany ?? null;
  const activeBalance = useMemo(
    () =>
      activeBalanceUnit
        ? computeUnitBalance(activeBalanceUnit.id, units, resources)
        : null,
    [activeBalanceUnit, units, resources],
  );

  const renderColumn = (
    echelon: UnitEchelon,
    title: string,
    items: OrgUnitNode[],
    selectedId: string | null,
    parentReady: boolean,
    parentId: string | null,
    addLabel: string,
    emptyText: string,
    onSelectItem: (id: string) => void,
    nextMobileLevel?: UnitEchelon,
    horizontalRow = false,
  ) => {
    const isVisibleOnMobile = mobileLevel === echelon;

    return (
      <div
        className={`flex flex-col overflow-hidden ${
          horizontalRow ? '' : 'min-h-[420px]'
        } ${isVisibleOnMobile ? 'flex' : 'hidden lg:flex'}`}
        style={{
          borderRadius: 'var(--radius-control)',
          border: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--surface-inset)',
        }}
      >
        {/* Column Header */}
        <div
          className="flex items-center justify-between gap-2 px-3 py-2.5"
          style={{
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--canvas-bg)',
          }}
        >
          <div className="flex min-w-0 items-baseline gap-2">
            <h2
              className="font-display m-0 truncate text-[12px] font-semibold uppercase tracking-[0.04em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </h2>
            <span
              className="font-mono-tabular text-[10px]"
              style={{ color: 'var(--text-muted)' }}
            >
              {items.length}
            </span>
          </div>
          <button
            type="button"
            className="hz-btn"
            style={{ minHeight: '32px', padding: '0 8px', fontSize: '11px' }}
            disabled={!parentReady}
            onClick={() => openCreateModal(echelon, parentId, items.length)}
            title={addLabel}
          >
            <Plus size={13} />
            <span className="hidden xl:inline">{addLabel}</span>
          </button>
        </div>

        {/* Column Cards List */}
        <div
          className={
            horizontalRow
              ? 'grid grid-cols-1 gap-2.5 p-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'flex flex-1 flex-col gap-2 overflow-y-auto p-2.5'
          }
        >
          {!parentReady ? (
            <div
              className="p-4 text-center text-[12px]"
              style={{ color: 'var(--text-subtle)' }}
            >
              {t('units.selectParentFirst')}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-2.5 p-4 text-center">
              <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                {emptyText}
              </div>
              <button
                type="button"
                className="hz-btn"
                onClick={() => openCreateModal(echelon, parentId, 0)}
              >
                <Plus size={14} />
                <span>{addLabel}</span>
              </button>
            </div>
          ) : (
            items.map((unit) => {
              const childCount = units.filter((u) => u.parentId === unit.id).length;
              const subtreeResourceCount = unitService.collectSubtreeResourceIds(
                unit.id,
                units,
              ).length;
              const balance =
                unit.echelon !== 'role_slot'
                  ? computeUnitBalance(unit.id, units, resources)
                  : undefined;

              return (
                <UnitColumnCard
                  key={unit.id}
                  unit={unit}
                  selected={selectedId === unit.id}
                  childCount={childCount}
                  subtreeResourceCount={subtreeResourceCount}
                  directResources={resolveDirectResources(unit)}
                  balance={balance}
                  onSelect={() => {
                    onSelectItem(unit.id);
                    if (nextMobileLevel) {
                      setMobileLevel(nextMobileLevel);
                    }
                  }}
                  onEdit={openEditModal}
                  onDelete={setDeletingUnit}
                />
              );
            })
          )}
        </div>
      </div>
    );
  };

  if (templateManagerOpen) {
    return (
      <UnitTemplateManagerView
        templates={unitTemplates}
        categories={categories}
        onBack={() => setTemplateManagerOpen(false)}
        onSaveTemplate={onSaveUnitTemplate}
        onDeleteTemplate={onDeleteUnitTemplate}
      />
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 p-4 md:p-5">
      {/* Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-3"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div>
          <h1
            className="font-display m-0 text-[16px] font-semibold tracking-[-0.01em]"
            style={{ color: 'var(--text-primary)' }}
          >
            {t('units.title')}
          </h1>
          <p className="m-0 mt-0.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {t('units.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden lg:block">
            <SegmentedControl<UnitsLayoutMode>
              ariaLabel={t('units.layoutLabel')}
              value={layoutMode}
              onChange={onLayoutModeChange}
              options={[
                {
                  value: 'topRow',
                  label: t('units.layoutTopRow'),
                  icon: <LayoutPanelTop size={14} />,
                },
                {
                  value: 'columns',
                  label: t('units.layoutColumns'),
                  icon: <Columns3 size={14} />,
                },
              ]}
            />
          </div>
          <button
            type="button"
            className="hz-btn"
            onClick={() => setTemplateManagerOpen(true)}
          >
            <Layers size={14} />
            <span>{t('units.templates.manageBtn')}</span>
          </button>
          <button
            type="button"
            className="hz-btn"
            onClick={onSeedLightInfantry}
          >
            <RotateCcw size={14} />
            <span>{t('units.seedLightInfantry')}</span>
          </button>
          <button
            type="button"
            className="hz-btn hz-btn-primary"
            onClick={() => openCreateModal('company', null, companies.length)}
          >
            <Plus size={14} />
            <span>{t('units.addCompany')}</span>
          </button>
        </div>
      </div>

      {/* Active Hierarchy Breadcrumb & Completion Balance Bar */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div
          className="font-mono-tabular flex flex-wrap items-center gap-1.5 px-3 py-2 text-[11px] lg:col-span-5"
          style={{
            borderRadius: 'var(--radius-control)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--surface-primary)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>{selectedCompany ? selectedCompany.name : '—'}</span>
          <span style={{ color: 'var(--text-subtle)' }}>/</span>
          <span>{selectedPlatoon ? selectedPlatoon.name : '—'}</span>
          <span style={{ color: 'var(--text-subtle)' }}>/</span>
          <span>{selectedSquad ? selectedSquad.name : '—'}</span>
        </div>

        {activeBalanceUnit && activeBalance ? (
          <div
            className="flex flex-col gap-2 px-3 py-2 lg:col-span-7"
            style={{
              borderRadius: 'var(--radius-control)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--surface-primary)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="font-display text-[11px] font-semibold uppercase tracking-[0.04em]"
                style={{ color: 'var(--text-primary)' }}
              >
                {t('units.balance.heading', { name: activeBalanceUnit.name })}
              </span>
              <span
                className="font-mono-tabular text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('units.balance.assignedTotal', {
                  count: activeBalance.assignedResourceTotal,
                })}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t('units.balance.personnelLabel')}
                  </span>
                  <span className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                    {activeBalance.filledSlots}/{activeBalance.totalSlots} (
                    {t('units.balance.vacantCount', { count: activeBalance.vacantSlots })})
                  </span>
                </div>
                <ProgressBar compact value={activeBalance.personnelPercent} />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t('units.balance.equipmentLabel')}
                  </span>
                  <span className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                    {activeBalance.requiredEquipmentTotal > 0
                      ? `${activeBalance.assignedMatchingEquipmentTotal}/${activeBalance.requiredEquipmentTotal}`
                      : t('units.balance.noEquipmentTarget')}
                  </span>
                </div>
                <ProgressBar compact value={activeBalance.equipmentPercent} />
              </div>
            </div>

            {activeBalance.shortages.length > 0 || activeBalance.incompleteKits.length > 0 ? (
              <div
                className="font-mono-tabular flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[10px]"
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  color: 'var(--status-warning)',
                }}
              >
                {activeBalance.shortages.map((s) => (
                  <span key={`${s.categoryId}-${s.label}`}>
                    {t('units.balance.shortageItem', {
                      label: s.label,
                      deficit: s.deficit,
                    })}
                  </span>
                ))}
                {activeBalance.incompleteKits.map((k) => (
                  <span key={k.resourceId}>
                    {t('units.balance.incompleteKitItem', {
                      name: k.resourceName,
                      actual: k.actual,
                      required: k.required,
                    })}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Mobile Echelon Switcher */}
      <div className="lg:hidden">
        <SegmentedControl<UnitEchelon>
          fullWidth
          ariaLabel={t('units.title')}
          value={mobileLevel}
          onChange={setMobileLevel}
          options={[
            { value: 'company', label: `1. ${t('units.echelonCompany')}` },
            { value: 'platoon', label: `2. ${t('units.echelonPlatoon')}` },
            { value: 'squad', label: `3. ${t('units.echelonSquad')}` },
            { value: 'role_slot', label: `4. ${t('units.echelonRoleSlot')}` },
          ]}
        />
      </div>

      {/* Organizational Hierarchy: Top Row + 3 Columns OR 4 Columns */}
      {layoutMode === 'topRow' ? (
        <div className="flex flex-col gap-3">
          {renderColumn(
            'company',
            t('units.colCompany'),
            companies,
            selectedCompanyId,
            true,
            null,
            t('units.addCompany'),
            t('units.emptyCompany'),
            (id) => setSelectedCompanyId(id),
            'platoon',
            true,
          )}

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {renderColumn(
              'platoon',
              t('units.colPlatoon'),
              platoons,
              selectedPlatoonId,
              Boolean(selectedCompanyId),
              selectedCompanyId,
              t('units.addPlatoon'),
              t('units.emptyPlatoon'),
              (id) => setSelectedPlatoonId(id),
              'squad',
            )}

            {renderColumn(
              'squad',
              t('units.colSquad'),
              squads,
              selectedSquadId,
              Boolean(selectedPlatoonId),
              selectedPlatoonId,
              t('units.addSquad'),
              t('units.emptySquad'),
              (id) => setSelectedSquadId(id),
              'role_slot',
            )}

            {renderColumn(
              'role_slot',
              t('units.colRoleSlot'),
              roleSlots,
              selectedRoleId,
              Boolean(selectedSquadId),
              selectedSquadId,
              t('units.addRoleSlot'),
              t('units.emptyRoleSlot'),
              (id) => setSelectedRoleId(id),
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
          {renderColumn(
            'company',
            t('units.colCompany'),
            companies,
            selectedCompanyId,
            true,
            null,
            t('units.addCompany'),
            t('units.emptyCompany'),
            (id) => setSelectedCompanyId(id),
            'platoon',
          )}

          {renderColumn(
            'platoon',
            t('units.colPlatoon'),
            platoons,
            selectedPlatoonId,
            Boolean(selectedCompanyId),
            selectedCompanyId,
            t('units.addPlatoon'),
            t('units.emptyPlatoon'),
            (id) => setSelectedPlatoonId(id),
            'squad',
          )}

          {renderColumn(
            'squad',
            t('units.colSquad'),
            squads,
            selectedSquadId,
            Boolean(selectedPlatoonId),
            selectedPlatoonId,
            t('units.addSquad'),
            t('units.emptySquad'),
            (id) => setSelectedSquadId(id),
            'role_slot',
          )}

          {renderColumn(
            'role_slot',
            t('units.colRoleSlot'),
            roleSlots,
            selectedRoleId,
            Boolean(selectedSquadId),
            selectedSquadId,
            t('units.addRoleSlot'),
            t('units.emptyRoleSlot'),
            (id) => setSelectedRoleId(id),
          )}
        </div>
      )}

      <UnitEditorModal
        open={editorState.open}
        editingUnit={editorState.editingUnit}
        targetEchelon={editorState.echelon}
        targetParentId={editorState.parentId}
        nextOrder={editorState.nextOrder}
        resources={resources}
        categories={categories}
        templates={unitTemplates}
        onClose={() => setEditorState((prev) => ({ ...prev, open: false }))}
        onSave={handleSave}
        onExpandTemplate={handleExpandTemplate}
        onBackdropBlocked={onBackdropBlocked}
      />

      <DeleteUnitModal
        unit={deletingUnit}
        descendantCount={
          deletingUnit
            ? unitService.collectDescendantIds(deletingUnit.id, units).length
            : 0
        }
        onClose={() => setDeletingUnit(null)}
        onConfirm={onDeleteUnit}
      />
    </section>
  );
}
