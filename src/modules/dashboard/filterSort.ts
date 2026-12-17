import type {
  CategoryDefinition,
  DashboardFilterState,
  ResourceItem,
} from '../../contracts/erp';
import { getCategoryDisplayName } from '../categories/categoryService';
import { getParameterDisplayLabel } from '../resources/resourceService';
import type { ResourceUnitAssignmentInfo } from '../units/unitService';

export function filterAndSortResources(
  resources: ResourceItem[],
  categories: CategoryDefinition[],
  filters: DashboardFilterState,
  t: (key: string) => string,
  resourceUnitLookup?: Map<string, ResourceUnitAssignmentInfo[]>,
): ResourceItem[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const query = filters.query.trim().toLowerCase();

  const filtered = resources.filter((item) => {
    if (filters.categoryId !== 'all' && item.categoryId !== filters.categoryId) {
      return false;
    }

    const assignments = resourceUnitLookup?.get(item.id) ?? [];
    if (filters.unitId && filters.unitId !== 'all') {
      if (filters.unitId === 'unassigned') {
        if (assignments.length > 0) return false;
      } else {
        const matchesUnitSubtree = assignments.some((a) =>
          a.ancestorIds.includes(filters.unitId),
        );
        if (!matchesUnitSubtree) return false;
      }
    }

    if (!query) return true;

    const categoryName = getCategoryDisplayName(categoryMap.get(item.categoryId), t).toLowerCase();
    const statusText = t(`statuses.${item.status}`).toLowerCase();
    const conditionText = t(`conditions.${item.condition}`).toLowerCase();
    const unitMatch = assignments.some((a) =>
      a.pathLabel.toLowerCase().includes(query),
    );
    const paramsMatch = item.parameters.some((p) => {
      const label = getParameterDisplayLabel(p, t).toLowerCase();
      return (
        label.includes(query) ||
        String(p.value).toLowerCase().includes(query)
      );
    });
    const kitMatch = (item.kitComponents ?? []).some((k) =>
      k.name.toLowerCase().includes(query),
    );

    return (
      item.id.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query) ||
      item.resourceType.toLowerCase().includes(query) ||
      categoryName.includes(query) ||
      statusText.includes(query) ||
      conditionText.includes(query) ||
      unitMatch ||
      paramsMatch ||
      kitMatch
    );
  });

  const direction = filters.sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    switch (filters.sortField) {
      case 'name':
        return a.name.localeCompare(b.name) * direction;
      case 'category': {
        const catA = getCategoryDisplayName(categoryMap.get(a.categoryId), t);
        const catB = getCategoryDisplayName(categoryMap.get(b.categoryId), t);
        return catA.localeCompare(catB) * direction;
      }
      case 'quantity':
        return (a.quantity - b.quantity) * direction;
      case 'status':
        return t(`statuses.${a.status}`).localeCompare(t(`statuses.${b.status}`)) * direction;
      case 'updatedAt':
      default:
        return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * direction;
    }
  });
}
