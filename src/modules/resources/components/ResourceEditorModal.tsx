import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CategoryDefinition,
  OperationalStatus,
  OrgUnitNode,
  PropertyValueType,
  ResourceDraft,
  ResourceItem,
  ResourceKitComponent,
  ResourceParameter,
  TechnicalCondition,
  TrackingMode,
} from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { ModalDialog } from '../../../components/ui/ModalDialog';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { StatusNotice } from '../../../components/ui/StatusNotice';
import { getCategoryDisplayName } from '../../categories/categoryService';
import {
  buildDroneKitPreset,
  getKitCompleteness,
  getParameterDisplayLabel,
  resourceService,
  type DroneKitPresetId,
} from '../resourceService';
import { buildIndentedUnitOptions } from './ResourceTable';

interface ResourceEditorModalProps {
  open: boolean;
  editingResource: ResourceItem | null;
  categories: CategoryDefinition[];
  units: OrgUnitNode[];
  assignedUnitId: string | null;
  onClose: () => void;
  onSave: (
    draft: ResourceDraft,
    existing: ResourceItem | null,
    targetUnitId: string | null,
  ) => Promise<void>;
  onBackdropBlocked: () => void;
}

const CONDITIONS: TechnicalCondition[] = ['operational', 'new', 'service_needed', 'damaged'];
const STATUSES: OperationalStatus[] = [
  'available',
  'in_use',
  'reserve',
  'maintenance',
  'decommissioned',
];

function createInitialDraft(
  editingResource: ResourceItem | null,
  categories: CategoryDefinition[],
): ResourceDraft {
  if (editingResource) {
    return {
      id: editingResource.id,
      name: editingResource.name,
      categoryId: editingResource.categoryId,
      resourceType: editingResource.resourceType,
      trackingMode: editingResource.trackingMode,
      quantity: editingResource.quantity,
      unit: editingResource.unit,
      condition: editingResource.condition,
      status: editingResource.status,
      notes: editingResource.notes ?? '',
      parameters: editingResource.parameters.map((p) => ({ ...p })),
      kitComponents: editingResource.kitComponents?.map((k) => ({ ...k })) ?? [],
    };
  }

  const defaultCat = categories[0];
  return {
    name: '',
    categoryId: defaultCat?.id ?? '',
    resourceType: '',
    trackingMode: defaultCat?.defaultTrackingMode ?? 'individual',
    quantity: 1,
    unit: defaultCat?.defaultUnit ?? 'szt.',
    condition: 'operational',
    status: 'available',
    notes: '',
    parameters: resourceService.buildParametersForCategory(defaultCat, []),
    kitComponents: [],
  };
}

export function ResourceEditorModal({
  open,
  editingResource,
  categories,
  units,
  assignedUnitId,
  onClose,
  onSave,
  onBackdropBlocked,
}: ResourceEditorModalProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<ResourceDraft>(() =>
    createInitialDraft(editingResource, categories),
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>(assignedUnitId ?? '');
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const unitOptions = useMemo(() => buildIndentedUnitOptions(units), [units]);

  useEffect(() => {
    if (open) {
      setDraft(createInitialDraft(editingResource, categories));
      setSelectedUnitId(assignedUnitId ?? '');
      setErrors([]);
      setSaving(false);
    }
  }, [open, editingResource, categories, assignedUnitId]);

  const handleCategoryChange = (nextCategoryId: string) => {
    const nextCategory = categories.find((c) => c.id === nextCategoryId);
    const nextParams = resourceService.buildParametersForCategory(
      nextCategory,
      draft.parameters,
    );
    setDraft((prev) => ({
      ...prev,
      categoryId: nextCategoryId,
      trackingMode: editingResource
        ? prev.trackingMode
        : nextCategory?.defaultTrackingMode ?? prev.trackingMode,
      unit: editingResource ? prev.unit : nextCategory?.defaultUnit ?? prev.unit,
      parameters: nextParams,
    }));
  };

  const handleParamValueChange = (index: number, nextValue: string) => {
    setDraft((prev) => {
      const updated = [...prev.parameters];
      const current = updated[index];
      if (!current) return prev;
      updated[index] = {
        ...current,
        value:
          current.type === 'text'
            ? nextValue
            : nextValue === ''
              ? ''
              : Number(nextValue),
      };
      return { ...prev, parameters: updated };
    });
  };

  const handleAddCustomAttribute = () => {
    const uniqueKey = `custom_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 5)}`;
    const newAttr: ResourceParameter = {
      key: uniqueKey,
      customLabel: '',
      type: 'text',
      value: '',
      unit: '',
      isCustomAttribute: true,
    };
    setDraft((prev) => ({
      ...prev,
      parameters: [...prev.parameters, newAttr],
    }));
  };

  const handleCustomAttributeMetaChange = (
    index: number,
    patch: Partial<Pick<ResourceParameter, 'customLabel' | 'type' | 'unit'>>,
  ) => {
    setDraft((prev) => {
      const updated = [...prev.parameters];
      const current = updated[index];
      if (!current) return prev;
      const nextType: PropertyValueType = patch.type ?? current.type;
      let nextVal = current.value;
      if (patch.type && patch.type !== current.type) {
        nextVal = patch.type === 'text' ? String(current.value ?? '') : 0;
      }
      updated[index] = {
        ...current,
        ...patch,
        type: nextType,
        value: nextVal,
        unit:
          nextType === 'percent' && patch.unit === undefined
            ? '%'
            : patch.unit ?? current.unit,
      };
      return { ...prev, parameters: updated };
    });
  };

  const handleRemoveParameter = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      parameters: prev.parameters.filter((_, idx) => idx !== index),
    }));
  };

  const handleAddKitComponent = () => {
    const nextComp: ResourceKitComponent = {
      id: `kit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: '',
      requiredQty: 1,
      actualQty: 1,
      unit: 'szt.',
      condition: 'operational',
    };
    setDraft((prev) => ({
      ...prev,
      kitComponents: [...(prev.kitComponents ?? []), nextComp],
    }));
  };

  const handleLoadKitPreset = (preset: DroneKitPresetId) => {
    setDraft((prev) => ({
      ...prev,
      unit: prev.unit === 'szt.' ? 'kpl.' : prev.unit,
      kitComponents: buildDroneKitPreset(preset),
    }));
  };

  const handleUpdateKitComponent = (
    index: number,
    patch: Partial<ResourceKitComponent>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      kitComponents: (prev.kitComponents ?? []).map((item, idx) =>
        idx === index ? { ...item, ...patch } : item,
      ),
    }));
  };

  const handleRemoveKitComponent = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      kitComponents: (prev.kitComponents ?? []).filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async () => {
    const validation = resourceService.validateDraft(draft);
    if (!validation.valid) {
      setErrors(validation.issues.map((issue) => t(issue.messageKey)));
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      await onSave(draft, editingResource, selectedUnitId || null);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const templateParams = draft.parameters
    .map((p, idx) => ({ param: p, index: idx }))
    .filter(({ param }) => !param.isCustomAttribute);

  const customParams = draft.parameters
    .map((p, idx) => ({ param: p, index: idx }))
    .filter(({ param }) => param.isCustomAttribute);

  const kitList = draft.kitComponents ?? [];
  const kitSummary = kitList.length > 0 ? getKitCompleteness(kitList) : null;

  return (
    <ModalDialog
      open={open}
      title={editingResource ? t('resource.editTitle') : t('resource.createTitle')}
      subtitle={
        editingResource
          ? t('resource.editSubtitle', { id: editingResource.id })
          : t('resource.createSubtitle')
      }
      maxWidthClass="max-w-[940px]"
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
            {editingResource ? t('app.save') : t('app.create')}
          </button>
        </>
      }
    >
      {errors.length > 0 ? (
        <StatusNotice variant="danger">
          <div className="flex flex-col gap-0.5">
            {errors.map((err, i) => (
              <div key={i}>{err}</div>
            ))}
          </div>
        </StatusNotice>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.name')} *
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
            {t('resource.category')} *
          </span>
          <select
            className="hz-select"
            value={draft.categoryId}
            onChange={(e) => handleCategoryChange(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {getCategoryDisplayName(cat, t)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.type')}
          </span>
          <input
            type="text"
            className="hz-input"
            value={draft.resourceType}
            onChange={(e) => setDraft({ ...draft, resourceType: e.target.value })}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.assignedUnitCol')}
          </span>
          <select
            className="hz-select"
            value={selectedUnitId}
            onChange={(e) => setSelectedUnitId(e.target.value)}
          >
            <option value="">{t('resource.unassignedUnit')}</option>
            {unitOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.trackingMode')}
          </span>
          <SegmentedControl<TrackingMode>
            fullWidth
            ariaLabel={t('resource.trackingMode')}
            value={draft.trackingMode}
            onChange={(mode) =>
              setDraft({
                ...draft,
                trackingMode: mode,
                quantity: mode === 'individual' && draft.quantity === 0 ? 1 : draft.quantity,
              })
            }
            options={[
              { value: 'individual', label: t('resource.trackingIndividual') },
              { value: 'quantity', label: t('resource.trackingQuantity') },
            ]}
          />
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.quantity')}
          </span>
          <input
            type="number"
            min={0}
            step={draft.trackingMode === 'individual' ? 1 : 'any'}
            className="hz-input font-mono-tabular"
            value={draft.quantity}
            onChange={(e) =>
              setDraft({ ...draft, quantity: Number(e.target.value) || 0 })
            }
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.unit')} *
          </span>
          <input
            type="text"
            className="hz-input font-mono-tabular"
            value={draft.unit}
            onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.condition')}
          </span>
          <select
            className="hz-select"
            value={draft.condition}
            onChange={(e) =>
              setDraft({ ...draft, condition: e.target.value as TechnicalCondition })
            }
          >
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {t(`conditions.${c}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {t('resource.status')}
          </span>
          <select
            className="hz-select"
            value={draft.status}
            onChange={(e) =>
              setDraft({ ...draft, status: e.target.value as OperationalStatus })
            }
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Category Template Parameters */}
      <div
        className="flex flex-col gap-2.5 pt-3"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div
          className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
          style={{ color: 'var(--text-muted)' }}
        >
          {t('resource.parameters')}
        </div>

        {templateParams.length === 0 ? (
          <div className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
            {t('resource.noParameters')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {templateParams.map(({ param, index }) => (
              <div
                key={param.key}
                className="flex flex-col gap-1.5 p-2.5"
                style={{
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {getParameterDisplayLabel(param, t)}
                  </span>
                  {param.unit ? (
                    <span
                      className="font-mono-tabular text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {param.unit}
                    </span>
                  ) : null}
                </div>

                {param.type === 'percent' ? (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Number(param.value) || 0}
                        onChange={(e) => handleParamValueChange(index, e.target.value)}
                        className="flex-1 accent-[var(--accent-primary)]"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={param.value}
                        onChange={(e) => handleParamValueChange(index, e.target.value)}
                        className="hz-input font-mono-tabular w-16 text-right"
                        style={{ minHeight: '30px' }}
                      />
                    </div>
                    <ProgressBar compact value={Number(param.value) || 0} />
                  </div>
                ) : (
                  <input
                    type={param.type === 'number' ? 'number' : 'text'}
                    className={`hz-input ${param.type === 'number' ? 'font-mono-tabular' : ''}`}
                    value={param.value}
                    onChange={(e) => handleParamValueChange(index, e.target.value)}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* UAV / FPV Hardware Kit Components */}
      <div
        className="flex flex-col gap-2.5 pt-3"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span
              className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
              style={{ color: 'var(--text-muted)' }}
            >
              {t('resource.kitSectionTitle')}
            </span>
            {kitSummary ? (
              <span
                className="font-mono-tabular text-[11px]"
                style={{
                  color:
                    kitSummary.actual >= kitSummary.required
                      ? 'var(--status-clear)'
                      : 'var(--status-warning)',
                }}
              >
                {kitSummary.actual}/{kitSummary.required} ({kitSummary.percent}%)
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              className="hz-btn"
              style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
              onClick={() => handleLoadKitPreset('flyeye')}
            >
              {t('resource.kitPresetFlyEye')}
            </button>
            <button
              type="button"
              className="hz-btn"
              style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
              onClick={() => handleLoadKitPreset('fpv7')}
            >
              {t('resource.kitPresetFpv')}
            </button>
            <button
              type="button"
              className="hz-btn"
              style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
              onClick={() => handleLoadKitPreset('warmate')}
            >
              {t('resource.kitPresetWarmate')}
            </button>
            <button
              type="button"
              className="hz-btn"
              style={{ minHeight: '30px', padding: '0 8px', fontSize: '11px' }}
              onClick={handleAddKitComponent}
            >
              <Plus size={12} />
              <span>{t('resource.kitAddComponent')}</span>
            </button>
          </div>
        </div>

        {kitList.length === 0 ? (
          <div className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
            {t('resource.kitEmptyHint')}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {kitList.map((comp, idx) => (
              <div
                key={comp.id}
                className="grid grid-cols-1 gap-2 p-2.5 sm:grid-cols-12 sm:items-end"
                style={{
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-inset)',
                }}
              >
                <label className="flex flex-col gap-1 sm:col-span-4">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {t('resource.kitComponentName')}
                  </span>
                  <input
                    type="text"
                    className="hz-input"
                    value={comp.name}
                    onChange={(e) =>
                      handleUpdateKitComponent(idx, { name: e.target.value })
                    }
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {t('resource.kitActualQty')}
                  </span>
                  <input
                    type="number"
                    min={0}
                    className="hz-input font-mono-tabular text-right"
                    value={comp.actualQty}
                    onChange={(e) =>
                      handleUpdateKitComponent(idx, {
                        actualQty: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {t('resource.kitRequiredQty')}
                  </span>
                  <input
                    type="number"
                    min={1}
                    className="hz-input font-mono-tabular text-right"
                    value={comp.requiredQty}
                    onChange={(e) =>
                      handleUpdateKitComponent(idx, {
                        requiredQty: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-1">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {t('categories.fieldUnit')}
                  </span>
                  <input
                    type="text"
                    className="hz-input font-mono-tabular"
                    value={comp.unit}
                    onChange={(e) =>
                      handleUpdateKitComponent(idx, { unit: e.target.value })
                    }
                  />
                </label>

                <div className="flex items-end gap-1.5 sm:col-span-3">
                  <label className="flex flex-1 flex-col gap-1">
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {t('resource.condition')}
                    </span>
                    <select
                      className="hz-select"
                      value={comp.condition}
                      onChange={(e) =>
                        handleUpdateKitComponent(idx, {
                          condition: e.target.value as TechnicalCondition,
                        })
                      }
                    >
                      {CONDITIONS.map((c) => (
                        <option key={c} value={c}>
                          {t(`conditions.${c}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="hz-btn hz-btn-icon hz-btn-danger"
                    onClick={() => handleRemoveKitComponent(idx)}
                    aria-label={t('app.delete')}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom User-Defined Attributes */}
      <div
        className="flex flex-col gap-2.5 pt-3"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div
            className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('resource.customAttributes')}
          </div>
          <button
            type="button"
            className="hz-btn"
            onClick={handleAddCustomAttribute}
          >
            <Plus size={14} />
            <span>{t('resource.addCustomAttribute')}</span>
          </button>
        </div>

        {customParams.map(({ param, index }) => (
          <div
            key={param.key}
            className="grid grid-cols-1 gap-2 p-2.5 sm:grid-cols-12 sm:items-end"
            style={{
              borderRadius: 'var(--radius-control)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--surface-inset)',
            }}
          >
            <label className="flex flex-col gap-1 sm:col-span-4">
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {t('resource.attributeKey')}
              </span>
              <input
                type="text"
                className="hz-input"
                value={param.customLabel ?? ''}
                onChange={(e) =>
                  handleCustomAttributeMetaChange(index, { customLabel: e.target.value })
                }
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-3">
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {t('resource.attributeType')}
              </span>
              <select
                className="hz-select"
                value={param.type}
                onChange={(e) =>
                  handleCustomAttributeMetaChange(index, {
                    type: e.target.value as PropertyValueType,
                  })
                }
              >
                <option value="text">{t('resource.attributeTypeText')}</option>
                <option value="number">{t('resource.attributeTypeNumber')}</option>
                <option value="percent">{t('resource.attributeTypePercent')}</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 sm:col-span-3">
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {t('resource.attributeValue')}
              </span>
              <input
                type={param.type === 'text' ? 'text' : 'number'}
                min={param.type === 'percent' ? 0 : undefined}
                max={param.type === 'percent' ? 100 : undefined}
                className={`hz-input ${param.type !== 'text' ? 'font-mono-tabular' : ''}`}
                value={param.value}
                onChange={(e) => handleParamValueChange(index, e.target.value)}
              />
            </label>

            <div className="flex items-end gap-1.5 sm:col-span-2">
              <label className="flex flex-1 flex-col gap-1">
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {t('categories.fieldUnit')}
                </span>
                <input
                  type="text"
                  className="hz-input font-mono-tabular"
                  value={param.unit ?? ''}
                  onChange={(e) =>
                    handleCustomAttributeMetaChange(index, { unit: e.target.value })
                  }
                />
              </label>
              <button
                type="button"
                className="hz-btn hz-btn-icon hz-btn-danger"
                onClick={() => handleRemoveParameter(index)}
                aria-label={t('app.delete')}
                title={t('app.delete')}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Notes */}
      <label className="flex flex-col gap-1">
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          {t('resource.notes')}
        </span>
        <textarea
          rows={2}
          className="hz-textarea"
          value={draft.notes ?? ''}
          onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
        />
      </label>
    </ModalDialog>
  );
}
