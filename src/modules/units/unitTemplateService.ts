import type {
  DataRepositoryContract,
  OrgUnitNode,
  UnitTemplateDefinition,
  UnitTemplateDraft,
  UnitTemplateNodeSpec,
  ValidationIssue,
  ValidationResult,
} from '../../contracts/erp';
import { erpRepository } from '../../infrastructure/storage/indexedDbRepository';
import { generateUnitId } from './unitService';

export interface TemplateStats {
  subUnitCount: number;
  roleSlotCount: number;
  equipmentRequirementCount: number;
}

export function getTemplateDisplayName(
  template: UnitTemplateDefinition,
  t: (key: string) => string,
): string {
  if (template.nameKey) {
    const translated = t(template.nameKey);
    if (translated && translated !== template.nameKey) return translated;
  }
  return template.name;
}

export function getTemplateDescription(
  template: UnitTemplateDefinition,
  t: (key: string) => string,
): string {
  if (template.descriptionKey) {
    const translated = t(template.descriptionKey);
    if (translated && translated !== template.descriptionKey) return translated;
  }
  return template.description ?? '';
}

export function countTemplateNodes(spec: UnitTemplateNodeSpec): TemplateStats {
  let subUnitCount = 0;
  let roleSlotCount = 0;
  let equipmentRequirementCount = (spec.equipmentRequirements ?? []).reduce(
    (sum, r) => sum + Math.max(0, r.requiredCount),
    0,
  );

  const walk = (node: UnitTemplateNodeSpec, isRoot: boolean) => {
    if (!isRoot) {
      if (node.echelon === 'role_slot') {
        roleSlotCount += 1;
      } else {
        subUnitCount += 1;
      }
      equipmentRequirementCount += (node.equipmentRequirements ?? []).reduce(
        (sum, r) => sum + Math.max(0, r.requiredCount),
        0,
      );
    }
    for (const child of node.children) {
      walk(child, false);
    }
  };

  walk(spec, true);
  return { subUnitCount, roleSlotCount, equipmentRequirementCount };
}

export function generateTemplateId(existingIds: string[]): string {
  let maxNumber = 0;
  for (const id of existingIds) {
    const match = /^TPL-CUSTOM-(\d+)$/i.exec(id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `TPL-CUSTOM-${String(maxNumber + 1).padStart(3, '0')}`;
}

export function cloneTemplateNodeSpec(spec: UnitTemplateNodeSpec): UnitTemplateNodeSpec {
  return {
    ...spec,
    equipmentRequirements: spec.equipmentRequirements?.map((r) => ({ ...r })),
    children: spec.children.map((c) => cloneTemplateNodeSpec(c)),
  };
}

export class UnitTemplateService {
  constructor(private readonly repository: DataRepositoryContract) {}

  validateDraft(draft: UnitTemplateDraft): ValidationResult {
    const issues: ValidationIssue[] = [];
    if (draft.name.trim().length < 2) {
      issues.push({ field: 'name', messageKey: 'validation.templateNameRequired' });
    }
    if (draft.rootNode.name.trim().length < 2) {
      issues.push({
        field: 'rootNode.name',
        messageKey: 'validation.templateRootNameRequired',
      });
    }

    const checkRequirements = (reqs: UnitTemplateNodeSpec['equipmentRequirements']) => {
      for (const req of reqs ?? []) {
        if (!req.label.trim() || !Number.isFinite(req.requiredCount) || req.requiredCount < 1) {
          issues.push({
            field: 'equipmentRequirements',
            messageKey: 'validation.templateEquipmentInvalid',
          });
          return false;
        }
      }
      return true;
    };

    checkRequirements(draft.rootNode.equipmentRequirements);

    if (draft.rootEchelon === 'platoon') {
      if (draft.rootNode.children.length === 0) {
        issues.push({
          field: 'rootNode.children',
          messageKey: 'validation.templateNeedsSubunit',
        });
      }

      const seenNames = new Set<string>();
      let hasMissingSubName = false;
      let hasDuplicateSubName = false;
      let hasEmptySubRoles = false;
      let hasMissingRoleName = false;
      let hasInvalidSubEq = false;

      for (const sq of draft.rootNode.children) {
        const sqName = sq.name.trim();
        if (sqName.length < 2) {
          hasMissingSubName = true;
        } else {
          const normalized = sqName.toLowerCase();
          if (seenNames.has(normalized)) {
            hasDuplicateSubName = true;
          }
          seenNames.add(normalized);
        }

        if (sq.children.length === 0) {
          hasEmptySubRoles = true;
        }
        for (const role of sq.children) {
          if (role.name.trim().length < 2) {
            hasMissingRoleName = true;
          }
        }
        if (!hasInvalidSubEq && !checkRequirements(sq.equipmentRequirements)) {
          hasInvalidSubEq = true;
        }
      }

      if (hasMissingSubName) {
        issues.push({
          field: 'subunits.name',
          messageKey: 'validation.templateSubunitNameRequired',
        });
      }
      if (hasDuplicateSubName) {
        issues.push({
          field: 'subunits.duplicate',
          messageKey: 'validation.templateDuplicateSubunit',
        });
      }
      if (hasEmptySubRoles) {
        issues.push({
          field: 'subunits.children',
          messageKey: 'validation.templateSubunitNeedsRole',
        });
      }
      if (hasMissingRoleName) {
        issues.push({
          field: 'roles.name',
          messageKey: 'validation.templateRoleNameRequired',
        });
      }
    } else {
      if (draft.rootNode.children.length === 0) {
        issues.push({
          field: 'rootNode.children',
          messageKey: 'validation.templateSubunitNeedsRole',
        });
      }
      if (draft.rootNode.children.some((r) => r.name.trim().length < 2)) {
        issues.push({
          field: 'roles.name',
          messageKey: 'validation.templateRoleNameRequired',
        });
      }
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  }

  async createTemplate(
    draft: UnitTemplateDraft,
    existingIds: string[],
  ): Promise<UnitTemplateDefinition> {
    const now = new Date().toISOString();
    const tpl: UnitTemplateDefinition = {
      ...draft,
      id: draft.id?.trim() || generateTemplateId(existingIds),
      name: draft.name.trim(),
      description: draft.description?.trim() || undefined,
      isSystem: false,
      rootNode: cloneTemplateNodeSpec(draft.rootNode),
      createdAt: now,
      updatedAt: now,
    };
    return this.repository.saveUnitTemplate(tpl);
  }

  async updateTemplate(
    existing: UnitTemplateDefinition,
    draft: UnitTemplateDraft,
  ): Promise<UnitTemplateDefinition> {
    const updated: UnitTemplateDefinition = {
      ...existing,
      ...draft,
      id: existing.id,
      name: draft.name.trim(),
      nameKey: existing.isSystem ? existing.nameKey : undefined,
      description: draft.description?.trim() || undefined,
      descriptionKey: existing.isSystem ? existing.descriptionKey : undefined,
      rootNode: cloneTemplateNodeSpec(draft.rootNode),
      updatedAt: new Date().toISOString(),
    };
    return this.repository.saveUnitTemplate(updated);
  }

  async removeTemplate(templateId: string): Promise<void> {
    await this.repository.deleteUnitTemplate(templateId);
  }

  async expandTemplateIntoUnits(options: {
    template: UnitTemplateDefinition;
    parentId: string | null;
    startOrder: number;
    existingUnits: OrgUnitNode[];
    rootName?: string;
    callsignPrefix?: string;
    t: (key: string) => string;
  }): Promise<{ createdNodes: OrgUnitNode[]; rootUnit: OrgUnitNode }> {
    const { template, parentId, startOrder, existingUnits, rootName, callsignPrefix, t } = options;
    const now = new Date().toISOString();
    const allocatedIds = existingUnits.map((u) => u.id);
    const createdNodes: OrgUnitNode[] = [];
    const prefix = callsignPrefix?.trim();

    const resolveSpecName = (spec: UnitTemplateNodeSpec, isRoot: boolean): string => {
      if (isRoot && rootName && rootName.trim().length > 0) {
        return rootName.trim();
      }
      if (spec.nameKey) {
        const translated = t(spec.nameKey);
        if (translated && translated !== spec.nameKey) return translated;
      }
      return spec.name;
    };

    const buildNodeRecursive = (
      spec: UnitTemplateNodeSpec,
      currentParentId: string | null,
      order: number,
      isRoot: boolean,
    ): OrgUnitNode => {
      const id = generateUnitId(allocatedIds);
      allocatedIds.push(id);

      let callsign: string | undefined;
      if (isRoot && prefix) {
        callsign = prefix;
      } else if (prefix && spec.callsignSuffix) {
        callsign = `${prefix}-${spec.callsignSuffix}`;
      } else if (spec.callsignSuffix && !isRoot) {
        callsign = spec.callsignSuffix;
      }

      const node: OrgUnitNode = {
        id,
        parentId: currentParentId,
        echelon: spec.echelon,
        rolePreset: spec.rolePreset,
        name: resolveSpecName(spec, isRoot),
        callsign,
        assignedResourceIds: [],
        templateId: isRoot ? template.id : undefined,
        equipmentRequirements: spec.equipmentRequirements?.map((r) => ({ ...r })),
        order,
        createdAt: now,
        updatedAt: now,
      };
      createdNodes.push(node);

      spec.children.forEach((childSpec, idx) => {
        buildNodeRecursive(childSpec, id, idx + 1, false);
      });

      return node;
    };

    const rootUnit = buildNodeRecursive(template.rootNode, parentId, startOrder, true);
    await this.repository.saveUnitsBatch(createdNodes);
    return { createdNodes, rootUnit };
  }
}

export const unitTemplateService = new UnitTemplateService(erpRepository);
