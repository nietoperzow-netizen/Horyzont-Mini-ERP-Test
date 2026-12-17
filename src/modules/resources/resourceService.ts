import type {
  CategoryDefinition,
  DataRepositoryContract,
  ResourceDraft,
  ResourceItem,
  ResourceKitComponent,
  ResourceModuleContract,
  ResourceParameter,
  ValidationIssue,
  ValidationResult,
} from '../../contracts/erp';
import { erpRepository } from '../../infrastructure/storage/indexedDbRepository';

export function generateResourceId(existingIds: string[]): string {
  let maxNumber = 0;
  for (const id of existingIds) {
    const match = /^RES-(\d+)$/i.exec(id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  const nextNumber = maxNumber + 1;
  return `RES-${String(nextNumber).padStart(4, '0')}`;
}

export function getParameterDisplayLabel(
  param: ResourceParameter,
  t: (key: string) => string,
): string {
  if (param.customLabel && param.customLabel.trim().length > 0) {
    return param.customLabel;
  }
  if (param.labelKey) {
    return t(param.labelKey);
  }
  return param.key;
}

export type SemanticTone = 'clear' | 'warning' | 'blocked';

export function getPercentSemanticTone(value: number): SemanticTone {
  if (value >= 60) return 'clear';
  if (value >= 30) return 'warning';
  return 'blocked';
}

export function getConditionSemanticTone(condition: ResourceItem['condition']): SemanticTone {
  switch (condition) {
    case 'new':
    case 'operational':
      return 'clear';
    case 'service_needed':
      return 'warning';
    case 'damaged':
      return 'blocked';
  }
}

export function getStatusSemanticTone(status: ResourceItem['status']): SemanticTone {
  switch (status) {
    case 'available':
    case 'in_use':
      return 'clear';
    case 'reserve':
    case 'maintenance':
      return 'warning';
    case 'decommissioned':
      return 'blocked';
  }
}

export interface KitCompletenessSummary {
  actual: number;
  required: number;
  percent: number;
  completeItems: number;
  totalItems: number;
}

export function getKitCompleteness(components?: ResourceKitComponent[]): KitCompletenessSummary {
  if (!components || components.length === 0) {
    return { actual: 0, required: 0, percent: 100, completeItems: 0, totalItems: 0 };
  }
  let required = 0;
  let actual = 0;
  let completeItems = 0;
  for (const item of components) {
    const req = Math.max(0, Number(item.requiredQty) || 0);
    const act = Math.max(0, Number(item.actualQty) || 0);
    required += req;
    actual += Math.min(act, req);
    if (act >= req && item.condition !== 'damaged') {
      completeItems += 1;
    }
  }
  const percent = required > 0 ? Math.round((actual / required) * 100) : 100;
  return {
    actual,
    required,
    percent,
    completeItems,
    totalItems: components.length,
  };
}

export type DroneKitPresetId = 'flyeye' | 'fpv7' | 'warmate';

export function buildDroneKitPreset(preset: DroneKitPresetId): ResourceKitComponent[] {
  const stamp = Date.now().toString(36);
  if (preset === 'flyeye') {
    return [
      { id: `kit-${stamp}-1`, name: 'Płatowiec FlyEye V4', requiredQty: 2, actualQty: 2, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-2`, name: 'Stacja kierowania i kontroli (GCS)', requiredQty: 1, actualQty: 1, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-3`, name: 'Głowica optoelektroniczna EO/IR', requiredQty: 2, actualQty: 2, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-4`, name: 'Pakiety zasilania LiPo 6S', requiredQty: 4, actualQty: 4, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-5`, name: 'Antena kierunkowa z masztem', requiredQty: 1, actualQty: 1, unit: 'kpl.', condition: 'operational' },
    ];
  }
  if (preset === 'fpv7') {
    return [
      { id: `kit-${stamp}-1`, name: 'Platforma FPV 7" ELRS', requiredQty: 4, actualQty: 4, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-2`, name: 'Gogle FPV', requiredQty: 2, actualQty: 2, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-3`, name: 'Aparatura sterująca ELRS', requiredQty: 2, actualQty: 2, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-4`, name: 'Pakiety LiPo 6S', requiredQty: 12, actualQty: 12, unit: 'szt.', condition: 'operational' },
      { id: `kit-${stamp}-5`, name: 'Ładowarka polowa + zasilacz', requiredQty: 1, actualQty: 1, unit: 'kpl.', condition: 'operational' },
    ];
  }
  return [
    { id: `kit-${stamp}-1`, name: 'Platforma uderzeniowa Warmate', requiredQty: 4, actualQty: 4, unit: 'szt.', condition: 'new' },
    { id: `kit-${stamp}-2`, name: 'Wyrzutnia pneumatyczna', requiredQty: 1, actualQty: 1, unit: 'szt.', condition: 'operational' },
    { id: `kit-${stamp}-3`, name: 'Naziemna stacja kontroli (GCS)', requiredQty: 1, actualQty: 1, unit: 'szt.', condition: 'operational' },
    { id: `kit-${stamp}-4`, name: 'Terminal transmisji danych', requiredQty: 1, actualQty: 1, unit: 'szt.', condition: 'operational' },
  ];
}

function normalizeKitComponents(components?: ResourceKitComponent[]): ResourceKitComponent[] | undefined {
  if (!components || components.length === 0) return undefined;
  const cleaned = components
    .filter((c) => c.name.trim().length > 0)
    .map((c) => ({
      ...c,
      name: c.name.trim(),
      requiredQty: Math.max(0, Number(c.requiredQty) || 0),
      actualQty: Math.max(0, Number(c.actualQty) || 0),
      unit: c.unit.trim() || 'szt.',
      notes: c.notes?.trim() || undefined,
    }));
  return cleaned.length > 0 ? cleaned : undefined;
}

export class ResourceService implements ResourceModuleContract {
  constructor(private readonly repository: DataRepositoryContract) {}

  validateDraft(draft: ResourceDraft): ValidationResult {
    const issues: ValidationIssue[] = [];
    if (!draft.name.trim()) {
      issues.push({ field: 'name', messageKey: 'validation.nameRequired' });
    }
    if (!draft.categoryId.trim()) {
      issues.push({ field: 'categoryId', messageKey: 'validation.categoryRequired' });
    }
    if (!draft.unit.trim()) {
      issues.push({ field: 'unit', messageKey: 'validation.unitRequired' });
    }
    if (!Number.isFinite(draft.quantity) || draft.quantity < 0) {
      issues.push({ field: 'quantity', messageKey: 'validation.quantityInvalid' });
    }

    for (const param of draft.parameters) {
      if (param.isCustomAttribute && !param.customLabel?.trim() && !param.key.trim()) {
        issues.push({
          field: `param:${param.key}`,
          messageKey: 'validation.attributeKeyRequired',
        });
      }
      if (param.type === 'percent' && param.value !== '') {
        const numeric = Number(param.value);
        if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
          issues.push({
            field: `param:${param.key}`,
            messageKey: 'validation.percentRange',
          });
        }
      }
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  }

  buildParametersForCategory(
    category: CategoryDefinition | undefined,
    existingParameters: ResourceParameter[] = [],
  ): ResourceParameter[] {
    const existingByKey = new Map<string, ResourceParameter>();
    for (const p of existingParameters) {
      existingByKey.set(p.key, p);
    }

    const templateParams: ResourceParameter[] = (category?.propertyTemplates ?? []).map((tpl) => {
      const prev = existingByKey.get(tpl.key);
      return {
        key: tpl.key,
        labelKey: tpl.labelKey,
        customLabel: tpl.customLabel,
        type: tpl.type,
        value: prev ? prev.value : tpl.type === 'text' ? '' : 0,
        unit: tpl.unit,
        isCustomAttribute: false,
      };
    });

    const templateKeys = new Set(templateParams.map((p) => p.key));
    const customParams = existingParameters.filter(
      (p) => p.isCustomAttribute && !templateKeys.has(p.key),
    );

    return [...templateParams, ...customParams];
  }

  async createResource(draft: ResourceDraft, existingIds: string[]): Promise<ResourceItem> {
    const now = new Date().toISOString();
    const resource: ResourceItem = {
      ...draft,
      id: draft.id?.trim() || generateResourceId(existingIds),
      name: draft.name.trim(),
      resourceType: draft.resourceType.trim(),
      unit: draft.unit.trim(),
      quantity: Math.max(0, Number(draft.quantity) || 0),
      notes: draft.notes?.trim() || undefined,
      parameters: draft.parameters.map((p) => ({
        ...p,
        value: p.type === 'text' ? String(p.value ?? '') : Number(p.value) || 0,
      })),
      kitComponents: normalizeKitComponents(draft.kitComponents),
      createdAt: now,
      updatedAt: now,
    };
    return this.repository.saveResource(resource);
  }

  async updateResource(existing: ResourceItem, draft: ResourceDraft): Promise<ResourceItem> {
    const updated: ResourceItem = {
      ...existing,
      ...draft,
      id: existing.id,
      name: draft.name.trim(),
      resourceType: draft.resourceType.trim(),
      unit: draft.unit.trim(),
      quantity: Math.max(0, Number(draft.quantity) || 0),
      notes: draft.notes?.trim() || undefined,
      parameters: draft.parameters.map((p) => ({
        ...p,
        value: p.type === 'text' ? String(p.value ?? '') : Number(p.value) || 0,
      })),
      kitComponents: normalizeKitComponents(draft.kitComponents),
      updatedAt: new Date().toISOString(),
    };
    return this.repository.saveResource(updated);
  }

  async patchResource(
    existing: ResourceItem,
    patch: Partial<Pick<ResourceItem, 'quantity' | 'condition' | 'status'>>,
  ): Promise<ResourceItem> {
    const updated: ResourceItem = {
      ...existing,
      ...patch,
      quantity:
        patch.quantity !== undefined
          ? Math.max(0, Number(patch.quantity) || 0)
          : existing.quantity,
      updatedAt: new Date().toISOString(),
    };
    return this.repository.saveResource(updated);
  }

  async removeResource(resourceId: string): Promise<void> {
    await this.repository.deleteResource(resourceId);
  }
}

export const resourceService = new ResourceService(erpRepository);
