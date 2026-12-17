import { useMemo, useState } from 'react';
import { ArrowLeft, Copy, Layers, Lock, Plus, Trash2 } from 'lucide-react';
import type {
  CategoryDefinition,
  EquipmentRequirement,
  UnitRolePresetKey,
  UnitTemplateDefinition,
  UnitTemplateDraft,
  UnitTemplateNodeSpec,
} from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { StatusNotice } from '../../../components/ui/StatusNotice';
import { getCategoryDisplayName } from '../../categories/categoryService';
import { ECHELON_PRESETS } from '../unitService';
import {
  cloneTemplateNodeSpec,
  countTemplateNodes,
  getTemplateDescription,
  getTemplateDisplayName,
  unitTemplateService,
} from '../unitTemplateService';

interface UnitTemplateManagerViewProps {
  templates: UnitTemplateDefinition[];
  categories: CategoryDefinition[];
  onBack: () => void;
  onSaveTemplate: (
    draft: UnitTemplateDraft,
    existing: UnitTemplateDefinition | null,
  ) => Promise<UnitTemplateDefinition>;
  onDeleteTemplate: (template: UnitTemplateDefinition) => Promise<void>;
}

function createBlankTemplateDraft(
  rootEchelon: 'platoon' | 'squad',
  t: (key: string) => string,
): UnitTemplateDraft {
  const stamp = Date.now().toString(36);
  if (rootEchelon === 'squad') {
    return {
      name: t('units.templates.newSquadTemplateDefault'),
      description: '',
      rootEchelon: 'squad',
      isSystem: false,
      rootNode: {
        key: `sq-${stamp}`,
        echelon: 'squad',
        rolePreset: 'infantry_squad',
        name: t('units.presets.infantry_squad'),
        children: [
          {
            key: `slot-${stamp}-1`,
            echelon: 'role_slot',
            rolePreset: 'squad_leader',
            name: t('units.presets.squad_leader'),
            children: [],
          },
          {
            key: `slot-${stamp}-2`,
            echelon: 'role_slot',
            rolePreset: 'rifleman',
            name: t('units.presets.rifleman'),
            children: [],
          },
        ],
      },
    };
  }

  return {
    name: t('units.templates.newPlatoonTemplateDefault'),
    description: '',
    rootEchelon: 'platoon',
    isSystem: false,
    rootNode: {
      key: `pl-${stamp}`,
      echelon: 'platoon',
      rolePreset: 'infantry_platoon',
      name: t('units.presets.infantry_platoon'),
      children: [
        {
          key: `sq-${stamp}-1`,
          echelon: 'squad',
          rolePreset: 'platoon_hq',
          name: t('units.presets.platoon_hq'),
          callsignSuffix: '0',
          children: [
            {
              key: `slot-${stamp}-1`,
              echelon: 'role_slot',
              rolePreset: 'platoon_leader',
              name: t('units.presets.platoon_leader'),
              children: [],
            },
          ],
        },
      ],
    },
  };
}

function toTemplateDraft(
  tpl: UnitTemplateDefinition,
  t: (key: string) => string,
): UnitTemplateDraft {
  return {
    id: tpl.id,
    name: getTemplateDisplayName(tpl, t),
    nameKey: tpl.nameKey,
    description: getTemplateDescription(tpl, t),
    descriptionKey: tpl.descriptionKey,
    rootEchelon: tpl.rootEchelon,
    isSystem: tpl.isSystem,
    rootNode: cloneTemplateNodeSpec(tpl.rootNode),
  };
}

export function UnitTemplateManagerView({
  templates,
  categories,
  onBack,
  onSaveTemplate,
  onDeleteTemplate,
}: UnitTemplateManagerViewProps) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string | null>(templates[0]?.id ?? null);
  const [editingTarget, setEditingTarget] = useState<UnitTemplateDefinition | null>(
    templates[0] ?? null,
  );
  const [draft, setDraft] = useState<UnitTemplateDraft>(() =>
    templates[0]
      ? toTemplateDraft(templates[0], t)
      : createBlankTemplateDraft('platoon', t),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const handleSelectTemplate = (tpl: UnitTemplateDefinition) => {
    setSelectedId(tpl.id);
    setEditingTarget(tpl);
    setDraft(toTemplateDraft(tpl, t));
    setErrors([]);
  };

  const handleCreateNew = () => {
    setSelectedId(null);
    setEditingTarget(null);
    setDraft(createBlankTemplateDraft('platoon', t));
    setErrors([]);
  };

  const handleCloneTemplate = (source: UnitTemplateDefinition) => {
    const clonedRoot = cloneTemplateNodeSpec(source.rootNode);
    setSelectedId(null);
    setEditingTarget(null);
    setDraft({
      name: `${getTemplateDisplayName(source, t)} (${t('units.templates.copySuffix')})`,
      description: getTemplateDescription(source, t),
      rootEchelon: source.rootEchelon,
      isSystem: false,
      rootNode: clonedRoot,
    });
    setErrors([]);
  };

  const handleRootEchelonChange = (nextEchelon: 'platoon' | 'squad') => {
    if (draft.rootEchelon === nextEchelon) return;
    setDraft((prev) => {
      const fresh = createBlankTemplateDraft(nextEchelon, t);
      return {
        ...prev,
        rootEchelon: nextEchelon,
        rootNode: fresh.rootNode,
      };
    });
  };

  const handleAddSquadToPlatoon = (preset: 'wot12' | 'classic' | 'blank') => {
    const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const makeSlot = (
      rolePreset: UnitRolePresetKey,
      idx: number,
    ): UnitTemplateNodeSpec => ({
      key: `${stamp}-r-${idx}`,
      echelon: 'role_slot',
      rolePreset,
      name: t(`units.presets.${rolePreset}`),
      children: [],
    });

    let newSquad: UnitTemplateNodeSpec;
    if (preset === 'wot12') {
      const wotRoles: UnitRolePresetKey[] = [
        'section_leader',
        'assistant_section_leader',
        'senior_marksman',
        'sharpshooter',
        'mg_gunner',
        'at_grenadier',
        'senior_radiotelephone',
        'radiotelephone',
        'senior_sapper',
        'sapper',
        'senior_medic',
        'combat_medic',
      ];
      newSquad = {
        key: `sq-${stamp}`,
        echelon: 'squad',
        rolePreset: 'wot_section_12',
        name: t('units.presets.wot_section_12'),
        callsignSuffix: String(draft.rootNode.children.length + 1),
        children: wotRoles.map((r, i) => makeSlot(r, i)),
      };
    } else if (preset === 'classic') {
      const infRoles: UnitRolePresetKey[] = [
        'squad_leader',
        'assistant_squad_leader',
        'machine_gunner',
        'ammo_bearer',
        'grenadier',
        'sharpshooter',
        'combat_medic',
        'rifleman',
      ];
      newSquad = {
        key: `sq-${stamp}`,
        echelon: 'squad',
        rolePreset: 'infantry_squad',
        name: t('units.presets.infantry_squad'),
        callsignSuffix: String(draft.rootNode.children.length + 1),
        children: infRoles.map((r, i) => makeSlot(r, i)),
      };
    } else {
      newSquad = {
        key: `sq-${stamp}`,
        echelon: 'squad',
        rolePreset: 'custom',
        name: t('units.echelonSquad'),
        callsignSuffix: String(draft.rootNode.children.length + 1),
        children: [makeSlot('squad_leader', 0)],
      };
    }

    setDraft((prev) => ({
      ...prev,
      rootNode: {
        ...prev.rootNode,
        children: [...prev.rootNode.children, newSquad],
      },
    }));
  };

  const updateSquadSpec = (
    squadIndex: number,
    updater: (sq: UnitTemplateNodeSpec) => UnitTemplateNodeSpec,
  ) => {
    setDraft((prev) => ({
      ...prev,
      rootNode: {
        ...prev.rootNode,
        children: prev.rootNode.children.map((sq, idx) =>
          idx === squadIndex ? updater(sq) : sq,
        ),
      },
    }));
  };

  const removeSquadSpec = (squadIndex: number) => {
    setDraft((prev) => ({
      ...prev,
      rootNode: {
        ...prev.rootNode,
        children: prev.rootNode.children.filter((_, idx) => idx !== squadIndex),
      },
    }));
  };

  const addRoleToTarget = (squadIndex: number | null) => {
    const newRole: UnitTemplateNodeSpec = {
      key: `role-${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      echelon: 'role_slot',
      rolePreset: 'rifleman',
      name: t('units.presets.rifleman'),
      children: [],
    };
    if (squadIndex === null) {
      setDraft((prev) => ({
        ...prev,
        rootNode: {
          ...prev.rootNode,
          children: [...prev.rootNode.children, newRole],
        },
      }));
      return;
    }
    updateSquadSpec(squadIndex, (sq) => ({
      ...sq,
      children: [...sq.children, newRole],
    }));
  };

  const updateRoleInTarget = (
    squadIndex: number | null,
    roleIndex: number,
    patch: Partial<Pick<UnitTemplateNodeSpec, 'rolePreset' | 'name'>>,
  ) => {
    const applyPatch = (role: UnitTemplateNodeSpec): UnitTemplateNodeSpec => ({
      ...role,
      ...patch,
      nameKey: undefined,
    });

    if (squadIndex === null) {
      setDraft((prev) => ({
        ...prev,
        rootNode: {
          ...prev.rootNode,
          children: prev.rootNode.children.map((r, i) =>
            i === roleIndex ? applyPatch(r) : r,
          ),
        },
      }));
      return;
    }
    updateSquadSpec(squadIndex, (sq) => ({
      ...sq,
      children: sq.children.map((r, i) => (i === roleIndex ? applyPatch(r) : r)),
    }));
  };

  const removeRoleInTarget = (squadIndex: number | null, roleIndex: number) => {
    if (squadIndex === null) {
      setDraft((prev) => ({
        ...prev,
        rootNode: {
          ...prev.rootNode,
          children: prev.rootNode.children.filter((_, i) => i !== roleIndex),
        },
      }));
      return;
    }
    updateSquadSpec(squadIndex, (sq) => ({
      ...sq,
      children: sq.children.filter((_, i) => i !== roleIndex),
    }));
  };

  const addEquipmentReqToSpec = (squadIndex: number | null) => {
    const defaultCat = categories.find((c) => c.id === 'cat-drones') ?? categories[0];
    const req: EquipmentRequirement = {
      id: `req-${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      label: defaultCat ? getCategoryDisplayName(defaultCat, t) : t('resource.category'),
      categoryId: defaultCat?.id ?? 'cat-drones',
      requiredCount: 1,
    };

    if (squadIndex === null) {
      setDraft((prev) => ({
        ...prev,
        rootNode: {
          ...prev.rootNode,
          equipmentRequirements: [...(prev.rootNode.equipmentRequirements ?? []), req],
        },
      }));
      return;
    }

    updateSquadSpec(squadIndex, (sq) => ({
      ...sq,
      equipmentRequirements: [...(sq.equipmentRequirements ?? []), req],
    }));
  };

  const updateEquipmentReqOnSpec = (
    squadIndex: number | null,
    reqIndex: number,
    patch: Partial<EquipmentRequirement>,
  ) => {
    const mapReqs = (reqs: EquipmentRequirement[] | undefined) =>
      (reqs ?? []).map((r, idx) => (idx === reqIndex ? { ...r, ...patch } : r));

    if (squadIndex === null) {
      setDraft((prev) => ({
        ...prev,
        rootNode: {
          ...prev.rootNode,
          equipmentRequirements: mapReqs(prev.rootNode.equipmentRequirements),
        },
      }));
      return;
    }

    updateSquadSpec(squadIndex, (sq) => ({
      ...sq,
      equipmentRequirements: mapReqs(sq.equipmentRequirements),
    }));
  };

  const removeEquipmentReqOnSpec = (squadIndex: number | null, reqIndex: number) => {
    const filterReqs = (reqs: EquipmentRequirement[] | undefined) =>
      (reqs ?? []).filter((_, idx) => idx !== reqIndex);

    if (squadIndex === null) {
      setDraft((prev) => ({
        ...prev,
        rootNode: {
          ...prev.rootNode,
          equipmentRequirements: filterReqs(prev.rootNode.equipmentRequirements),
        },
      }));
      return;
    }

    updateSquadSpec(squadIndex, (sq) => ({
      ...sq,
      equipmentRequirements: filterReqs(sq.equipmentRequirements),
    }));
  };

  const handleSave = async () => {
    const validation = unitTemplateService.validateDraft(draft);
    if (!validation.valid) {
      setErrors(validation.issues.map((i) => t(i.messageKey)));
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      const saved = await onSaveTemplate(draft, editingTarget);
      setSelectedId(saved.id);
      setEditingTarget(saved);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl: UnitTemplateDefinition) => {
    if (tpl.isSystem) return;
    await onDeleteTemplate(tpl);
    const remaining = templates.filter((item) => item.id !== tpl.id);
    if (remaining[0]) {
      handleSelectTemplate(remaining[0]);
    } else {
      handleCreateNew();
    }
  };

  const stats = useMemo(() => countTemplateNodes(draft.rootNode), [draft.rootNode]);

  const isReadOnly = Boolean(editingTarget?.isSystem);

  const buildSyncedSquadName = (
    rolePreset: UnitRolePresetKey,
    callsignSuffix: string | undefined,
    index: number,
  ): string => {
    const presetLabel = t(`units.presets.${rolePreset}`);
    if (
      rolePreset === 'platoon_hq' ||
      rolePreset === 'uav_tech_section' ||
      rolePreset === 'command_group' ||
      rolePreset === 'logistics_section'
    ) {
      return presetLabel;
    }
    const suffix = callsignSuffix?.trim();
    if (suffix && /^\d+$/.test(suffix)) {
      return `${suffix} ${presetLabel}`;
    }
    return `${index + 1} ${presetLabel}`;
  };

  const renderRequirementsEditor = (
    reqs: EquipmentRequirement[] | undefined,
    squadIndex: number | null,
  ) => {
    const list = reqs ?? [];
    if (isReadOnly) {
      return (
        <div className="flex flex-col gap-1.5">
          <span
            className="text-[10px] font-medium uppercase tracking-[0.04em]"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('units.balance.equipmentRequirements')}
          </span>
          {list.length === 0 ? (
            <div className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
              {t('units.balance.noEquipmentTarget')}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((req) => {
                const cat = categories.find((c) => c.id === req.categoryId);
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px]"
                    style={{
                      borderRadius: 'var(--radius-control)',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--surface-inset)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>
                        {req.label}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {cat ? getCategoryDisplayName(cat, t) : req.categoryId}
                      </div>
                    </div>
                    <span
                      className="font-mono-tabular shrink-0 text-[11px] font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      ×{req.requiredCount}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[10px] font-medium uppercase tracking-[0.04em]"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('units.balance.equipmentRequirements')}
          </span>
          <button
            type="button"
            className="hz-btn"
            style={{ minHeight: '28px', padding: '0 8px', fontSize: '11px' }}
            onClick={() => addEquipmentReqToSpec(squadIndex)}
          >
            <Plus size={12} />
            <span>{t('units.balance.addRequirement')}</span>
          </button>
        </div>
        {list.map((req, reqIdx) => (
          <div key={req.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
            <label className="flex flex-col gap-1 sm:col-span-5">
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {t('units.templates.eqNameColLabel')} *
              </span>
              <input
                type="text"
                className="hz-input"
                value={req.label}
                placeholder={t('units.balance.requirementLabelPlaceholder')}
                onChange={(e) =>
                  updateEquipmentReqOnSpec(squadIndex, reqIdx, { label: e.target.value })
                }
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-4">
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {t('units.templates.eqCategoryColLabel')}
              </span>
              <select
                className="hz-select"
                value={req.categoryId}
                onChange={(e) =>
                  updateEquipmentReqOnSpec(squadIndex, reqIdx, { categoryId: e.target.value })
                }
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {getCategoryDisplayName(cat, t)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {t('units.templates.eqCountColLabel')} *
              </span>
              <input
                type="number"
                min={1}
                className="hz-input font-mono-tabular text-right"
                value={req.requiredCount}
                onChange={(e) =>
                  updateEquipmentReqOnSpec(squadIndex, reqIdx, {
                    requiredCount: Math.max(1, Number(e.target.value) || 1),
                  })
                }
              />
            </label>
            <div className="flex justify-end sm:col-span-1">
              <button
                type="button"
                className="hz-btn hz-btn-icon hz-btn-danger"
                onClick={() => removeEquipmentReqOnSpec(squadIndex, reqIdx)}
                aria-label={t('app.delete')}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <section className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 p-4 md:p-5">
      {/* Page Header matching standard application workspace width */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-3"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            className="hz-btn hz-btn-icon shrink-0"
            style={{ width: '44px', height: '44px', minWidth: '44px' }}
            onClick={onBack}
            disabled={saving}
            aria-label={t('units.templates.backToUnits')}
            title={t('units.templates.backToUnits')}
          >
            <ArrowLeft size={22} />
          </button>
          <div>
            <h1
              className="font-display m-0 text-[16px] font-semibold tracking-[-0.01em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {t('units.templates.managerTitle')}
            </h1>
            <p className="m-0 mt-0.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
              {t('units.templates.managerSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="hz-btn"
            onClick={onBack}
            disabled={saving}
          >
            <ArrowLeft size={14} />
            <span>{t('units.templates.backToUnits')}</span>
          </button>
          {isReadOnly && editingTarget ? (
            <button
              type="button"
              className="hz-btn hz-btn-primary"
              onClick={() => handleCloneTemplate(editingTarget)}
            >
              <Copy size={14} />
              <span>{t('units.templates.cloneToEditBtn')}</span>
            </button>
          ) : (
            <button
              type="button"
              className="hz-btn hz-btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {editingTarget
                ? t('units.templates.saveTemplate')
                : t('units.templates.createTemplate')}
            </button>
          )}
        </div>
      </div>

      {/* Full-width 2-column Template Workspace */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        {/* Left List of System & Custom Templates */}
        <div
          className="flex flex-col gap-2.5 p-3 lg:col-span-3"
          style={{
            borderRadius: 'var(--radius-control)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--surface-inset)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
              style={{ color: 'var(--text-muted)' }}
            >
              {t('units.templates.listHeading')} ({templates.length})
            </span>
            <button
              type="button"
              className="hz-btn"
              style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
              onClick={handleCreateNew}
            >
              <Plus size={12} />
              <span>{t('units.templates.newBtn')}</span>
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {templates.map((tpl) => {
              const active = tpl.id === selectedId;
              const tplStats = countTemplateNodes(tpl.rootNode);
              return (
                <div
                  key={tpl.id}
                  className="flex flex-col gap-1.5 p-2.5 transition-colors"
                  style={{
                    borderRadius: 'var(--radius-control)',
                    border: `1px solid ${active ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                    backgroundColor: active ? 'var(--surface-hover)' : 'var(--surface-primary)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    className="cursor-pointer border-0 bg-transparent p-0 text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="text-[12px] font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {getTemplateDisplayName(tpl, t)}
                      </span>
                      <span
                        className="font-mono-tabular shrink-0 text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {tpl.isSystem ? t('categories.systemTag') : t('categories.customTag')}
                      </span>
                    </div>
                    <div
                      className="font-mono-tabular mt-1 text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {tpl.rootEchelon === 'platoon'
                        ? t('units.echelonPlatoon')
                        : t('units.echelonSquad')}{' '}
                      · {t('units.templates.rolesCount', { count: tplStats.roleSlotCount })}
                    </div>
                  </button>

                  <div
                    className="flex items-center justify-end gap-1 pt-1"
                    style={{ borderTop: '1px solid var(--border-subtle)' }}
                  >
                    <button
                      type="button"
                      className="hz-btn"
                      style={{ minHeight: '26px', padding: '0 7px', fontSize: '10px' }}
                      onClick={() => handleCloneTemplate(tpl)}
                    >
                      <Copy size={11} />
                      <span>{t('units.templates.cloneBtn')}</span>
                    </button>
                    {!tpl.isSystem ? (
                      <button
                        type="button"
                        className="hz-btn hz-btn-danger"
                        style={{ minHeight: '26px', padding: '0 7px', fontSize: '10px' }}
                        onClick={() => handleDelete(tpl)}
                      >
                        <Trash2 size={11} />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Template Structure Editor */}
        <div
          className="flex flex-col gap-4 p-4 lg:col-span-9"
          style={{
            borderRadius: 'var(--radius-control)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--surface-primary)',
          }}
        >
          {errors.length > 0 ? (
            <StatusNotice variant="danger">
              {errors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </StatusNotice>
          ) : null}

          <div
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
            style={{
              borderRadius: 'var(--radius-control)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {isReadOnly ? <Lock size={14} /> : <Layers size={14} />}
              <span>
                {isReadOnly
                  ? t('units.templates.readOnlyHint')
                  : editingTarget
                    ? t('units.templates.editingCustomHint')
                    : t('units.templates.creatingNewHint')}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {isReadOnly ? (
                <span
                  className="font-mono-tabular px-2 py-0.5 text-[10px] font-semibold uppercase"
                  style={{
                    borderRadius: 'var(--radius-control)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--surface-primary)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {t('units.templates.readOnlyBadge')}
                </span>
              ) : null}
              <span
                className="font-mono-tabular text-[11px]"
                style={{ color: 'var(--text-primary)' }}
              >
                {t('units.templates.statsSummary', {
                  subunits: stats.subUnitCount,
                  roles: stats.roleSlotCount,
                  equipment: stats.equipmentRequirementCount,
                })}
              </span>
            </div>
          </div>

          {!isReadOnly ? (
            <div
              className="px-3 py-2 text-[11px]"
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
                color: 'var(--text-muted)',
              }}
            >
              {t('units.templates.fieldLegend')}
            </div>
          ) : null}

          {isReadOnly ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div
                className="flex flex-col gap-1 p-2.5 xl:col-span-2"
                style={{
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <span className="text-[10px] font-medium uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
                  {t('units.templates.templateName')}
                </span>
                <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {draft.name}
                </span>
              </div>

              <div
                className="flex flex-col gap-1 p-2.5"
                style={{
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <span className="text-[10px] font-medium uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
                  {t('units.templates.rootEchelon')}
                </span>
                <span className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {draft.rootEchelon === 'platoon' ? t('units.echelonPlatoon') : t('units.echelonSquad')}
                </span>
              </div>

              <div
                className="flex flex-col gap-1 p-2.5"
                style={{
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <span className="text-[10px] font-medium uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
                  {t('units.rolePresetLabel')}
                </span>
                <span className="text-[12px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {t(`units.presets.${draft.rootNode.rolePreset}`)}
                </span>
              </div>

              <div
                className="flex flex-col gap-1 p-2.5 xl:col-span-2"
                style={{
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <span className="text-[10px] font-medium uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
                  {t('units.templates.rootUnitName')}
                </span>
                <span className="text-[12px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {draft.rootNode.name}
                </span>
              </div>

              <div
                className="flex flex-col gap-1 p-2.5 xl:col-span-2"
                style={{
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <span className="text-[10px] font-medium uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
                  {t('units.templates.description')}
                </span>
                <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  {draft.description || '—'}
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <label className="flex flex-col gap-1 xl:col-span-2">
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t('units.templates.templateName')} *
                </span>
                <input
                  type="text"
                  className="hz-input"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      name: e.target.value,
                      nameKey: undefined,
                    }))
                  }
                />
              </label>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t('units.templates.rootEchelon')}
                </span>
                <SegmentedControl<'platoon' | 'squad'>
                  fullWidth
                  ariaLabel={t('units.templates.rootEchelon')}
                  value={draft.rootEchelon}
                  onChange={handleRootEchelonChange}
                  options={[
                    { value: 'platoon', label: t('units.echelonPlatoon') },
                    { value: 'squad', label: t('units.echelonSquad') },
                  ]}
                />
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t('units.rolePresetLabel')}
                </span>
                <select
                  className="hz-select"
                  value={draft.rootNode.rolePreset}
                  onChange={(e) => {
                    const nextPreset = e.target.value as UnitRolePresetKey;
                    setDraft((prev) => ({
                      ...prev,
                      rootNode: {
                        ...prev.rootNode,
                        rolePreset: nextPreset,
                        name:
                          nextPreset === 'custom'
                            ? prev.rootNode.name
                            : t(`units.presets.${nextPreset}`),
                        nameKey: undefined,
                      },
                    }));
                  }}
                >
                  {ECHELON_PRESETS[draft.rootEchelon].map((key) => (
                    <option key={key} value={key}>
                      {t(`units.presets.${key}`)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 xl:col-span-2">
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t('units.templates.rootUnitName')} *
                </span>
                <input
                  type="text"
                  className="hz-input"
                  value={draft.rootNode.name}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      rootNode: {
                        ...prev.rootNode,
                        name: e.target.value,
                        nameKey: undefined,
                      },
                    }))
                  }
                />
              </label>

              <label className="flex flex-col gap-1 xl:col-span-2">
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t('units.templates.description')}
                </span>
                <input
                  type="text"
                  className="hz-input"
                  value={draft.description ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      description: e.target.value,
                      descriptionKey: undefined,
                    }))
                  }
                />
              </label>
            </div>
          )}

          {renderRequirementsEditor(draft.rootNode.equipmentRequirements, null)}

          {/* Children Structure Editor */}
          {draft.rootEchelon === 'platoon' ? (
            <div
              className="flex flex-col gap-3 pt-2"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span
                    className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {t('units.templates.squadsSectionHeading')}
                  </span>
                  <span
                    className="font-mono-tabular px-1.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      borderRadius: 'var(--radius-control)',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--surface-inset)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t('units.templates.squadsCountBadge', {
                      count: draft.rootNode.children.length,
                    })}
                  </span>
                </div>
                {!isReadOnly ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      className="hz-btn"
                      style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
                      onClick={() => handleAddSquadToPlatoon('wot12')}
                    >
                      <Plus size={12} />
                      <span>{t('units.templates.addWotSectionBtn')}</span>
                    </button>
                    <button
                      type="button"
                      className="hz-btn"
                      style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
                      onClick={() => handleAddSquadToPlatoon('classic')}
                    >
                      <Plus size={12} />
                      <span>{t('units.templates.addClassicSquadBtn')}</span>
                    </button>
                    <button
                      type="button"
                      className="hz-btn"
                      style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
                      onClick={() => handleAddSquadToPlatoon('blank')}
                    >
                      <Plus size={12} />
                      <span>{t('units.templates.addBlankSquadBtn')}</span>
                    </button>
                  </div>
                ) : null}
              </div>

              {draft.rootNode.children.length === 0 ? (
                <div
                  className="p-3 text-[11px]"
                  style={{
                    borderRadius: 'var(--radius-control)',
                    border: '1px dashed var(--border-hover)',
                    backgroundColor: 'var(--surface-inset)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {t('units.templates.emptySquadsHint')}
                </div>
              ) : (
                <div
                  className="grid grid-cols-1 gap-2 p-2.5 sm:grid-cols-2 xl:grid-cols-3"
                  style={{
                    borderRadius: 'var(--radius-control)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--surface-inset)',
                  }}
                >
                  {draft.rootNode.children.map((sq, idx) => (
                    <button
                      key={`overview-${sq.key}`}
                      type="button"
                      onClick={() => {
                        document
                          .getElementById(`tpl-squad-${sq.key}`)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }}
                      className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[var(--surface-hover)]"
                      style={{
                        borderRadius: 'var(--radius-control)',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--surface-primary)',
                      }}
                    >
                      <span
                        className="font-mono-tabular flex h-6 w-6 shrink-0 items-center justify-center text-[11px] font-semibold"
                        style={{
                          borderRadius: 'var(--radius-control)',
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary-fg)',
                        }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div
                          className="truncate text-[12px] font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {sq.name || t(`units.presets.${sq.rolePreset}`)}
                        </div>
                        <div
                          className="font-mono-tabular truncate text-[10px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {sq.callsignSuffix ? `${sq.callsignSuffix} · ` : ''}
                          {t('units.templates.rolesCount', { count: sq.children.length })}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3">
                {draft.rootNode.children.map((sq, sqIdx) => (
                  <div
                    id={`tpl-squad-${sq.key}`}
                    key={sq.key}
                    className="flex flex-col overflow-hidden"
                    style={{
                      borderRadius: 'var(--radius-control)',
                      border: '1px solid var(--border-hover)',
                      borderLeft: '3px solid var(--border-strong)',
                      backgroundColor: 'var(--surface-primary)',
                      boxShadow: 'var(--ring-card)',
                    }}
                  >
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                      style={{
                        borderBottom: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--surface-inset)',
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="font-mono-tabular flex h-5 min-w-[24px] shrink-0 items-center justify-center px-1 text-[10px] font-semibold"
                          style={{
                            borderRadius: 'var(--radius-control)',
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-primary-fg)',
                          }}
                        >
                          {String(sqIdx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="font-display text-[11px] font-semibold uppercase tracking-[0.04em]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {t('units.templates.squadCardOrdinal', {
                            index: sqIdx + 1,
                            total: draft.rootNode.children.length,
                          })}
                        </span>
                        <span
                          className="truncate text-[12px] font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {sq.name || t(`units.presets.${sq.rolePreset}`)}
                        </span>
                      </div>
                      <span
                        className="font-mono-tabular text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {t('units.templates.squadCardMeta', {
                          roles: sq.children.length,
                          equipment: sq.equipmentRequirements?.length ?? 0,
                        })}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 p-3">
                      {isReadOnly ? (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <div
                            className="flex flex-col gap-0.5 p-2 sm:col-span-5"
                            style={{
                              borderRadius: 'var(--radius-control)',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--surface-inset)',
                            }}
                          >
                            <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                              {t('units.templates.squadNameLabel')}
                            </span>
                            <span className="text-[12px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {sq.name}
                            </span>
                          </div>
                          <div
                            className="flex flex-col gap-0.5 p-2 sm:col-span-5"
                            style={{
                              borderRadius: 'var(--radius-control)',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--surface-inset)',
                            }}
                          >
                            <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                              {t('units.templates.squadTypeLabel')}
                            </span>
                            <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                              {t(`units.presets.${sq.rolePreset}`)}
                            </span>
                          </div>
                          <div
                            className="flex flex-col gap-0.5 p-2 sm:col-span-2"
                            style={{
                              borderRadius: 'var(--radius-control)',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--surface-inset)',
                            }}
                          >
                            <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                              {t('units.templates.callsignSuffixLabel')}
                            </span>
                            <span className="font-mono-tabular text-[12px]" style={{ color: 'var(--text-primary)' }}>
                              {sq.callsignSuffix || '—'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
                          <label className="flex flex-col gap-1 sm:col-span-4">
                            <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                              {t('units.templates.squadTypeLabel')}
                            </span>
                            <select
                              className="hz-select"
                              value={sq.rolePreset}
                              onChange={(e) => {
                                const nextPreset = e.target.value as UnitRolePresetKey;
                                updateSquadSpec(sqIdx, (curr) => ({
                                  ...curr,
                                  rolePreset: nextPreset,
                                  nameKey: undefined,
                                  name:
                                    nextPreset === 'custom'
                                      ? curr.name
                                      : buildSyncedSquadName(nextPreset, curr.callsignSuffix, sqIdx),
                                }));
                              }}
                            >
                              {ECHELON_PRESETS.squad.map((k) => (
                                <option key={k} value={k}>
                                  {t(`units.presets.${k}`)}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="flex flex-col gap-1 sm:col-span-5">
                            <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                              {t('units.templates.squadNameLabel')} *
                            </span>
                            <input
                              type="text"
                              className="hz-input"
                              readOnly={sq.rolePreset !== 'custom'}
                              title={
                                sq.rolePreset !== 'custom'
                                  ? t('units.templates.squadNameSyncedHint')
                                  : undefined
                              }
                              style={
                                sq.rolePreset !== 'custom'
                                  ? {
                                      backgroundColor: 'var(--surface-inset)',
                                      color: 'var(--text-secondary)',
                                      cursor: 'not-allowed',
                                    }
                                  : undefined
                              }
                              value={sq.name}
                              onChange={(e) =>
                                updateSquadSpec(sqIdx, (curr) => ({
                                  ...curr,
                                  name: e.target.value,
                                  nameKey: undefined,
                                }))
                              }
                            />
                          </label>

                          <label className="flex flex-col gap-1 sm:col-span-2">
                            <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                              {t('units.templates.callsignSuffixLabel')}
                            </span>
                            <input
                              type="text"
                              className="hz-input font-mono-tabular"
                              placeholder={t('units.templates.suffixPlaceholder')}
                              value={sq.callsignSuffix ?? ''}
                              onChange={(e) => {
                                const nextSuffix = e.target.value;
                                updateSquadSpec(sqIdx, (curr) => ({
                                  ...curr,
                                  callsignSuffix: nextSuffix,
                                  name:
                                    curr.rolePreset === 'custom'
                                      ? curr.name
                                      : buildSyncedSquadName(curr.rolePreset, nextSuffix, sqIdx),
                                }));
                              }}
                            />
                          </label>

                          <div className="flex justify-end sm:col-span-1">
                            <button
                              type="button"
                              className="hz-btn hz-btn-icon hz-btn-danger"
                              onClick={() => removeSquadSpec(sqIdx)}
                              aria-label={t('app.delete')}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      )}

                      {renderRequirementsEditor(sq.equipmentRequirements, sqIdx)}

                      <div
                        className="flex flex-col gap-2 p-2.5"
                        style={{
                          borderRadius: 'var(--radius-control)',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--surface-inset)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-[10px] font-medium uppercase tracking-[0.04em]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {t('units.templates.rolesInSquadHeading', {
                              count: sq.children.length,
                            })}
                          </span>
                          {!isReadOnly ? (
                            <button
                              type="button"
                              className="hz-btn"
                              style={{ minHeight: '26px', padding: '0 8px', fontSize: '10px' }}
                              onClick={() => addRoleToTarget(sqIdx)}
                            >
                              <Plus size={11} />
                              <span>{t('units.addRoleSlot')}</span>
                            </button>
                          ) : null}
                        </div>

                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                          {sq.children.map((role, rIdx) =>
                            isReadOnly ? (
                              <div
                                key={role.key}
                                className="flex flex-col gap-0.5 px-2.5 py-1.5"
                                style={{
                                  borderRadius: 'var(--radius-control)',
                                  border: '1px solid var(--border-subtle)',
                                  backgroundColor: 'var(--surface-primary)',
                                }}
                              >
                                <span
                                  className="text-[11px] font-semibold"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {role.name}
                                </span>
                                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                  {t(`units.presets.${role.rolePreset}`)}
                                </span>
                              </div>
                            ) : (
                              <div
                                key={role.key}
                                className="flex items-end gap-1.5 p-2"
                                style={{
                                  borderRadius: 'var(--radius-control)',
                                  border: '1px solid var(--border-subtle)',
                                  backgroundColor: 'var(--surface-primary)',
                                }}
                              >
                                <label className="flex min-w-[110px] flex-1 flex-col gap-1">
                                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                    {t('units.templates.rolePresetColLabel')}
                                  </span>
                                  <select
                                    className="hz-select"
                                    style={{ minHeight: '30px', fontSize: '11px' }}
                                    value={role.rolePreset}
                                    onChange={(e) => {
                                      const nextPreset = e.target.value as UnitRolePresetKey;
                                      updateRoleInTarget(sqIdx, rIdx, {
                                        rolePreset: nextPreset,
                                        name:
                                          nextPreset === 'custom'
                                            ? role.name
                                            : t(`units.presets.${nextPreset}`),
                                      });
                                    }}
                                  >
                                    {ECHELON_PRESETS.role_slot.map((k) => (
                                      <option key={k} value={k}>
                                        {t(`units.presets.${k}`)}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="flex flex-1 flex-col gap-1">
                                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                    {t('units.templates.roleNameColLabel')} *
                                  </span>
                                  <input
                                    type="text"
                                    className="hz-input"
                                    readOnly={role.rolePreset !== 'custom'}
                                    style={{
                                      minHeight: '30px',
                                      fontSize: '11px',
                                      ...(role.rolePreset !== 'custom'
                                        ? {
                                            backgroundColor: 'var(--surface-inset)',
                                            color: 'var(--text-secondary)',
                                            cursor: 'not-allowed',
                                          }
                                        : {}),
                                    }}
                                    value={role.name}
                                    onChange={(e) =>
                                      updateRoleInTarget(sqIdx, rIdx, { name: e.target.value })
                                    }
                                  />
                                </label>
                                <button
                                  type="button"
                                  className="hz-btn hz-btn-icon hz-btn-danger"
                                  style={{ width: '30px', minWidth: '30px', height: '30px' }}
                                  onClick={() => removeRoleInTarget(sqIdx, rIdx)}
                                  aria-label={t('app.delete')}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div
              className="flex flex-col gap-2 pt-2"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t('units.templates.rolesInSquadHeading', {
                    count: draft.rootNode.children.length,
                  })}
                </span>
                {!isReadOnly ? (
                  <button
                    type="button"
                    className="hz-btn"
                    style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
                    onClick={() => addRoleToTarget(null)}
                  >
                    <Plus size={12} />
                    <span>{t('units.addRoleSlot')}</span>
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                {draft.rootNode.children.map((role, rIdx) =>
                  isReadOnly ? (
                    <div
                      key={role.key}
                      className="flex flex-col gap-0.5 px-2.5 py-1.5"
                      style={{
                        borderRadius: 'var(--radius-control)',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--surface-inset)',
                      }}
                    >
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {role.name}
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {t(`units.presets.${role.rolePreset}`)}
                      </span>
                    </div>
                  ) : (
                    <div
                      key={role.key}
                      className="flex items-end gap-1.5 p-2"
                      style={{
                        borderRadius: 'var(--radius-control)',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--surface-inset)',
                      }}
                    >
                      <label className="flex flex-1 flex-col gap-1">
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {t('units.templates.rolePresetColLabel')}
                        </span>
                        <select
                          className="hz-select"
                          value={role.rolePreset}
                          onChange={(e) => {
                            const nextPreset = e.target.value as UnitRolePresetKey;
                            updateRoleInTarget(null, rIdx, {
                              rolePreset: nextPreset,
                              name:
                                nextPreset === 'custom'
                                  ? role.name
                                  : t(`units.presets.${nextPreset}`),
                            });
                          }}
                        >
                          {ECHELON_PRESETS.role_slot.map((k) => (
                            <option key={k} value={k}>
                              {t(`units.presets.${k}`)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex flex-1 flex-col gap-1">
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {t('units.templates.roleNameColLabel')} *
                        </span>
                        <input
                          type="text"
                          className="hz-input"
                          readOnly={role.rolePreset !== 'custom'}
                          style={
                            role.rolePreset !== 'custom'
                              ? {
                                  backgroundColor: 'var(--surface-inset)',
                                  color: 'var(--text-secondary)',
                                  cursor: 'not-allowed',
                                }
                              : undefined
                          }
                          value={role.name}
                          onChange={(e) =>
                            updateRoleInTarget(null, rIdx, { name: e.target.value })
                          }
                        />
                      </label>
                      <button
                        type="button"
                        className="hz-btn hz-btn-icon hz-btn-danger"
                        onClick={() => removeRoleInTarget(null, rIdx)}
                        aria-label={t('app.delete')}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
