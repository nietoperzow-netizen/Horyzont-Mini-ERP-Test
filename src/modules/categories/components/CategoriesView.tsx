import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type {
  CategoryDefinition,
  CategoryDraft,
  CategoryIconId,
  PropertyTemplateField,
  PropertyValueType,
  ResourceItem,
  TrackingMode,
} from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { CategoryIcon } from '../../../components/ui/CategoryIcon';
import { ModalDialog } from '../../../components/ui/ModalDialog';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { StatusNotice } from '../../../components/ui/StatusNotice';
import { categoryService, getCategoryDisplayName } from '../categoryService';

interface CategoriesViewProps {
  categories: CategoryDefinition[];
  resources: ResourceItem[];
  onSaveCategory: (
    draft: CategoryDraft,
    existing: CategoryDefinition | null,
  ) => Promise<void>;
  onDeleteCategory: (category: CategoryDefinition) => Promise<void>;
  onBackdropBlocked: () => void;
}

const ICON_CHOICES: CategoryIconId[] = [
  'truck',
  'shield',
  'plane',
  'radar',
  'users',
  'backpack',
  'cpu',
  'fuel',
  'package',
  'wrench',
  'radio',
  'compass',
];

function createEmptyCategoryDraft(): CategoryDraft {
  return {
    customName: '',
    icon: 'package',
    defaultTrackingMode: 'individual',
    defaultUnit: 'szt.',
    isSystem: false,
    propertyTemplates: [],
  };
}

export function CategoriesView({
  categories,
  resources,
  onSaveCategory,
  onDeleteCategory,
  onBackdropBlocked,
}: CategoriesViewProps) {
  const { t } = useI18n();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryDefinition | null>(null);
  const [draft, setDraft] = useState<CategoryDraft>(createEmptyCategoryDraft);
  const [errors, setErrors] = useState<string[]>([]);
  const [viewError, setViewError] = useState<string | null>(null);

  const openNew = () => {
    setEditingCategory(null);
    setDraft(createEmptyCategoryDraft());
    setErrors([]);
    setEditorOpen(true);
  };

  const openEdit = (category: CategoryDefinition) => {
    setEditingCategory(category);
    setDraft({
      id: category.id,
      nameKey: category.nameKey,
      customName: category.customName ?? getCategoryDisplayName(category, t),
      icon: category.icon,
      defaultTrackingMode: category.defaultTrackingMode,
      defaultUnit: category.defaultUnit,
      isSystem: category.isSystem,
      propertyTemplates: category.propertyTemplates.map((p) => ({ ...p })),
    });
    setErrors([]);
    setEditorOpen(true);
  };

  const handleAddTemplateField = () => {
    const newField: PropertyTemplateField = {
      key: `field_${Date.now().toString(36)}`,
      customLabel: '',
      type: 'text',
      unit: '',
    };
    setDraft((prev) => ({
      ...prev,
      propertyTemplates: [...prev.propertyTemplates, newField],
    }));
  };

  const handleUpdateField = (
    index: number,
    patch: Partial<PropertyTemplateField>,
  ) => {
    setDraft((prev) => {
      const next = [...prev.propertyTemplates];
      const current = next[index];
      if (!current) return prev;
      next[index] = {
        ...current,
        ...patch,
        unit:
          patch.type === 'percent' && !current.unit
            ? '%'
            : patch.unit ?? current.unit,
      };
      return { ...prev, propertyTemplates: next };
    });
  };

  const handleRemoveField = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      propertyTemplates: prev.propertyTemplates.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async () => {
    const validation = categoryService.validateDraft(draft);
    if (!validation.valid) {
      setErrors(validation.issues.map((i) => t(i.messageKey)));
      return;
    }
    setErrors([]);
    await onSaveCategory(draft, editingCategory);
    setEditorOpen(false);
  };

  const handleDelete = async (category: CategoryDefinition) => {
    setViewError(null);
    const assigned = resources.filter((r) => r.categoryId === category.id).length;
    if (assigned > 0) {
      setViewError(t('categories.deleteErrorInUse', { count: assigned }));
      return;
    }
    await onDeleteCategory(category);
  };

  return (
    <section className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 md:p-5">
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-3"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div>
          <h1
            className="font-display m-0 text-[16px] font-semibold tracking-[-0.01em]"
            style={{ color: 'var(--text-primary)' }}
          >
            {t('categories.title')}
          </h1>
          <p className="m-0 mt-0.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {t('categories.subtitle')}
          </p>
        </div>

        <button type="button" className="hz-btn hz-btn-primary" onClick={openNew}>
          <Plus size={16} />
          <span>{t('categories.newCategory')}</span>
        </button>
      </div>

      {viewError ? (
        <StatusNotice variant="danger">{viewError}</StatusNotice>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const count = resources.filter((r) => r.categoryId === cat.id).length;
          return (
            <article key={cat.id} className="hz-card flex flex-col justify-between gap-3 p-4">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center"
                      style={{
                        borderRadius: 'var(--radius-control)',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--surface-inset)',
                      }}
                    >
                      <CategoryIcon icon={cat.icon} size={16} />
                    </div>
                    <div className="min-w-0">
                      <h3
                        className="m-0 truncate text-[13px] font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {getCategoryDisplayName(cat, t)}
                      </h3>
                      <div
                        className="font-mono-tabular mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span>
                          {cat.isSystem
                            ? t('categories.systemTag')
                            : t('categories.customTag')}
                        </span>
                        <span style={{ color: 'var(--text-subtle)' }}>·</span>
                        <span>{t('categories.inUseCount', { count })}</span>
                        <span style={{ color: 'var(--text-subtle)' }}>·</span>
                        <span>{cat.defaultUnit}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      className="hz-btn hz-btn-icon"
                      onClick={() => openEdit(cat)}
                      title={t('app.edit')}
                      aria-label={`${t('app.edit')} ${getCategoryDisplayName(cat, t)}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="hz-btn hz-btn-icon hz-btn-danger"
                      onClick={() => handleDelete(cat)}
                      title={t('app.delete')}
                      aria-label={`${t('app.delete')} ${getCategoryDisplayName(cat, t)}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div
                  className="flex flex-col gap-1 pt-2 text-[11px]"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
                    {t('categories.templatesLabel')}
                  </div>
                  {cat.propertyTemplates.length === 0 ? (
                    <span style={{ color: 'var(--text-subtle)' }}>
                      {t('resource.noParameters')}
                    </span>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {cat.propertyTemplates.map((tpl) => (
                        <div
                          key={tpl.key}
                          className="flex items-center justify-between gap-2"
                        >
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {tpl.customLabel ||
                              (tpl.labelKey ? t(tpl.labelKey) : tpl.key)}
                          </span>
                          <span
                            className="font-mono-tabular text-[10px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {tpl.type}
                            {tpl.unit ? ` · ${tpl.unit}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Category Editor Modal */}
      <ModalDialog
        open={editorOpen}
        title={
          editingCategory
            ? t('categories.editCategory')
            : t('categories.newCategory')
        }
        maxWidthClass="max-w-[800px]"
        disableBackdropClose
        onBackdropBlocked={onBackdropBlocked}
        onClose={() => setEditorOpen(false)}
        footerActions={
          <>
            <button
              type="button"
              className="hz-btn"
              onClick={() => setEditorOpen(false)}
            >
              {t('app.cancel')}
            </button>
            <button
              type="button"
              className="hz-btn hz-btn-primary"
              onClick={handleSubmit}
            >
              {t('app.save')}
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('categories.nameLabel')} *
            </span>
            <input
              type="text"
              className="hz-input"
              value={draft.customName ?? ''}
              onChange={(e) => setDraft({ ...draft, customName: e.target.value })}
            />
          </label>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('categories.iconLabel')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ICON_CHOICES.map((iconId) => {
                const selected = draft.icon === iconId;
                return (
                  <button
                    key={iconId}
                    type="button"
                    onClick={() => setDraft({ ...draft, icon: iconId })}
                    className="hz-btn hz-btn-icon"
                    style={{
                      backgroundColor: selected
                        ? 'var(--accent-primary)'
                        : 'var(--surface-inset)',
                      color: selected
                        ? 'var(--accent-primary-fg)'
                        : 'var(--text-primary)',
                      borderColor: selected
                        ? 'var(--accent-primary)'
                        : 'var(--border-subtle)',
                    }}
                    aria-label={iconId}
                  >
                    <CategoryIcon icon={iconId} size={16} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('categories.defaultTrackingLabel')}
            </span>
            <SegmentedControl<TrackingMode>
              fullWidth
              ariaLabel={t('categories.defaultTrackingLabel')}
              value={draft.defaultTrackingMode}
              onChange={(mode) =>
                setDraft({ ...draft, defaultTrackingMode: mode })
              }
              options={[
                { value: 'individual', label: t('resource.trackingIndividual') },
                { value: 'quantity', label: t('resource.trackingQuantity') },
              ]}
            />
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('categories.defaultUnitLabel')} *
            </span>
            <input
              type="text"
              className="hz-input font-mono-tabular"
              value={draft.defaultUnit}
              onChange={(e) => setDraft({ ...draft, defaultUnit: e.target.value })}
            />
          </label>
        </div>

        <div
          className="flex flex-col gap-2.5 pt-3"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
              style={{ color: 'var(--text-muted)' }}
            >
              {t('categories.templatesLabel')}
            </span>
            <button
              type="button"
              className="hz-btn"
              onClick={handleAddTemplateField}
            >
              <Plus size={14} />
              <span>{t('categories.addTemplateField')}</span>
            </button>
          </div>

          {draft.propertyTemplates.map((field, index) => (
            <div
              key={field.key}
              className="grid grid-cols-1 gap-2 p-2.5 sm:grid-cols-12 sm:items-end"
              style={{
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--surface-inset)',
              }}
            >
              <label className="flex flex-col gap-1 sm:col-span-5">
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {t('categories.fieldLabel')}
                </span>
                <input
                  type="text"
                  className="hz-input"
                  value={
                    field.customLabel ??
                    (field.labelKey ? t(field.labelKey) : field.key)
                  }
                  onChange={(e) =>
                    handleUpdateField(index, {
                      customLabel: e.target.value,
                      labelKey: undefined,
                    })
                  }
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-4">
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {t('categories.fieldType')}
                </span>
                <select
                  className="hz-select"
                  value={field.type}
                  onChange={(e) =>
                    handleUpdateField(index, {
                      type: e.target.value as PropertyValueType,
                    })
                  }
                >
                  <option value="text">{t('resource.attributeTypeText')}</option>
                  <option value="number">{t('resource.attributeTypeNumber')}</option>
                  <option value="percent">{t('resource.attributeTypePercent')}</option>
                </select>
              </label>

              <div className="flex items-end gap-1.5 sm:col-span-3">
                <label className="flex flex-1 flex-col gap-1">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {t('categories.fieldUnit')}
                  </span>
                  <input
                    type="text"
                    className="hz-input font-mono-tabular"
                    value={field.unit ?? ''}
                    onChange={(e) =>
                      handleUpdateField(index, { unit: e.target.value })
                    }
                  />
                </label>
                <button
                  type="button"
                  className="hz-btn hz-btn-icon hz-btn-danger"
                  onClick={() => handleRemoveField(index)}
                  aria-label={t('app.delete')}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </ModalDialog>
    </section>
  );
}
