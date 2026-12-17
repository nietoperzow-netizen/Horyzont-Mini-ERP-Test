import type { FontPresetId } from '../lib/config/typography';
import type { Locale } from '../lib/i18n';

export type TrackingMode = 'individual' | 'quantity';

export type TechnicalCondition = 'operational' | 'service_needed' | 'damaged' | 'new';

export type OperationalStatus =
  | 'available'
  | 'in_use'
  | 'reserve'
  | 'maintenance'
  | 'decommissioned';

export type PropertyValueType = 'text' | 'number' | 'percent';

export type CategoryIconId =
  | 'truck'
  | 'shield'
  | 'plane'
  | 'radar'
  | 'users'
  | 'backpack'
  | 'cpu'
  | 'fuel'
  | 'package'
  | 'wrench'
  | 'radio'
  | 'compass';

export interface PropertyTemplateField {
  key: string;
  labelKey?: string;
  customLabel?: string;
  type: PropertyValueType;
  unit?: string;
  required?: boolean;
}

export interface CategoryDefinition {
  id: string;
  nameKey?: string;
  customName?: string;
  icon: CategoryIconId;
  defaultTrackingMode: TrackingMode;
  defaultUnit: string;
  propertyTemplates: PropertyTemplateField[];
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CategoryDraft = Omit<CategoryDefinition, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export interface ResourceParameter {
  key: string;
  labelKey?: string;
  customLabel?: string;
  type: PropertyValueType;
  value: string | number;
  unit?: string;
  isCustomAttribute: boolean;
}

export interface ResourceKitComponent {
  id: string;
  name: string;
  requiredQty: number;
  actualQty: number;
  unit: string;
  condition: TechnicalCondition;
  notes?: string;
}

export interface ResourceItem {
  id: string;
  name: string;
  categoryId: string;
  resourceType: string;
  trackingMode: TrackingMode;
  quantity: number;
  unit: string;
  condition: TechnicalCondition;
  status: OperationalStatus;
  notes?: string;
  parameters: ResourceParameter[];
  kitComponents?: ResourceKitComponent[];
  createdAt: string;
  updatedAt: string;
}

export type ResourceDraft = Omit<ResourceItem, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export interface ValidationIssue {
  field: string;
  messageKey: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

export type SortField = 'name' | 'category' | 'quantity' | 'status' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';
export type DashboardViewMode = 'split' | 'cards' | 'table';

export interface DashboardFilterState {
  query: string;
  categoryId: string;
  unitId: string;
  sortField: SortField;
  sortDirection: SortDirection;
}

export type ThemeMode = 'light' | 'dark';
export type UnitsLayoutMode = 'topRow' | 'columns';

export interface UiPreferences {
  theme: ThemeMode;
  fontPreset: FontPresetId;
  locale: Locale;
  dashboardViewMode: DashboardViewMode;
  unitsLayoutMode: UnitsLayoutMode;
}

export type UnitEchelon = 'company' | 'platoon' | 'squad' | 'role_slot';

export type UnitRolePresetKey =
  | 'light_infantry_company'
  | 'mechanized_company'
  | 'command_group'
  | 'infantry_platoon'
  | 'wot_light_infantry_platoon'
  | 'support_platoon'
  | 'logistics_section'
  | 'uav_recon_platoon'
  | 'fpv_strike_platoon'
  | 'loitering_strike_platoon'
  | 'recon_squad'
  | 'platoon_hq'
  | 'infantry_squad'
  | 'wot_section_12'
  | 'uav_flyeye_team'
  | 'fpv_crew'
  | 'warmate_team'
  | 'uav_tech_section'
  | 'mortar_section'
  | 'antitank_section'
  | 'transport_squad'
  | 'company_commander'
  | 'company_deputy'
  | 'company_sergeant_major'
  | 'platoon_leader'
  | 'platoon_sergeant'
  | 'squad_leader'
  | 'assistant_squad_leader'
  | 'section_leader'
  | 'assistant_section_leader'
  | 'machine_gunner'
  | 'mg_gunner'
  | 'ammo_bearer'
  | 'grenadier'
  | 'at_grenadier'
  | 'sharpshooter'
  | 'senior_marksman'
  | 'combat_medic'
  | 'senior_medic'
  | 'radiotelephone_uav'
  | 'senior_radiotelephone'
  | 'radiotelephone'
  | 'senior_sapper'
  | 'sapper'
  | 'uav_operator'
  | 'uav_payload_operator'
  | 'fpv_pilot'
  | 'fpv_navigator'
  | 'uav_technician'
  | 'rifleman'
  | 'driver_mechanic'
  | 'custom';

export interface EquipmentRequirement {
  id: string;
  label: string;
  categoryId: string;
  requiredCount: number;
}

export interface OrgUnitNode {
  id: string;
  parentId: string | null;
  echelon: UnitEchelon;
  rolePreset: UnitRolePresetKey;
  name: string;
  callsign?: string;
  personnelName?: string;
  assignedResourceIds: string[];
  templateId?: string;
  equipmentRequirements?: EquipmentRequirement[];
  notes?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type OrgUnitDraft = Omit<OrgUnitNode, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export interface UnitTemplateNodeSpec {
  key: string;
  echelon: UnitEchelon;
  rolePreset: UnitRolePresetKey;
  name: string;
  nameKey?: string;
  callsignSuffix?: string;
  equipmentRequirements?: EquipmentRequirement[];
  children: UnitTemplateNodeSpec[];
}

export interface UnitTemplateDefinition {
  id: string;
  name: string;
  nameKey?: string;
  description?: string;
  descriptionKey?: string;
  rootEchelon: 'platoon' | 'squad';
  isSystem: boolean;
  rootNode: UnitTemplateNodeSpec;
  createdAt: string;
  updatedAt: string;
}

export type UnitTemplateDraft = Omit<
  UnitTemplateDefinition,
  'id' | 'createdAt' | 'updatedAt'
> & {
  id?: string;
};

export interface ErpSeedBundle {
  categories: CategoryDefinition[];
  resources: ResourceItem[];
  units: OrgUnitNode[];
  unitTemplates: UnitTemplateDefinition[];
}

export interface ErpDataSnapshot {
  schemaVersion: number;
  exportedAt: string;
  categories: CategoryDefinition[];
  resources: ResourceItem[];
  units?: OrgUnitNode[];
  unitTemplates?: UnitTemplateDefinition[];
}

export interface DataRepositoryContract {
  initialize(seedFactory: () => ErpSeedBundle): Promise<ErpSeedBundle>;
  listCategories(): Promise<CategoryDefinition[]>;
  saveCategory(category: CategoryDefinition): Promise<CategoryDefinition>;
  deleteCategory(categoryId: string): Promise<void>;
  listResources(): Promise<ResourceItem[]>;
  saveResource(resource: ResourceItem): Promise<ResourceItem>;
  deleteResource(resourceId: string): Promise<void>;
  listUnits(): Promise<OrgUnitNode[]>;
  saveUnit(unit: OrgUnitNode): Promise<OrgUnitNode>;
  saveUnitsBatch(units: OrgUnitNode[]): Promise<OrgUnitNode[]>;
  deleteUnits(unitIds: string[]): Promise<void>;
  replaceUnits(units: OrgUnitNode[]): Promise<OrgUnitNode[]>;
  listUnitTemplates(): Promise<UnitTemplateDefinition[]>;
  saveUnitTemplate(template: UnitTemplateDefinition): Promise<UnitTemplateDefinition>;
  deleteUnitTemplate(templateId: string): Promise<void>;
  replaceUnitTemplates(templates: UnitTemplateDefinition[]): Promise<UnitTemplateDefinition[]>;
  exportSnapshot(): Promise<ErpDataSnapshot>;
  importSnapshot(snapshot: ErpDataSnapshot): Promise<ErpSeedBundle>;
  resetToSeed(seedFactory: () => ErpSeedBundle): Promise<ErpSeedBundle>;
  clearAllResources(): Promise<void>;
}

export interface ResourceModuleContract {
  validateDraft(draft: ResourceDraft): ValidationResult;
  createResource(draft: ResourceDraft, existingIds: string[]): Promise<ResourceItem>;
  updateResource(existing: ResourceItem, draft: ResourceDraft): Promise<ResourceItem>;
  patchResource(
    existing: ResourceItem,
    patch: Partial<Pick<ResourceItem, 'quantity' | 'condition' | 'status'>>,
  ): Promise<ResourceItem>;
  removeResource(resourceId: string): Promise<void>;
  buildParametersForCategory(
    category: CategoryDefinition | undefined,
    existingParameters?: ResourceParameter[],
  ): ResourceParameter[];
}

export interface CategoryModuleContract {
  validateDraft(draft: CategoryDraft): ValidationResult;
  createCategory(draft: CategoryDraft): Promise<CategoryDefinition>;
  updateCategory(existing: CategoryDefinition, draft: CategoryDraft): Promise<CategoryDefinition>;
  removeCategory(categoryId: string, resources: ResourceItem[]): Promise<void>;
}

export interface UnitModuleContract {
  validateDraft(draft: OrgUnitDraft): ValidationResult;
  createUnit(draft: OrgUnitDraft, existingIds: string[]): Promise<OrgUnitNode>;
  updateUnit(existing: OrgUnitNode, draft: OrgUnitDraft): Promise<OrgUnitNode>;
  removeUnitCascade(unitId: string, allUnits: OrgUnitNode[]): Promise<string[]>;
  collectDescendantIds(unitId: string, allUnits: OrgUnitNode[]): string[];
}
