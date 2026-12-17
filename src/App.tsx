/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CategoryDefinition,
  CategoryDraft,
  DashboardFilterState,
  DashboardViewMode,
  ErpDataSnapshot,
  OrgUnitDraft,
  OrgUnitNode,
  ResourceDraft,
  ResourceItem,
  ThemeMode,
  UiPreferences,
  UnitsLayoutMode,
  UnitTemplateDefinition,
  UnitTemplateDraft,
} from './contracts/erp';
import { applyFontPreset, type FontPresetId } from './lib/config/typography';
import { I18nProvider, useI18n, type Locale } from './lib/i18n';
import { createFullSeedBundle, createSeedUnits } from './infrastructure/seed/defaultUnits';
import { erpRepository } from './infrastructure/storage/indexedDbRepository';
import {
  loadPreferences,
  savePreferences,
} from './infrastructure/storage/preferencesStorage';
import { categoryService, getCategoryDisplayName } from './modules/categories/categoryService';
import { CategoriesView } from './modules/categories/components/CategoriesView';
import { DashboardView } from './modules/dashboard/components/DashboardView';
import { filterAndSortResources } from './modules/dashboard/filterSort';
import { DeleteResourceModal } from './modules/resources/components/DeleteResourceModal';
import { ResourceEditorModal } from './modules/resources/components/ResourceEditorModal';
import { resourceService } from './modules/resources/resourceService';
import { OptionsModal } from './modules/settings/components/OptionsModal';
import { UnitsView } from './modules/units/components/UnitsView';
import { buildResourceUnitLookup, unitService } from './modules/units/unitService';
import { getTemplateDisplayName, unitTemplateService } from './modules/units/unitTemplateService';
import { AppShell, type ActiveSection } from './components/layout/AppShell';
import { ToastBanner } from './components/ui/ToastBanner';

function applyThemeClass(theme: ThemeMode): void {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

interface WorkspaceProps {
  prefs: UiPreferences;
  onUpdatePrefs: (patch: Partial<UiPreferences>) => void;
}

function ErpWorkspace({ prefs, onUpdatePrefs }: WorkspaceProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryDefinition[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [units, setUnits] = useState<OrgUnitNode[]>([]);
  const [unitTemplates, setUnitTemplates] = useState<UnitTemplateDefinition[]>([]);
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [filters, setFilters] = useState<DashboardFilterState>({
    query: '',
    categoryId: 'all',
    unitId: 'all',
    sortField: 'updatedAt',
    sortDirection: 'desc',
  });

  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceItem | null>(null);
  const [deletingResource, setDeletingResource] = useState<ResourceItem | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  useEffect(() => {
    let active = true;
    erpRepository
      .initialize(createFullSeedBundle)
      .then((initial) => {
        if (!active) return;
        setCategories(initial.categories);
        setResources(initial.resources);
        setUnits(initial.units);
        setUnitTemplates(initial.unitTemplates);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resourceUnitLookup = useMemo(
    () => buildResourceUnitLookup(units),
    [units],
  );

  const visibleResources = useMemo(
    () =>
      filterAndSortResources(
        resources,
        categories,
        filters,
        t,
        resourceUnitLookup,
      ),
    [resources, categories, filters, t, resourceUnitLookup],
  );

  const handleOpenNewResource = () => {
    setEditingResource(null);
    setResourceModalOpen(true);
  };

  const handleOpenEditResource = (resource: ResourceItem) => {
    setEditingResource(resource);
    setResourceModalOpen(true);
  };

  const handleAssignResourceUnit = async (
    resourceId: string,
    targetUnitId: string | null,
  ) => {
    const nextUnits = await unitService.reassignResourceToUnit(
      resourceId,
      targetUnitId,
      units,
    );
    setUnits(nextUnits);
    showToast(t('units.savedAssignmentToast', { id: resourceId }));
  };

  const handleSaveResource = async (
    draft: ResourceDraft,
    existing: ResourceItem | null,
    targetUnitId: string | null,
  ) => {
    let savedId: string;
    if (existing) {
      const updated = await resourceService.updateResource(existing, draft);
      setResources((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      savedId = updated.id;
      showToast(t('resource.updatedToast', { id: updated.id }));
    } else {
      const created = await resourceService.createResource(
        draft,
        resources.map((r) => r.id),
      );
      setResources((prev) => [created, ...prev]);
      savedId = created.id;
      showToast(t('resource.createdToast', { id: created.id }));
    }

    const currentUnitId = resourceUnitLookup.get(savedId)?.[0]?.unitId ?? null;
    if (currentUnitId !== targetUnitId) {
      const nextUnits = await unitService.reassignResourceToUnit(
        savedId,
        targetUnitId,
        units,
      );
      setUnits(nextUnits);
    }
  };

  const handleQuickPatchResource = async (
    resource: ResourceItem,
    patch: Partial<Pick<ResourceItem, 'quantity' | 'condition' | 'status'>>,
  ) => {
    const updated = await resourceService.patchResource(resource, patch);
    setResources((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleConfirmDeleteResource = async (resource: ResourceItem) => {
    await resourceService.removeResource(resource.id);
    setResources((prev) => prev.filter((r) => r.id !== resource.id));
    const affectedUnits = units.filter((u) =>
      u.assignedResourceIds.includes(resource.id),
    );
    if (affectedUnits.length > 0) {
      const updatedUnits = await Promise.all(
        affectedUnits.map((u) =>
          unitService.updateUnit(u, {
            ...u,
            assignedResourceIds: u.assignedResourceIds.filter((id) => id !== resource.id),
          }),
        ),
      );
      const updatedMap = new Map(updatedUnits.map((u) => [u.id, u]));
      setUnits((prev) => prev.map((u) => updatedMap.get(u.id) ?? u));
    }
    showToast(t('resource.deletedToast', { id: resource.id }));
  };

  const handleSaveUnit = async (
    draft: OrgUnitDraft,
    existing: OrgUnitNode | null,
  ): Promise<OrgUnitNode> => {
    if (existing) {
      const updated = await unitService.updateUnit(existing, draft);
      setUnits((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(t('units.savedToast', { id: updated.id }));
      return updated;
    }
    const created = await unitService.createUnit(
      draft,
      units.map((u) => u.id),
    );
    setUnits((prev) => [...prev, created]);
    showToast(t('units.savedToast', { id: created.id }));
    return created;
  };

  const handleExpandTemplate = async (options: {
    template: UnitTemplateDefinition;
    parentId: string | null;
    startOrder: number;
    rootName?: string;
    callsignPrefix?: string;
  }): Promise<OrgUnitNode> => {
    const { createdNodes, rootUnit } = await unitTemplateService.expandTemplateIntoUnits({
      ...options,
      existingUnits: units,
      t,
    });
    setUnits((prev) => [...prev, ...createdNodes]);
    showToast(
      t('units.templates.expandedToast', {
        name: rootUnit.name,
        count: createdNodes.length,
      }),
    );
    return rootUnit;
  };

  const handleDeleteUnit = async (unit: OrgUnitNode) => {
    const deletedIds = await unitService.removeUnitCascade(unit.id, units);
    const idSet = new Set(deletedIds);
    setUnits((prev) => prev.filter((u) => !idSet.has(u.id)));
    showToast(t('units.deletedToast', { id: unit.id }));
  };

  const handleSeedLightInfantry = async () => {
    const nextUnits = await erpRepository.replaceUnits(createSeedUnits());
    setUnits(nextUnits);
    showToast(t('units.seededToast'));
  };

  const handleSaveUnitTemplate = async (
    draft: UnitTemplateDraft,
    existing: UnitTemplateDefinition | null,
  ): Promise<UnitTemplateDefinition> => {
    if (existing) {
      const updated = await unitTemplateService.updateTemplate(existing, draft);
      setUnitTemplates((prev) =>
        prev.map((tpl) => (tpl.id === updated.id ? updated : tpl)),
      );
      showToast(
        t('units.templates.savedToast', {
          name: getTemplateDisplayName(updated, t),
        }),
      );
      return updated;
    }
    const created = await unitTemplateService.createTemplate(
      draft,
      unitTemplates.map((tpl) => tpl.id),
    );
    setUnitTemplates((prev) => [...prev, created]);
    showToast(
      t('units.templates.savedToast', {
        name: getTemplateDisplayName(created, t),
      }),
    );
    return created;
  };

  const handleDeleteUnitTemplate = async (template: UnitTemplateDefinition) => {
    await unitTemplateService.removeTemplate(template.id);
    setUnitTemplates((prev) => prev.filter((tpl) => tpl.id !== template.id));
    showToast(
      t('units.templates.deletedToast', {
        name: getTemplateDisplayName(template, t),
      }),
    );
  };

  const handleSaveCategory = async (
    draft: CategoryDraft,
    existing: CategoryDefinition | null,
  ) => {
    if (existing) {
      const updated = await categoryService.updateCategory(existing, draft);
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast(
        t('categories.savedToast', { name: getCategoryDisplayName(updated, t) }),
      );
    } else {
      const created = await categoryService.createCategory(draft);
      setCategories((prev) => [...prev, created]);
      showToast(
        t('categories.savedToast', { name: getCategoryDisplayName(created, t) }),
      );
    }
  };

  const handleDeleteCategory = async (category: CategoryDefinition) => {
    await categoryService.removeCategory(category.id, resources);
    setCategories((prev) => prev.filter((c) => c.id !== category.id));
    showToast(
      t('categories.deletedToast', { name: getCategoryDisplayName(category, t) }),
    );
  };

  const handleExportJson = async () => {
    const snapshot = await erpRepository.exportSnapshot();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `horyzont-mini-erp-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(t('settings.exportToast'));
  };

  const handleImportJson = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Partial<ErpDataSnapshot>;
      if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.resources)) {
        showToast(t('settings.importErrorToast'));
        return;
      }
      const next = await erpRepository.importSnapshot({
        schemaVersion: parsed.schemaVersion ?? 3,
        exportedAt: parsed.exportedAt ?? new Date().toISOString(),
        categories: parsed.categories,
        resources: parsed.resources,
        units: Array.isArray(parsed.units) ? parsed.units : [],
        unitTemplates: Array.isArray(parsed.unitTemplates)
          ? parsed.unitTemplates
          : undefined,
      });
      setCategories(next.categories);
      setResources(next.resources);
      setUnits(next.units);
      setUnitTemplates(next.unitTemplates);
      showToast(
        t('settings.importToast', {
          resources: next.resources.length,
          categories: next.categories.length,
        }),
      );
    } catch {
      showToast(t('settings.importErrorToast'));
    }
  };

  const handleResetSample = async () => {
    const next = await erpRepository.resetToSeed(createFullSeedBundle);
    setCategories(next.categories);
    setResources(next.resources);
    setUnits(next.units);
    setUnitTemplates(next.unitTemplates);
    setFilters({
      query: '',
      categoryId: 'all',
      unitId: 'all',
      sortField: 'updatedAt',
      sortDirection: 'desc',
    });
    showToast(t('settings.resetToast'));
  };

  const handleClearAllResources = async () => {
    await erpRepository.clearAllResources();
    setResources([]);
    const clearedUnits = units.map((u) => ({ ...u, assignedResourceIds: [] }));
    await erpRepository.replaceUnits(clearedUnits);
    setUnits(clearedUnits);
    showToast(t('settings.clearToast'));
  };

  const editingResourceUnitId = editingResource
    ? (resourceUnitLookup.get(editingResource.id)?.[0]?.unitId ?? null)
    : null;

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onOpenOptions={() => setOptionsOpen(true)}
      onOpenNewResource={handleOpenNewResource}
      theme={prefs.theme}
      onToggleTheme={() =>
        onUpdatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })
      }
    >
      {loading ? (
        <div
          className="font-mono-tabular flex min-h-[300px] items-center justify-center text-[12px]"
          style={{ color: 'var(--text-muted)' }}
        >
          {t('app.loading')}
        </div>
      ) : activeSection === 'dashboard' ? (
        <DashboardView
          resources={visibleResources}
          totalCount={resources.length}
          categories={categories}
          units={units}
          resourceUnitLookup={resourceUnitLookup}
          filters={filters}
          viewMode={prefs.dashboardViewMode}
          onFiltersChange={setFilters}
          onViewModeChange={(mode: DashboardViewMode) =>
            onUpdatePrefs({ dashboardViewMode: mode })
          }
          onAddResource={handleOpenNewResource}
          onEditResource={handleOpenEditResource}
          onDeleteResource={setDeletingResource}
          onQuickPatchResource={handleQuickPatchResource}
          onAssignResourceUnit={handleAssignResourceUnit}
          onResetSeed={handleResetSample}
        />
      ) : activeSection === 'units' ? (
        <UnitsView
          units={units}
          resources={resources}
          categories={categories}
          unitTemplates={unitTemplates}
          layoutMode={prefs.unitsLayoutMode}
          onLayoutModeChange={(mode: UnitsLayoutMode) =>
            onUpdatePrefs({ unitsLayoutMode: mode })
          }
          onSaveUnit={handleSaveUnit}
          onExpandTemplate={handleExpandTemplate}
          onDeleteUnit={handleDeleteUnit}
          onSeedLightInfantry={handleSeedLightInfantry}
          onSaveUnitTemplate={handleSaveUnitTemplate}
          onDeleteUnitTemplate={handleDeleteUnitTemplate}
          onBackdropBlocked={() => showToast(t('validation.backdropLockedNotice'))}
        />
      ) : (
        <CategoriesView
          categories={categories}
          resources={resources}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          onBackdropBlocked={() => showToast(t('validation.backdropLockedNotice'))}
        />
      )}

      <ResourceEditorModal
        open={resourceModalOpen}
        editingResource={editingResource}
        categories={categories}
        units={units}
        assignedUnitId={editingResourceUnitId}
        onClose={() => {
          setResourceModalOpen(false);
          setEditingResource(null);
        }}
        onSave={handleSaveResource}
        onBackdropBlocked={() => showToast(t('validation.backdropLockedNotice'))}
      />

      <DeleteResourceModal
        resource={deletingResource}
        onClose={() => setDeletingResource(null)}
        onConfirm={handleConfirmDeleteResource}
      />

      <OptionsModal
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        theme={prefs.theme}
        onThemeChange={(theme) => onUpdatePrefs({ theme })}
        fontPreset={prefs.fontPreset}
        onFontPresetChange={(fontPreset: FontPresetId) =>
          onUpdatePrefs({ fontPreset })
        }
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetSample={handleResetSample}
        onClearAllResources={handleClearAllResources}
      />

      <ToastBanner message={toastMessage} />
    </AppShell>
  );
}

export default function App() {
  const [prefs, setPrefs] = useState<UiPreferences>(() => loadPreferences());

  useEffect(() => {
    applyThemeClass(prefs.theme);
    applyFontPreset(prefs.fontPreset);
    document.documentElement.lang = prefs.locale;
    savePreferences(prefs);
  }, [prefs]);

  const updatePrefs = useCallback((patch: Partial<UiPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <I18nProvider
      initialLocale={prefs.locale}
      onLocaleChange={(locale: Locale) => updatePrefs({ locale })}
    >
      <ErpWorkspace prefs={prefs} onUpdatePrefs={updatePrefs} />
    </I18nProvider>
  );
}
