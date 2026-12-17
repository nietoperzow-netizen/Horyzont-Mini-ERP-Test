import type {
  CategoryDefinition,
  CategoryDraft,
  CategoryModuleContract,
  DataRepositoryContract,
  ResourceItem,
  ValidationIssue,
  ValidationResult,
} from '../../contracts/erp';
import { erpRepository } from '../../infrastructure/storage/indexedDbRepository';

export function getCategoryDisplayName(
  category: CategoryDefinition | undefined,
  t: (key: string) => string,
): string {
  if (!category) return '—';
  if (category.customName && category.customName.trim().length > 0) {
    return category.customName;
  }
  if (category.nameKey) {
    return t(category.nameKey);
  }
  return category.id;
}

function generateCategoryId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 20);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `cat-${slug || 'custom'}-${suffix}`;
}

export class CategoryService implements CategoryModuleContract {
  constructor(private readonly repository: DataRepositoryContract) {}

  validateDraft(draft: CategoryDraft): ValidationResult {
    const issues: ValidationIssue[] = [];
    const hasName =
      Boolean(draft.customName?.trim()) || Boolean(draft.nameKey?.trim());
    if (!hasName) {
      issues.push({ field: 'customName', messageKey: 'validation.nameRequired' });
    }
    if (!draft.defaultUnit.trim()) {
      issues.push({ field: 'defaultUnit', messageKey: 'validation.unitRequired' });
    }
    return {
      valid: issues.length === 0,
      issues,
    };
  }

  async createCategory(draft: CategoryDraft): Promise<CategoryDefinition> {
    const now = new Date().toISOString();
    const label = draft.customName?.trim() || 'category';
    const category: CategoryDefinition = {
      id: draft.id || generateCategoryId(label),
      customName: draft.customName?.trim(),
      nameKey: draft.nameKey,
      icon: draft.icon,
      defaultTrackingMode: draft.defaultTrackingMode,
      defaultUnit: draft.defaultUnit.trim() || 'szt.',
      propertyTemplates: draft.propertyTemplates.map((tpl) => ({
        ...tpl,
        key: tpl.key.trim() || `prop_${Math.random().toString(36).slice(2, 6)}`,
      })),
      isSystem: false,
      createdAt: now,
      updatedAt: now,
    };
    return this.repository.saveCategory(category);
  }

  async updateCategory(
    existing: CategoryDefinition,
    draft: CategoryDraft,
  ): Promise<CategoryDefinition> {
    const updated: CategoryDefinition = {
      ...existing,
      customName: draft.customName?.trim() || undefined,
      nameKey: draft.customName?.trim() ? undefined : existing.nameKey,
      icon: draft.icon,
      defaultTrackingMode: draft.defaultTrackingMode,
      defaultUnit: draft.defaultUnit.trim() || existing.defaultUnit,
      propertyTemplates: draft.propertyTemplates,
      updatedAt: new Date().toISOString(),
    };
    return this.repository.saveCategory(updated);
  }

  async removeCategory(categoryId: string, resources: ResourceItem[]): Promise<void> {
    const assignedCount = resources.filter((r) => r.categoryId === categoryId).length;
    if (assignedCount > 0) {
      throw new Error(`CATEGORY_IN_USE:${assignedCount}`);
    }
    await this.repository.deleteCategory(categoryId);
  }
}

export const categoryService = new CategoryService(erpRepository);
