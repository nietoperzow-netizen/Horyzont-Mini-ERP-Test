import { useMemo } from 'react';
import { ArrowDown, ArrowUp, Columns2, LayoutGrid, Plus, RotateCcw, Search, Table2, X } from 'lucide-react';
import type {
  CategoryDefinition,
  DashboardFilterState,
  DashboardViewMode,
  OrgUnitNode,
  ResourceItem,
  SortField,
} from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { getCategoryDisplayName } from '../../categories/categoryService';
import { ResourceCard } from '../../resources/components/ResourceCard';
import { buildIndentedUnitOptions, ResourceTable } from '../../resources/components/ResourceTable';
import type { ResourceUnitAssignmentInfo } from '../../units/unitService';

interface DashboardViewProps {
  resources: ResourceItem[];
  totalCount: number;
  categories: CategoryDefinition[];
  units: OrgUnitNode[];
  resourceUnitLookup: Map<string, ResourceUnitAssignmentInfo[]>;
  filters: DashboardFilterState;
  viewMode: DashboardViewMode;
  onFiltersChange: (next: DashboardFilterState) => void;
  onViewModeChange: (mode: DashboardViewMode) => void;
  onAddResource: () => void;
  onEditResource: (resource: ResourceItem) => void;
  onDeleteResource: (resource: ResourceItem) => void;
  onQuickPatchResource: (
    resource: ResourceItem,
    patch: Partial<Pick<ResourceItem, 'quantity' | 'condition' | 'status'>>,
  ) => void;
  onAssignResourceUnit: (resourceId: string, unitId: string | null) => void;
  onResetSeed: () => void;
}

export function DashboardView({
  resources,
  totalCount,
  categories,
  units,
  resourceUnitLookup,
  filters,
  viewMode,
  onFiltersChange,
  onViewModeChange,
  onAddResource,
  onEditResource,
  onDeleteResource,
  onQuickPatchResource,
  onAssignResourceUnit,
  onResetSeed,
}: DashboardViewProps) {
  const { t } = useI18n();
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const filterUnitOptions = useMemo(
    () => buildIndentedUnitOptions(units.filter((u) => u.echelon !== 'role_slot')),
    [units],
  );

  const handleSortField = (field: SortField) => {
    if (filters.sortField === field) {
      onFiltersChange({
        ...filters,
        sortDirection: filters.sortDirection === 'asc' ? 'desc' : 'asc',
      });
    } else {
      onFiltersChange({
        ...filters,
        sortField: field,
        sortDirection: field === 'quantity' || field === 'updatedAt' ? 'desc' : 'asc',
      });
    }
  };

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.categoryId !== 'all' ||
    filters.unitId !== 'all';

  return (
    <section className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 p-4 md:p-5">
      {/* Toolbar Header */}
      <div
        className="flex flex-col gap-3 pb-3"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1
              className="font-display m-0 text-[16px] font-semibold tracking-[-0.01em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {t('dashboard.title')}
            </h1>
            <span style={{ color: 'var(--text-subtle)' }}>·</span>
            <span
              className="font-mono-tabular text-[12px]"
              style={{ color: 'var(--text-muted)' }}
            >
              {t('dashboard.totalMatching', {
                count: resources.length,
                total: totalCount,
              })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Desktop switcher includes Split | Cards | Table */}
            <div className="hidden lg:block">
              <SegmentedControl<DashboardViewMode>
                ariaLabel={t('dashboard.viewMode')}
                value={viewMode}
                onChange={onViewModeChange}
                options={[
                  {
                    value: 'split',
                    label: t('dashboard.viewSplit'),
                    icon: <Columns2 size={14} />,
                  },
                  {
                    value: 'cards',
                    label: t('dashboard.viewCards'),
                    icon: <LayoutGrid size={14} />,
                  },
                  {
                    value: 'table',
                    label: t('dashboard.viewTable'),
                    icon: <Table2 size={14} />,
                  },
                ]}
              />
            </div>

            {/* Mobile / Tablet switcher: Cards | Table */}
            <div className="lg:hidden">
              <SegmentedControl<'cards' | 'table'>
                ariaLabel={t('dashboard.viewMode')}
                value={viewMode === 'table' ? 'table' : 'cards'}
                onChange={onViewModeChange}
                options={[
                  {
                    value: 'cards',
                    label: t('dashboard.viewCards'),
                    icon: <LayoutGrid size={14} />,
                  },
                  {
                    value: 'table',
                    label: t('dashboard.viewTable'),
                    icon: <Table2 size={14} />,
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Filter, Search, Unit, and Sort Controls */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={filters.query}
              onChange={(e) =>
                onFiltersChange({ ...filters, query: e.target.value })
              }
              placeholder={t('dashboard.searchPlaceholder')}
              aria-label={t('dashboard.searchPlaceholder')}
              className="hz-input pr-9 pl-9"
            />
            {filters.query ? (
              <button
                type="button"
                onClick={() => onFiltersChange({ ...filters, query: '' })}
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center border-0 bg-transparent p-0"
                style={{ color: 'var(--text-muted)' }}
                aria-label={t('dashboard.clearFilters')}
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          <div className="md:col-span-3">
            <select
              value={filters.categoryId}
              onChange={(e) =>
                onFiltersChange({ ...filters, categoryId: e.target.value })
              }
              aria-label={t('dashboard.categoryFilter')}
              className="hz-select"
            >
              <option value="all">{t('dashboard.allCategories')}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryDisplayName(cat, t)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={filters.unitId}
              onChange={(e) =>
                onFiltersChange({ ...filters, unitId: e.target.value })
              }
              aria-label={t('dashboard.unitFilter')}
              className="hz-select"
            >
              <option value="all">{t('dashboard.allUnits')}</option>
              <option value="unassigned">{t('dashboard.unassignedUnits')}</option>
              {filterUnitOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <select
              value={`${filters.sortField}:${filters.sortDirection}`}
              onChange={(e) => {
                const [field, dir] = e.target.value.split(':') as [
                  SortField,
                  'asc' | 'desc',
                ];
                onFiltersChange({
                  ...filters,
                  sortField: field,
                  sortDirection: dir,
                });
              }}
              aria-label={t('dashboard.sortLabel')}
              className="hz-select flex-1"
            >
              <option value="updatedAt:desc">{t('dashboard.sortUpdatedDesc')}</option>
              <option value="name:asc">{t('dashboard.sortNameAsc')}</option>
              <option value="name:desc">{t('dashboard.sortNameDesc')}</option>
              <option value="category:asc">{t('dashboard.sortCategory')}</option>
              <option value="quantity:desc">{t('dashboard.sortQuantityDesc')}</option>
              <option value="quantity:asc">{t('dashboard.sortQuantityAsc')}</option>
              <option value="status:asc">{t('dashboard.sortStatus')}</option>
            </select>

            <button
              type="button"
              className="hz-btn hz-btn-icon"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  sortDirection: filters.sortDirection === 'asc' ? 'desc' : 'asc',
                })
              }
              title={t('dashboard.sortLabel')}
              aria-label={t('dashboard.sortLabel')}
            >
              {filters.sortDirection === 'asc' ? (
                <ArrowUp size={14} />
              ) : (
                <ArrowDown size={14} />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {resources.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-3 p-10 text-center"
          style={{
            borderRadius: 'var(--radius-control)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--surface-primary)',
          }}
        >
          <div
            className="font-display text-[14px] font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {t('dashboard.emptyTitle')}
          </div>
          <p
            className="m-0 max-w-md text-[12px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('dashboard.emptyDescription')}
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
            {hasActiveFilters ? (
              <button
                type="button"
                className="hz-btn"
                onClick={() =>
                  onFiltersChange({
                    ...filters,
                    query: '',
                    categoryId: 'all',
                    unitId: 'all',
                  })
                }
              >
                <X size={14} />
                <span>{t('dashboard.clearFilters')}</span>
              </button>
            ) : null}
            <button type="button" className="hz-btn hz-btn-primary" onClick={onAddResource}>
              <Plus size={14} />
              <span>{t('nav.addResource')}</span>
            </button>
            {totalCount === 0 ? (
              <button type="button" className="hz-btn" onClick={onResetSeed}>
                <RotateCcw size={14} />
                <span>{t('dashboard.seedDataset')}</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Split View (Cards alongside Table) */}
          {viewMode === 'split' ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
              <div className="flex flex-col gap-3 lg:col-span-5">
                <div
                  className="font-display text-[11px] font-semibold uppercase tracking-[0.05em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t('dashboard.cardsHeading')}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {resources.map((resource) => (
                    <ResourceCard
                      key={resource.id}
                      resource={resource}
                      category={categoryMap.get(resource.categoryId)}
                      unitAssignments={resourceUnitLookup.get(resource.id)}
                      onEdit={onEditResource}
                      onDelete={onDeleteResource}
                      onQuickPatch={onQuickPatchResource}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 lg:col-span-7">
                <div
                  className="font-display hidden text-[11px] font-semibold uppercase tracking-[0.05em] lg:block"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t('dashboard.tableHeading')}
                </div>
                <div className="hidden lg:block">
                  <ResourceTable
                    resources={resources}
                    categories={categories}
                    units={units}
                    resourceUnitLookup={resourceUnitLookup}
                    sortField={filters.sortField}
                    sortDirection={filters.sortDirection}
                    onSort={handleSortField}
                    onEdit={onEditResource}
                    onDelete={onDeleteResource}
                    onQuickPatch={onQuickPatchResource}
                    onAssignUnit={onAssignResourceUnit}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* Full Cards View */}
          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {resources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  category={categoryMap.get(resource.categoryId)}
                  unitAssignments={resourceUnitLookup.get(resource.id)}
                  onEdit={onEditResource}
                  onDelete={onDeleteResource}
                  onQuickPatch={onQuickPatchResource}
                />
              ))}
            </div>
          ) : null}

          {/* Full Table View */}
          {viewMode === 'table' ? (
            <ResourceTable
              resources={resources}
              categories={categories}
              units={units}
              resourceUnitLookup={resourceUnitLookup}
              sortField={filters.sortField}
              sortDirection={filters.sortDirection}
              onSort={handleSortField}
              onEdit={onEditResource}
              onDelete={onDeleteResource}
              onQuickPatch={onQuickPatchResource}
              onAssignUnit={onAssignResourceUnit}
            />
          ) : null}
        </>
      )}
    </section>
  );
}
