import { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, Search, Trash2 } from 'lucide-react';
import type {
  CategoryDefinition,
  EquipmentRequirement,
  OrgUnitDraft,
  OrgUnitNode,
  ResourceItem,
  UnitEchelon,
  UnitRolePresetKey,
  UnitTemplateDefinition,
} from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { ModalDialog } from '../../../components/ui/ModalDialog';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { StatusNotice } from '../../../components/ui/StatusNotice';
import { getCategoryDisplayName } from '../../categories/categoryService';
import { ECHELON_PRESETS, unitService } from '../unitService';
import {
  countTemplateNodes,
  getTemplateDescription,
  getTemplateDisplayName,
} from '../unitTemplateService';

type CreateMode = 'single' | 'template';

interface UnitEditorModalProps {
  open: boolean;
  editingUnit: OrgUnitNode | null;
  targetEchelon: UnitEchelon;
  targetParentId: string | null;
  nextOrder: number;
  resources: ResourceItem[];
  categories: CategoryDefinition[];
  templates: UnitTemplateDefinition[];
  onClose: () => void;
  onSave: (draft: OrgUnitDraft, existing: OrgUnitNode | null) => Promise<void>;
  onExpandTemplate: (options: {
    template: UnitTemplateDefinition;
    parentId: string | null;
    startOrder: number;
    rootName?: string;
    callsignPrefix?: string;
  }) => Promise<void>;
  onBackdropBlocked: () => void;
}

function createInitialUnitDraft(
  editingUnit: OrgUnitNode | null,
  echelon: UnitEchelon,
  parentId: string | null,
  nextOrder: number,
  t: (key: string) => string,
): OrgUnitDraft {
  if (editingUnit) {
    return {
      id: editingUnit.id,
      parentId: editingUnit.parentId,
      echelon: editingUnit.echelon,
      rolePreset: editingUnit.rolePreset,
      name: editingUnit.name,
      callsign: editingUnit.callsign ?? '',
      personnelName: editingUnit.personnelName ?? '',
      assignedResourceIds: [...editingUnit.assignedResourceIds],
      equipmentRequirements: editingUnit.equipmentRequirements?.map((r) => ({ ...r })) ?? [],
      notes: editingUnit.notes ?? '',
      order: editingUnit.order,
    };
  }

  const defaultPreset = ECHELON_PRESETS[echelon][0] ?? 'custom';
  return {
    parentId,
    echelon,
    rolePreset: defaultPreset,
    name: defaultPreset === 'custom' ? '' : t(`units.presets.${defaultPreset}`),
    callsign: '',
    personnelName: '',
    assignedResourceIds: [],
    equipmentRequirements: [],
    notes: '',
    order: nextOrder,
  };
}

export function UnitEditorModal({
  open,
  editingUnit,
  targetEchelon,
  targetParentId,
  nextOrder,
  resources,
  categories,
  templates,
  onClose,
  onSave,
  onExpandTemplate,
  onBackdropBlocked,
}: UnitEditorModalProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<OrgUnitDraft>(() =>
    createInitialUnitDraft(editingUnit, targetEchelon, targetParentId, nextOrder, t),
  );
  const [createMode, setCreateMode] = useState<CreateMode>('single');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [templateRootName, setTemplateRootName] = useState<string>('');
  const [templateCallsignPrefix, setTemplateCallsignPrefix] = useState<string>('');
  const [resourceQuery, setResourceQuery] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const activeEchelon = editingUnit?.echelon ?? targetEchelon;
  const matchingTemplates = useMemo(
    () =>
      !editingUnit && (activeEchelon === 'platoon' || activeEchelon === 'squad')
        ? templates.filter((tpl) => tpl.rootEchelon === activeEchelon)
        : [],
    [editingUnit, activeEchelon, templates],
  );

  const selectedTemplate = useMemo(
    () => matchingTemplates.find((tpl) => tpl.id === selectedTemplateId) ?? matchingTemplates[0],
    [matchingTemplates, selectedTemplateId],
  );

  useEffect(() => {
    if (open) {
      setDraft(
        createInitialUnitDraft(
          editingUnit,
          targetEchelon,
          targetParentId,
          nextOrder,
          t,
        ),
      );
      setCreateMode(
        !editingUnit &&
          (targetEchelon === 'platoon' || targetEchelon === 'squad') &&
          templates.some((tpl) => tpl.rootEchelon === targetEchelon)
          ? 'template'
          : 'single',
      );
      const firstMatch = templates.find((tpl) => tpl.rootEchelon === targetEchelon);
      setSelectedTemplateId(firstMatch?.id ?? '');
      setTemplateRootName('');
      setTemplateCallsignPrefix('');
      setResourceQuery('');
      setErrors([]);
      setSaving(false);
    }
  }, [open, editingUnit, targetEchelon, targetParentId, nextOrder, templates, t]);

  const availablePresets = ECHELON_PRESETS[activeEchelon];

  const handlePresetChange = (preset: UnitRolePresetKey) => {
    setDraft((prev) => {
      const prevPresetDefault =
        prev.rolePreset === 'custom' ? '' : t(`units.presets.${prev.rolePreset}`);
      const shouldAutoUpdateName =
        !editingUnit &&
        (prev.name.trim() === '' || prev.name.trim() === prevPresetDefault);
      return {
        ...prev,
        rolePreset: preset,
        name:
          shouldAutoUpdateName && preset !== 'custom'
            ? t(`units.presets.${preset}`)
            : prev.name,
      };
    });
  };

  const toggleResource = (resourceId: string) => {
    setDraft((prev) => {
      const exists = prev.assignedResourceIds.includes(resourceId);
      return {
        ...prev,
        assignedResourceIds: exists
          ? prev.assignedResourceIds.filter((id) => id !== resourceId)
          : [...prev.assignedResourceIds, resourceId],
      };
    });
  };

  const handleAddRequirement = () => {
    const defaultCat = categories.find((c) => c.id === 'cat-drones') ?? categories[0];
    const req: EquipmentRequirement = {
      id: `req-${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      label: defaultCat ? getCategoryDisplayName(defaultCat, t) : t('resource.category'),
      categoryId: defaultCat?.id ?? 'cat-drones',
      requiredCount: 1,
    };
    setDraft((prev) => ({
      ...prev,
      equipmentRequirements: [...(prev.equipmentRequirements ?? []), req],
    }));
  };

  const handleUpdateRequirement = (
    index: number,
    patch: Partial<EquipmentRequirement>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      equipmentRequirements: (prev.equipmentRequirements ?? []).map((r, i) =>
        i === index ? { ...r, ...patch } : r,
      ),
    }));
  };

  const handleRemoveRequirement = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      equipmentRequirements: (prev.equipmentRequirements ?? []).filter((_, i) => i !== index),
    }));
  };

  const filteredResources = useMemo(() => {
    const q = resourceQuery.trim().toLowerCase();
    if (!q) return resources;
    return resources.filter((res) => {
      const catName = getCategoryDisplayName(
        categoryMap.get(res.categoryId),
        t,
      ).toLowerCase();
      return (
        res.id.toLowerCase().includes(q) ||
        res.name.toLowerCase().includes(q) ||
        res.resourceType.toLowerCase().includes(q) ||
        catName.includes(q)
      );
    });
  }, [resources, resourceQuery, categoryMap, t]);

  const handleSubmit = async () => {
    if (!editingUnit && createMode === 'template' && selectedTemplate) {
      setErrors([]);
      setSaving(true);
      try {
        await onExpandTemplate({
          template: selectedTemplate,
          parentId: targetParentId,
          startOrder: nextOrder,
          rootName: templateRootName,
          callsignPrefix: templateCallsignPrefix,
        });
        onClose();
      } finally {
        setSaving(false);
      }
      return;
    }

    const validation = unitService.validateDraft(draft);
    if (!validation.valid) {
      setErrors(validation.issues.map((i) => t(i.messageKey)));
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      await onSave(draft, editingUnit);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const echelonLabelKey =
    activeEchelon === 'company'
      ? 'units.echelonCompany'
      : activeEchelon === 'platoon'
        ? 'units.echelonPlatoon'
        : activeEchelon === 'squad'
          ? 'units.echelonSquad'
          : 'units.echelonRoleSlot';

  const templateStats = selectedTemplate
    ? countTemplateNodes(selectedTemplate.rootNode)
    : null;

  return (
    <ModalDialog
      open={open}
      title={editingUnit ? t('units.editTitle') : t('units.createTitle')}
      subtitle={
        editingUnit
          ? t('units.editSubtitle', { id: editingUnit.id })
          : t(echelonLabelKey)
      }
      maxWidthClass="max-w-[900px]"
      disableBackdropClose
      onBackdropBlocked={onBackdropBlocked}
      onClose={onClose}
      footerActions={
        <>
          <button type="button" className="hz-btn" onClick={onClose} disabled={saving}>
            {t('app.cancel')}
          </button>
          <button
            type="button"
            className="hz-btn hz-btn-primary"
            onClick={handleSubmit}
            disabled={saving}
          >
            {editingUnit
              ? t('app.save')
              : createMode === 'template' && selectedTemplate
                ? t('units.templates.expandAction')
                : t('app.create')}
          </button>
        </>
      }
    >
      {errors.length > 0 ? (
        <StatusNotice variant="danger">
          {errors.map((err, i) => (
            <div key={i}>{err}</div>
          ))}
        </StatusNotice>
      ) : null}

      {/* Creation Mode Switcher for Platoons & Squads */}
      {matchingTemplates.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <SegmentedControl<CreateMode>
            fullWidth
            ariaLabel={t('units.templates.modeLabel')}
            value={createMode}
            onChange={setCreateMode}
            options={[
              {
                value: 'template',
                label: t('units.templates.modeTemplate'),
                icon: <Layers size={14} />,
              },
              {
                value: 'single',
                label: t('units.templates.modeSingle'),
              },
            ]}
          />
        </div>
      ) : null}

      {!editingUnit && createMode === 'template' && selectedTemplate ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('units.templates.selectTemplateLabel')}
            </span>
            <select
              className="hz-select"
              value={selectedTemplate.id}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
            >
              {matchingTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {getTemplateDisplayName(tpl, t)}
                </option>
              ))}
            </select>
          </label>

          {getTemplateDescription(selectedTemplate, t) ? (
            <div
              className="px-3 py-2 text-[12px]"
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
                color: 'var(--text-secondary)',
              }}
            >
              {getTemplateDescription(selectedTemplate, t)}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t('units.templates.overrideNameLabel')}
              </span>
              <input
                type="text"
                className="hz-input"
                placeholder={selectedTemplate.rootNode.name}
                value={templateRootName}
                onChange={(e) => setTemplateRootName(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t('units.templates.callsignPrefixLabel')}
              </span>
              <input
                type="text"
                className="hz-input font-mono-tabular"
                placeholder={t('units.templates.callsignPrefixPlaceholder')}
                value={templateCallsignPrefix}
                onChange={(e) => setTemplateCallsignPrefix(e.target.value)}
              />
            </label>
          </div>

          {/* Live Structure Preview */}
          <div
            className="flex flex-col gap-2 p-3"
            style={{
              borderRadius: 'var(--radius-control)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('units.templates.previewHeading')}
              </span>
              {templateStats ? (
                <span
                  className="font-mono-tabular text-[11px]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t('units.templates.statsSummary', {
                    subunits: templateStats.subUnitCount,
                    roles: templateStats.roleSlotCount,
                    equipment: templateStats.equipmentRequirementCount,
                  })}
                </span>
              ) : null}
            </div>

            <div className="flex max-h-[260px] flex-col gap-1.5 overflow-y-auto text-[12px]">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {templateRootName.trim() || selectedTemplate.rootNode.name}
                {templateCallsignPrefix.trim() ? ` (${templateCallsignPrefix.trim()})` : ''}
              </div>
              {selectedTemplate.rootNode.children.map((child) => (
                <div
                  key={child.key}
                  className="ml-3 flex flex-col gap-1 pl-3"
                  style={{ borderLeft: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {child.nameKey ? t(child.nameKey) : child.name}
                    </span>
                    {child.echelon !== 'role_slot' ? (
                      <span
                        className="font-mono-tabular text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {t('units.templates.rolesCount', { count: child.children.length })}
                      </span>
                    ) : null}
                  </div>
                  {child.children.length > 0 ? (
                    <div
                      className="font-mono-tabular text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {child.children
                        .map((r) => (r.nameKey ? t(r.nameKey) : r.name))
                        .join(' · ')}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t('units.rolePresetLabel')}
              </span>
              <select
                className="hz-select"
                value={draft.rolePreset}
                onChange={(e) => handlePresetChange(e.target.value as UnitRolePresetKey)}
              >
                {availablePresets.map((presetKey) => (
                  <option key={presetKey} value={presetKey}>
                    {t(`units.presets.${presetKey}`)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t('units.nameLabel')} *
              </span>
              <input
                type="text"
                className="hz-input"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t('units.callsignLabel')}
              </span>
              <input
                type="text"
                className="hz-input font-mono-tabular"
                value={draft.callsign ?? ''}
                onChange={(e) => setDraft({ ...draft, callsign: e.target.value })}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t('units.personnelLabel')}
              </span>
              <input
                type="text"
                className="hz-input"
                placeholder={t('units.personnelPlaceholder')}
                value={draft.personnelName ?? ''}
                onChange={(e) => setDraft({ ...draft, personnelName: e.target.value })}
              />
            </label>
          </div>

          {/* Equipment Requirements for Balance Calculation */}
          {activeEchelon !== 'role_slot' ? (
            <div
              className="flex flex-col gap-2 pt-3"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t('units.balance.equipmentRequirements')}
                </span>
                <button
                  type="button"
                  className="hz-btn"
                  style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
                  onClick={handleAddRequirement}
                >
                  <Plus size={12} />
                  <span>{t('units.balance.addRequirement')}</span>
                </button>
              </div>
              {(draft.equipmentRequirements ?? []).map((req, idx) => (
                <div
                  key={req.id}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
                >
                  <input
                    type="text"
                    className="hz-input sm:col-span-5"
                    value={req.label}
                    placeholder={t('units.balance.requirementLabelPlaceholder')}
                    onChange={(e) =>
                      handleUpdateRequirement(idx, { label: e.target.value })
                    }
                  />
                  <select
                    className="hz-select sm:col-span-4"
                    value={req.categoryId}
                    onChange={(e) =>
                      handleUpdateRequirement(idx, { categoryId: e.target.value })
                    }
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {getCategoryDisplayName(cat, t)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    className="hz-input font-mono-tabular text-right sm:col-span-2"
                    value={req.requiredCount}
                    onChange={(e) =>
                      handleUpdateRequirement(idx, {
                        requiredCount: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />
                  <button
                    type="button"
                    className="hz-btn hz-btn-icon hz-btn-danger sm:col-span-1"
                    onClick={() => handleRemoveRequirement(idx)}
                    aria-label={t('app.delete')}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {/* Resource Assignment Selector */}
          <div
            className="flex flex-col gap-2 pt-3"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('units.assignedResources')}
              </span>
              <span
                className="font-mono-tabular text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {draft.assignedResourceIds.length}
              </span>
            </div>

            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                className="hz-input pl-9"
                value={resourceQuery}
                onChange={(e) => setResourceQuery(e.target.value)}
                placeholder={t('dashboard.searchPlaceholder')}
              />
            </div>

            <div
              className="flex max-h-[240px] flex-col gap-1 overflow-y-auto p-1.5"
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
              }}
            >
              {filteredResources.length === 0 ? (
                <div
                  className="p-2 text-center text-[11px]"
                  style={{ color: 'var(--text-subtle)' }}
                >
                  {t('units.noAssignedResources')}
                </div>
              ) : (
                filteredResources.map((res) => {
                  const checked = draft.assignedResourceIds.includes(res.id);
                  const catName = getCategoryDisplayName(
                    categoryMap.get(res.categoryId),
                    t,
                  );
                  return (
                    <label
                      key={res.id}
                      className="flex min-h-[36px] cursor-pointer items-center justify-between gap-2 px-2 py-1.5 transition-colors hover:bg-[var(--surface-hover)]"
                      style={{ borderRadius: '4px' }}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleResource(res.id)}
                          className="h-4 w-4 shrink-0 accent-[var(--accent-primary)]"
                        />
                        <span className="truncate text-[12px] font-medium">
                          {res.name}
                        </span>
                        <span
                          className="hidden truncate text-[11px] sm:inline"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          · {catName}
                        </span>
                      </div>
                      <span
                        className="font-mono-tabular shrink-0 text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {res.id} · {res.quantity} {res.unit}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('units.notesLabel')}
            </span>
            <textarea
              rows={2}
              className="hz-textarea"
              value={draft.notes ?? ''}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            />
          </label>
        </>
      )}
    </ModalDialog>
  );
}
