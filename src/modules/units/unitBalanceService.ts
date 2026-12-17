import type { OrgUnitNode, ResourceItem } from '../../contracts/erp';
import { getKitCompleteness } from '../resources/resourceService';
import { unitService } from './unitService';

export interface EquipmentShortage {
  label: string;
  categoryId: string;
  required: number;
  assigned: number;
  deficit: number;
}

export interface UnitBalanceSummary {
  totalSlots: number;
  filledSlots: number;
  vacantSlots: number;
  personnelPercent: number;
  requiredEquipmentTotal: number;
  assignedMatchingEquipmentTotal: number;
  equipmentPercent: number;
  assignedResourceTotal: number;
  shortages: EquipmentShortage[];
  incompleteKits: { resourceId: string; resourceName: string; actual: number; required: number }[];
  overallPercent: number;
}

const VACANT_MARKERS = new Set(['', 'wakat', 'vacant', 'brak', '-']);

export function isRoleSlotFilled(node: OrgUnitNode): boolean {
  if (!node.personnelName) return false;
  const normalized = node.personnelName.trim().toLowerCase();
  return normalized.length > 0 && !VACANT_MARKERS.has(normalized);
}

export function computeUnitBalance(
  unitId: string,
  allUnits: OrgUnitNode[],
  resources: ResourceItem[],
): UnitBalanceSummary {
  const unitMap = new Map(allUnits.map((u) => [u.id, u]));
  const resourceMap = new Map(resources.map((r) => [r.id, r]));
  const subtreeIds = new Set([unitId, ...unitService.collectDescendantIds(unitId, allUnits)]);

  let totalSlots = 0;
  let filledSlots = 0;

  const requiredByCategory = new Map<
    string,
    { label: string; required: number }
  >();
  const uniqueAssignedResIds = new Set<string>();

  for (const id of subtreeIds) {
    const node = unitMap.get(id);
    if (!node) continue;

    if (node.echelon === 'role_slot') {
      totalSlots += 1;
      if (isRoleSlotFilled(node)) {
        filledSlots += 1;
      }
    }

    for (const resId of node.assignedResourceIds) {
      if (resourceMap.has(resId)) {
        uniqueAssignedResIds.add(resId);
      }
    }

    for (const req of node.equipmentRequirements ?? []) {
      const prev = requiredByCategory.get(req.categoryId);
      if (prev) {
        prev.required += Math.max(0, req.requiredCount);
      } else {
        requiredByCategory.set(req.categoryId, {
          label: req.label,
          required: Math.max(0, req.requiredCount),
        });
      }
    }
  }

  const assignedByCategory = new Map<string, number>();
  const incompleteKits: UnitBalanceSummary['incompleteKits'] = [];

  for (const resId of uniqueAssignedResIds) {
    const res = resourceMap.get(resId);
    if (!res) continue;
    const countWeight = res.trackingMode === 'individual' ? Math.max(1, res.quantity) : 1;
    assignedByCategory.set(
      res.categoryId,
      (assignedByCategory.get(res.categoryId) ?? 0) + countWeight,
    );

    if (res.kitComponents && res.kitComponents.length > 0) {
      const kit = getKitCompleteness(res.kitComponents);
      if (kit.actual < kit.required) {
        incompleteKits.push({
          resourceId: res.id,
          resourceName: res.name,
          actual: kit.actual,
          required: kit.required,
        });
      }
    }
  }

  let requiredEquipmentTotal = 0;
  let assignedMatchingEquipmentTotal = 0;
  const shortages: EquipmentShortage[] = [];

  for (const [categoryId, entry] of requiredByCategory.entries()) {
    const assigned = assignedByCategory.get(categoryId) ?? 0;
    const cappedAssigned = Math.min(assigned, entry.required);
    requiredEquipmentTotal += entry.required;
    assignedMatchingEquipmentTotal += cappedAssigned;
    if (assigned < entry.required) {
      shortages.push({
        label: entry.label,
        categoryId,
        required: entry.required,
        assigned,
        deficit: entry.required - assigned,
      });
    }
  }

  const vacantSlots = Math.max(0, totalSlots - filledSlots);
  const personnelPercent =
    totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 100;
  const equipmentPercent =
    requiredEquipmentTotal > 0
      ? Math.round((assignedMatchingEquipmentTotal / requiredEquipmentTotal) * 100)
      : 100;

  let overallPercent = 100;
  if (totalSlots > 0 && requiredEquipmentTotal > 0) {
    overallPercent = Math.round((personnelPercent + equipmentPercent) / 2);
  } else if (totalSlots > 0) {
    overallPercent = personnelPercent;
  } else if (requiredEquipmentTotal > 0) {
    overallPercent = equipmentPercent;
  }

  return {
    totalSlots,
    filledSlots,
    vacantSlots,
    personnelPercent,
    requiredEquipmentTotal,
    assignedMatchingEquipmentTotal,
    equipmentPercent,
    assignedResourceTotal: uniqueAssignedResIds.size,
    shortages,
    incompleteKits,
    overallPercent,
  };
}
