import type {
  CategoryDefinition,
  DataRepositoryContract,
  ErpDataSnapshot,
  ErpSeedBundle,
  OrgUnitNode,
  ResourceItem,
  UnitTemplateDefinition,
} from '../../contracts/erp';

const DB_NAME = 'horyzont_mini_erp_db';
const DB_VERSION = 3;
const STORE_CATEGORIES = 'categories';
const STORE_RESOURCES = 'resources';
const STORE_UNITS = 'units';
const STORE_UNIT_TEMPLATES = 'unit_templates';
const STORE_META = 'meta';

const FALLBACK_CAT_KEY = 'horyzont_erp_categories_v1';
const FALLBACK_RES_KEY = 'horyzont_erp_resources_v1';
const FALLBACK_UNITS_KEY = 'horyzont_erp_units_v1';
const FALLBACK_TEMPLATES_KEY = 'horyzont_erp_unit_templates_v1';
const FALLBACK_SEEDED_KEY = 'horyzont_erp_seeded_v1';
const FALLBACK_UNITS_SEEDED_KEY = 'horyzont_erp_units_seeded_v1';
const FALLBACK_TEMPLATES_SEEDED_KEY = 'horyzont_erp_unit_templates_seeded_v1';

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CATEGORIES)) {
        db.createObjectStore(STORE_CATEGORIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RESOURCES)) {
        db.createObjectStore(STORE_RESOURCES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_UNITS)) {
        db.createObjectStore(STORE_UNITS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_UNIT_TEMPLATES)) {
        db.createObjectStore(STORE_UNIT_TEMPLATES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${storeName}`));
  });
}

async function getMetaFlag(db: IDBDatabase, key: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(key);
    req.onsuccess = () => resolve(Boolean(req.result?.value));
    req.onerror = () => reject(req.error ?? new Error('Failed reading meta store'));
  });
}

async function setMetaFlag(db: IDBDatabase, key: string, value: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed writing meta store'));
  });
}

async function putInStore<T>(db: IDBDatabase, storeName: string, item: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed writing ${storeName}`));
  });
}

async function putManyInStore<T>(db: IDBDatabase, storeName: string, items: T[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed batch writing ${storeName}`));
  });
}

async function deleteFromStore(db: IDBDatabase, storeName: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed deleting from ${storeName}`));
  });
}

async function deleteManyFromStore(
  db: IDBDatabase,
  storeName: string,
  ids: string[],
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const id of ids) {
      store.delete(id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed batch deleting from ${storeName}`));
  });
}

async function replaceStoreContents<T>(
  db: IDBDatabase,
  storeName: string,
  items: T[],
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed replacing ${storeName}`));
  });
}

function readFallback<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeFallback<T>(key: string, data: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

export class IndexedDbErpRepository implements DataRepositoryContract {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private useFallback = !isIndexedDbAvailable();

  private async getDb(): Promise<IDBDatabase | null> {
    if (this.useFallback) return null;
    try {
      if (!this.dbPromise) {
        this.dbPromise = openDatabase();
      }
      return await this.dbPromise;
    } catch {
      this.useFallback = true;
      return null;
    }
  }

  async initialize(seedFactory: () => ErpSeedBundle): Promise<ErpSeedBundle> {
    const db = await this.getDb();
    if (!db) {
      const seeded = window.localStorage.getItem(FALLBACK_SEEDED_KEY) === 'true';
      const unitsSeeded = window.localStorage.getItem(FALLBACK_UNITS_SEEDED_KEY) === 'true';
      const templatesSeeded = window.localStorage.getItem(FALLBACK_TEMPLATES_SEEDED_KEY) === 'true';
      if (!seeded) {
        const seed = seedFactory();
        writeFallback(FALLBACK_CAT_KEY, seed.categories);
        writeFallback(FALLBACK_RES_KEY, seed.resources);
        writeFallback(FALLBACK_UNITS_KEY, seed.units);
        writeFallback(FALLBACK_TEMPLATES_KEY, seed.unitTemplates);
        window.localStorage.setItem(FALLBACK_SEEDED_KEY, 'true');
        window.localStorage.setItem(FALLBACK_UNITS_SEEDED_KEY, 'true');
        window.localStorage.setItem(FALLBACK_TEMPLATES_SEEDED_KEY, 'true');
        return seed;
      }
      const categories = readFallback<CategoryDefinition>(FALLBACK_CAT_KEY);
      const resources = readFallback<ResourceItem>(FALLBACK_RES_KEY);
      let units = readFallback<OrgUnitNode>(FALLBACK_UNITS_KEY);
      let unitTemplates = readFallback<UnitTemplateDefinition>(FALLBACK_TEMPLATES_KEY);
      if (!unitsSeeded && units.length === 0) {
        units = seedFactory().units;
        writeFallback(FALLBACK_UNITS_KEY, units);
        window.localStorage.setItem(FALLBACK_UNITS_SEEDED_KEY, 'true');
      }
      if (!templatesSeeded && unitTemplates.length === 0) {
        unitTemplates = seedFactory().unitTemplates;
        writeFallback(FALLBACK_TEMPLATES_KEY, unitTemplates);
        window.localStorage.setItem(FALLBACK_TEMPLATES_SEEDED_KEY, 'true');
      }
      return { categories, resources, units, unitTemplates };
    }

    const [seeded, unitsSeeded, templatesSeeded, categories, resources, units, unitTemplates] =
      await Promise.all([
        getMetaFlag(db, 'seeded'),
        getMetaFlag(db, 'unitsSeeded'),
        getMetaFlag(db, 'unitTemplatesSeeded'),
        getAllFromStore<CategoryDefinition>(db, STORE_CATEGORIES),
        getAllFromStore<ResourceItem>(db, STORE_RESOURCES),
        getAllFromStore<OrgUnitNode>(db, STORE_UNITS),
        getAllFromStore<UnitTemplateDefinition>(db, STORE_UNIT_TEMPLATES),
      ]);

    if (!seeded && categories.length === 0 && resources.length === 0) {
      const seed = seedFactory();
      await replaceStoreContents(db, STORE_CATEGORIES, seed.categories);
      await replaceStoreContents(db, STORE_RESOURCES, seed.resources);
      await replaceStoreContents(db, STORE_UNITS, seed.units);
      await replaceStoreContents(db, STORE_UNIT_TEMPLATES, seed.unitTemplates);
      await setMetaFlag(db, 'seeded', true);
      await setMetaFlag(db, 'unitsSeeded', true);
      await setMetaFlag(db, 'unitTemplatesSeeded', true);
      return seed;
    }

    let nextUnits = units;
    let nextTemplates = unitTemplates;

    if (!unitsSeeded && units.length === 0) {
      nextUnits = seedFactory().units;
      await replaceStoreContents(db, STORE_UNITS, nextUnits);
      await setMetaFlag(db, 'unitsSeeded', true);
    }

    if (!templatesSeeded && unitTemplates.length === 0) {
      nextTemplates = seedFactory().unitTemplates;
      await replaceStoreContents(db, STORE_UNIT_TEMPLATES, nextTemplates);
      await setMetaFlag(db, 'unitTemplatesSeeded', true);
    }

    return { categories, resources, units: nextUnits, unitTemplates: nextTemplates };
  }

  async listCategories(): Promise<CategoryDefinition[]> {
    const db = await this.getDb();
    if (!db) return readFallback<CategoryDefinition>(FALLBACK_CAT_KEY);
    return getAllFromStore<CategoryDefinition>(db, STORE_CATEGORIES);
  }

  async saveCategory(category: CategoryDefinition): Promise<CategoryDefinition> {
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<CategoryDefinition>(FALLBACK_CAT_KEY);
      const next = all.some((c) => c.id === category.id)
        ? all.map((c) => (c.id === category.id ? category : c))
        : [...all, category];
      writeFallback(FALLBACK_CAT_KEY, next);
      return category;
    }
    await putInStore(db, STORE_CATEGORIES, category);
    return category;
  }

  async deleteCategory(categoryId: string): Promise<void> {
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<CategoryDefinition>(FALLBACK_CAT_KEY);
      writeFallback(
        FALLBACK_CAT_KEY,
        all.filter((c) => c.id !== categoryId),
      );
      return;
    }
    await deleteFromStore(db, STORE_CATEGORIES, categoryId);
  }

  async listResources(): Promise<ResourceItem[]> {
    const db = await this.getDb();
    if (!db) return readFallback<ResourceItem>(FALLBACK_RES_KEY);
    return getAllFromStore<ResourceItem>(db, STORE_RESOURCES);
  }

  async saveResource(resource: ResourceItem): Promise<ResourceItem> {
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<ResourceItem>(FALLBACK_RES_KEY);
      const next = all.some((r) => r.id === resource.id)
        ? all.map((r) => (r.id === resource.id ? resource : r))
        : [...all, resource];
      writeFallback(FALLBACK_RES_KEY, next);
      return resource;
    }
    await putInStore(db, STORE_RESOURCES, resource);
    return resource;
  }

  async deleteResource(resourceId: string): Promise<void> {
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<ResourceItem>(FALLBACK_RES_KEY);
      writeFallback(
        FALLBACK_RES_KEY,
        all.filter((r) => r.id !== resourceId),
      );
      return;
    }
    await deleteFromStore(db, STORE_RESOURCES, resourceId);
  }

  async listUnits(): Promise<OrgUnitNode[]> {
    const db = await this.getDb();
    if (!db) return readFallback<OrgUnitNode>(FALLBACK_UNITS_KEY);
    return getAllFromStore<OrgUnitNode>(db, STORE_UNITS);
  }

  async saveUnit(unit: OrgUnitNode): Promise<OrgUnitNode> {
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<OrgUnitNode>(FALLBACK_UNITS_KEY);
      const next = all.some((u) => u.id === unit.id)
        ? all.map((u) => (u.id === unit.id ? unit : u))
        : [...all, unit];
      writeFallback(FALLBACK_UNITS_KEY, next);
      return unit;
    }
    await putInStore(db, STORE_UNITS, unit);
    return unit;
  }

  async saveUnitsBatch(units: OrgUnitNode[]): Promise<OrgUnitNode[]> {
    if (units.length === 0) return [];
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<OrgUnitNode>(FALLBACK_UNITS_KEY);
      const incoming = new Map(units.map((u) => [u.id, u]));
      const merged = all.map((u) => incoming.get(u.id) ?? u);
      const existingSet = new Set(all.map((u) => u.id));
      for (const u of units) {
        if (!existingSet.has(u.id)) merged.push(u);
      }
      writeFallback(FALLBACK_UNITS_KEY, merged);
      return units;
    }
    await putManyInStore(db, STORE_UNITS, units);
    return units;
  }

  async deleteUnits(unitIds: string[]): Promise<void> {
    const db = await this.getDb();
    if (!db) {
      const idSet = new Set(unitIds);
      const all = readFallback<OrgUnitNode>(FALLBACK_UNITS_KEY);
      writeFallback(
        FALLBACK_UNITS_KEY,
        all.filter((u) => !idSet.has(u.id)),
      );
      return;
    }
    await deleteManyFromStore(db, STORE_UNITS, unitIds);
  }

  async replaceUnits(units: OrgUnitNode[]): Promise<OrgUnitNode[]> {
    const db = await this.getDb();
    if (!db) {
      writeFallback(FALLBACK_UNITS_KEY, units);
      window.localStorage.setItem(FALLBACK_UNITS_SEEDED_KEY, 'true');
      return units;
    }
    await replaceStoreContents(db, STORE_UNITS, units);
    await setMetaFlag(db, 'unitsSeeded', true);
    return units;
  }

  async listUnitTemplates(): Promise<UnitTemplateDefinition[]> {
    const db = await this.getDb();
    if (!db) return readFallback<UnitTemplateDefinition>(FALLBACK_TEMPLATES_KEY);
    return getAllFromStore<UnitTemplateDefinition>(db, STORE_UNIT_TEMPLATES);
  }

  async saveUnitTemplate(template: UnitTemplateDefinition): Promise<UnitTemplateDefinition> {
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<UnitTemplateDefinition>(FALLBACK_TEMPLATES_KEY);
      const next = all.some((tpl) => tpl.id === template.id)
        ? all.map((tpl) => (tpl.id === template.id ? template : tpl))
        : [...all, template];
      writeFallback(FALLBACK_TEMPLATES_KEY, next);
      return template;
    }
    await putInStore(db, STORE_UNIT_TEMPLATES, template);
    return template;
  }

  async deleteUnitTemplate(templateId: string): Promise<void> {
    const db = await this.getDb();
    if (!db) {
      const all = readFallback<UnitTemplateDefinition>(FALLBACK_TEMPLATES_KEY);
      writeFallback(
        FALLBACK_TEMPLATES_KEY,
        all.filter((tpl) => tpl.id !== templateId),
      );
      return;
    }
    await deleteFromStore(db, STORE_UNIT_TEMPLATES, templateId);
  }

  async replaceUnitTemplates(
    templates: UnitTemplateDefinition[],
  ): Promise<UnitTemplateDefinition[]> {
    const db = await this.getDb();
    if (!db) {
      writeFallback(FALLBACK_TEMPLATES_KEY, templates);
      window.localStorage.setItem(FALLBACK_TEMPLATES_SEEDED_KEY, 'true');
      return templates;
    }
    await replaceStoreContents(db, STORE_UNIT_TEMPLATES, templates);
    await setMetaFlag(db, 'unitTemplatesSeeded', true);
    return templates;
  }

  async exportSnapshot(): Promise<ErpDataSnapshot> {
    const [categories, resources, units, unitTemplates] = await Promise.all([
      this.listCategories(),
      this.listResources(),
      this.listUnits(),
      this.listUnitTemplates(),
    ]);
    return {
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      categories,
      resources,
      units,
      unitTemplates,
    };
  }

  async importSnapshot(snapshot: ErpDataSnapshot): Promise<ErpSeedBundle> {
    const units = Array.isArray(snapshot.units) ? snapshot.units : [];
    const unitTemplates = Array.isArray(snapshot.unitTemplates)
      ? snapshot.unitTemplates
      : await this.listUnitTemplates();
    const db = await this.getDb();
    if (!db) {
      writeFallback(FALLBACK_CAT_KEY, snapshot.categories);
      writeFallback(FALLBACK_RES_KEY, snapshot.resources);
      writeFallback(FALLBACK_UNITS_KEY, units);
      writeFallback(FALLBACK_TEMPLATES_KEY, unitTemplates);
      window.localStorage.setItem(FALLBACK_SEEDED_KEY, 'true');
      window.localStorage.setItem(FALLBACK_UNITS_SEEDED_KEY, 'true');
      window.localStorage.setItem(FALLBACK_TEMPLATES_SEEDED_KEY, 'true');
      return {
        categories: snapshot.categories,
        resources: snapshot.resources,
        units,
        unitTemplates,
      };
    }
    await replaceStoreContents(db, STORE_CATEGORIES, snapshot.categories);
    await replaceStoreContents(db, STORE_RESOURCES, snapshot.resources);
    await replaceStoreContents(db, STORE_UNITS, units);
    await replaceStoreContents(db, STORE_UNIT_TEMPLATES, unitTemplates);
    await setMetaFlag(db, 'seeded', true);
    await setMetaFlag(db, 'unitsSeeded', true);
    await setMetaFlag(db, 'unitTemplatesSeeded', true);
    return {
      categories: snapshot.categories,
      resources: snapshot.resources,
      units,
      unitTemplates,
    };
  }

  async resetToSeed(seedFactory: () => ErpSeedBundle): Promise<ErpSeedBundle> {
    const seed = seedFactory();
    const db = await this.getDb();
    if (!db) {
      writeFallback(FALLBACK_CAT_KEY, seed.categories);
      writeFallback(FALLBACK_RES_KEY, seed.resources);
      writeFallback(FALLBACK_UNITS_KEY, seed.units);
      writeFallback(FALLBACK_TEMPLATES_KEY, seed.unitTemplates);
      window.localStorage.setItem(FALLBACK_SEEDED_KEY, 'true');
      window.localStorage.setItem(FALLBACK_UNITS_SEEDED_KEY, 'true');
      window.localStorage.setItem(FALLBACK_TEMPLATES_SEEDED_KEY, 'true');
      return seed;
    }
    await replaceStoreContents(db, STORE_CATEGORIES, seed.categories);
    await replaceStoreContents(db, STORE_RESOURCES, seed.resources);
    await replaceStoreContents(db, STORE_UNITS, seed.units);
    await replaceStoreContents(db, STORE_UNIT_TEMPLATES, seed.unitTemplates);
    await setMetaFlag(db, 'seeded', true);
    await setMetaFlag(db, 'unitsSeeded', true);
    await setMetaFlag(db, 'unitTemplatesSeeded', true);
    return seed;
  }

  async clearAllResources(): Promise<void> {
    const db = await this.getDb();
    if (!db) {
      writeFallback(FALLBACK_RES_KEY, []);
      window.localStorage.setItem(FALLBACK_SEEDED_KEY, 'true');
      return;
    }
    await replaceStoreContents(db, STORE_RESOURCES, []);
    await setMetaFlag(db, 'seeded', true);
  }
}

export const erpRepository: DataRepositoryContract = new IndexedDbErpRepository();
