import type {
  DataRepositoryContract,
  OrgUnitDraft,
  OrgUnitNode,
  UnitEchelon,
  UnitModuleContract,
  UnitRolePresetKey,
  ValidationIssue,
  ValidationResult,
} from '../../contracts/erp';
import { erpRepository } from '../../infrastructure/storage/indexedDbRepository';

export const ECHELON_ORDER: UnitEchelon[] = ['company', 'platoon', 'squad', 'role_slot'];

export const ECHELON_PRESETS: Record<UnitEchelon, UnitRolePresetKey[]> = {
  company: ['light_infantry_company', 'mechanized_company', 'custom'],
  platoon: [
    'wot_light_infantry_platoon',
    'infantry_platoon',
    'uav_recon_platoon',
    'fpv_strike_platoon',
    'loitering_strike_platoon',
    'support_platoon',
    'command_group',
    'logistics_section',
    'custom',
  ],
  squad: [
    'wot_section_12',
    'infantry_squad',
    'uav_flyeye_team',
    'fpv_crew',
    'warmate_team',
    'uav_tech_section',
    'platoon_hq',
    'recon_squad',
    'mortar_section',
    'antitank_section',
    'transport_squad',
    'custom',
  ],
  role_slot: [
    'company_commander',
    'company_deputy',
    'company_sergeant_major',
    'platoon_leader',
    'platoon_sergeant',
    'section_leader',
    'assistant_section_leader',
    'squad_leader',
    'assistant_squad_leader',
    'senior_marksman',
    'sharpshooter',
    'mg_gunner',
    'machine_gunner',
    'ammo_bearer',
    'at_grenadier',
    'grenadier',
    'senior_radiotelephone',
    'radiotelephone',
    'senior_sapper',
    'sapper',
    'senior_medic',
    'combat_medic',
    'uav_operator',
    'uav_payload_operator',
    'fpv_pilot',
    'fpv_navigator',
    'uav_technician',
    'radiotelephone_uav',
    'rifleman',
    'driver_mechanic',
    'custom',
  ],
};

export function getNextEchelon(echelon: UnitEchelon): UnitEchelon | null {
  const index = ECHELON_ORDER.indexOf(echelon);
  if (index === -1 || index >= ECHELON_ORDER.length - 1) return null;
  return ECHELON_ORDER[index + 1];
}

export function generateUnitId(existingIds: string[]): string {
  let maxNumber = 0;
  for (const id of existingIds) {
    const match = /^UNIT-(\d+)$/i.exec(id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `UNIT-${String(maxNumber + 1).padStart(4, '0')}`;
}

export function getChildrenForUnit(
  allUnits: OrgUnitNode[],
  parentId: string | null,
  echelon: UnitEchelon,
): OrgUnitNode[] {
  return allUnits
    .filter((u) => u.parentId === parentId && u.echelon === echelon)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export interface ResourceUnitAssignmentInfo {
  unitId: string;
  echelon: UnitEchelon;
  ancestorIds: string[];
  pathLabel: string;
  shortLabel: string;
}

export function buildUnitPathNodes(unitId: string, unitMap: Map<string, OrgUnitNode>): OrgUnitNode[] {
  const chain: OrgUnitNode[] = [];
  const visited = new Set<string>();
  let current = unitMap.get(unitId);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.unshift(current);
    current = current.parentId ? unitMap.get(current.parentId) : undefined;
  }
  return chain;
}

export function buildResourceUnitLookup(
  allUnits: OrgUnitNode[],
): Map<string, ResourceUnitAssignmentInfo[]> {
  const unitMap = new Map(allUnits.map((u) => [u.id, u]));
  const lookup = new Map<string, ResourceUnitAssignmentInfo[]>();

  const echelonRank: Record<UnitEchelon, number> = {
    role_slot: 4,
    squad: 3,
    platoon: 2,
    company: 1,
  };

  for (const unit of allUnits) {
    if (!unit.assignedResourceIds || unit.assignedResourceIds.length === 0) continue;
    const chain = buildUnitPathNodes(unit.id, unitMap);
    const ancestorIds = chain.map((n) => n.id);
    const pathLabel = chain.map((n) => n.callsign || n.name).join(' · ');
    const shortLabel =
      chain.length >= 2
        ? `${chain[1]?.callsign || chain[1]?.name} · ${chain[chain.length - 1]?.name}`
        : unit.name;

    for (const resId of unit.assignedResourceIds) {
      const existing = lookup.get(resId) ?? [];
      existing.push({
        unitId: unit.id,
        echelon: unit.echelon,
        ancestorIds,
        pathLabel,
        shortLabel,
      });
      existing.sort((a, b) => echelonRank[b.echelon] - echelonRank[a.echelon]);
      lookup.set(resId, existing);
    }
  }

  return lookup;
}

export class UnitService implements UnitModuleContract {
  constructor(private readonly repository: DataRepositoryContract) {}

  validateDraft(draft: OrgUnitDraft): ValidationResult {
    const issues: ValidationIssue[] = [];
    if (!draft.name.trim()) {
      issues.push({ field: 'name', messageKey: 'validation.nameRequired' });
    }
    return {
      valid: issues.length === 0,
      issues,
    };
  }

  collectDescendantIds(unitId: string, allUnits: OrgUnitNode[]): string[] {
    const collected: string[] = [];
    const stack = [unitId];
    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) continue;
      for (const node of allUnits) {
        if (node.parentId === current) {
          collected.push(node.id);
          stack.push(node.id);
        }
      }
    }
    return collected;
  }

  collectSubtreeResourceIds(unitId: string, allUnits: OrgUnitNode[]): string[] {
    const targetIds = new Set([unitId, ...this.collectDescendantIds(unitId, allUnits)]);
    const resourceIds = new Set<string>();
    for (const node of allUnits) {
      if (targetIds.has(node.id)) {
        for (const resId of node.assignedResourceIds) {
          resourceIds.add(resId);
        }
      }
    }
    return Array.from(resourceIds);
  }

  async createUnit(draft: OrgUnitDraft, existingIds: string[]): Promise<OrgUnitNode> {
    const now = new Date().toISOString();
    const unit: OrgUnitNode = {
      ...draft,
      id: draft.id?.trim() || generateUnitId(existingIds),
      name: draft.name.trim(),
      callsign: draft.callsign?.trim() || undefined,
      personnelName: draft.personnelName?.trim() || undefined,
      notes: draft.notes?.trim() || undefined,
      equipmentRequirements: draft.equipmentRequirements?.map((req) => ({ ...req })),
      assignedResourceIds: Array.from(new Set(draft.assignedResourceIds)),
      createdAt: now,
      updatedAt: now,
    };
    return this.repository.saveUnit(unit);
  }

  async updateUnit(existing: OrgUnitNode, draft: OrgUnitDraft): Promise<OrgUnitNode> {
    const updated: OrgUnitNode = {
      ...existing,
      ...draft,
      id: existing.id,
      name: draft.name.trim(),
      callsign: draft.callsign?.trim() || undefined,
      personnelName: draft.personnelName?.trim() || undefined,
      notes: draft.notes?.trim() || undefined,
      equipmentRequirements: draft.equipmentRequirements?.map((req) => ({ ...req })),
      assignedResourceIds: Array.from(new Set(draft.assignedResourceIds)),
      updatedAt: new Date().toISOString(),
    };
    return this.repository.saveUnit(updated);
  }

  async reassignResourceToUnit(
    resourceId: string,
    targetUnitId: string | null,
    allUnits: OrgUnitNode[],
  ): Promise<OrgUnitNode[]> {
    const now = new Date().toISOString();
    const modified: OrgUnitNode[] = [];

    const nextUnits = allUnits.map((unit) => {
      const hasRes = unit.assignedResourceIds.includes(resourceId);
      const shouldHave = targetUnitId === unit.id;
      if (hasRes && !shouldHave) {
        const updated: OrgUnitNode = {
          ...unit,
          assignedResourceIds: unit.assignedResourceIds.filter((id) => id !== resourceId),
          updatedAt: now,
        };
        modified.push(updated);
        return updated;
      }
      if (!hasRes && shouldHave) {
        const updated: OrgUnitNode = {
          ...unit,
          assignedResourceIds: [...unit.assignedResourceIds, resourceId],
          updatedAt: now,
        };
        modified.push(updated);
        return updated;
      }
      return unit;
    });

    if (modified.length > 0) {
      await this.repository.saveUnitsBatch(modified);
    }
    return nextUnits;
  }

  async removeUnitCascade(unitId: string, allUnits: OrgUnitNode[]): Promise<string[]> {
    const descendants = this.collectDescendantIds(unitId, allUnits);
    const idsToDelete = [unitId, ...descendants];
    await this.repository.deleteUnits(idsToDelete);
    return idsToDelete;
  }
}

export const unitService = new UnitService(erpRepository);
