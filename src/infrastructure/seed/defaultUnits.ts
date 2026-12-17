import type {
  EquipmentRequirement,
  ErpSeedBundle,
  OrgUnitNode,
  UnitEchelon,
  UnitRolePresetKey,
} from '../../contracts/erp';
import { createSeedCatalog } from './defaultCatalog';
import { createDefaultUnitTemplates } from './defaultUnitTemplates';

const NOW = '2026-12-16T10:00:00.000Z';

function node(
  id: string,
  parentId: string | null,
  echelon: UnitEchelon,
  rolePreset: UnitRolePresetKey,
  name: string,
  order: number,
  options?: {
    callsign?: string;
    personnelName?: string;
    assignedResourceIds?: string[];
    equipmentRequirements?: EquipmentRequirement[];
    notes?: string;
  },
): OrgUnitNode {
  return {
    id,
    parentId,
    echelon,
    rolePreset,
    name,
    order,
    callsign: options?.callsign,
    personnelName: options?.personnelName,
    assignedResourceIds: options?.assignedResourceIds ?? [],
    equipmentRequirements: options?.equipmentRequirements,
    notes: options?.notes,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

export function createSeedUnits(): OrgUnitNode[] {
  return [
    // Level 1: Company
    node('UNIT-0001', null, 'company', 'light_infantry_company', '1 Kompania Lekkiej Piechoty', 1, {
      callsign: 'ALFA',
      notes: 'Pododdział lekkiej piechoty z sekcją pojazdów, wsparciem ogniowym oraz rozpoznaniem BSP.',
    }),

    // Level 2: Platoons & Company Sections
    node('UNIT-0002', 'UNIT-0001', 'platoon', 'command_group', 'Dowództwo i sekcja dowodzenia', 1, {
      callsign: 'ALFA-0',
      assignedResourceIds: ['RES-0009', 'RES-0010'],
      equipmentRequirements: [
        { id: 'req-cmd-elec', label: 'Środki łączności dowództwa', categoryId: 'cat-electronics', requiredCount: 2 },
      ],
    }),
    node('UNIT-0003', 'UNIT-0001', 'platoon', 'infantry_platoon', '1 Pluton Lekkiej Piechoty', 2, {
      callsign: 'ALFA-1',
    }),
    node('UNIT-0004', 'UNIT-0001', 'platoon', 'infantry_platoon', '2 Pluton Lekkiej Piechoty', 3, {
      callsign: 'ALFA-2',
    }),
    node('UNIT-0005', 'UNIT-0001', 'platoon', 'support_platoon', 'Pluton Wsparcia i BSP', 4, {
      callsign: 'ALFA-W',
    }),
    node('UNIT-0006', 'UNIT-0001', 'platoon', 'logistics_section', 'Sekcja Logistyczno-Transportowa', 5, {
      callsign: 'ALFA-L',
      assignedResourceIds: ['RES-0011', 'RES-0012'],
      equipmentRequirements: [
        { id: 'req-log-veh', label: 'Pojazdy transportowe 4x4', categoryId: 'cat-wheeled', requiredCount: 2 },
        { id: 'req-log-trk', label: 'Transportery gąsienicowe', categoryId: 'cat-tracked', requiredCount: 1 },
      ],
    }),

    // Level 3: Command Group Squads
    node('UNIT-0007', 'UNIT-0002', 'squad', 'platoon_hq', 'Grupa Dowódcy Kompanii', 1, {
      callsign: 'ALFA-01',
      assignedResourceIds: ['RES-0008'],
    }),

    // Level 4: Command Group Roles
    node('UNIT-0008', 'UNIT-0007', 'role_slot', 'company_commander', 'Dowódca kompanii', 1, {
      personnelName: 'kpt. Marek Zieliński',
    }),
    node('UNIT-0009', 'UNIT-0007', 'role_slot', 'company_deputy', 'Zastępca dowódcy kompanii', 2, {
      personnelName: 'por. Tomasz Nowak',
    }),
    node('UNIT-0010', 'UNIT-0007', 'role_slot', 'company_sergeant_major', 'Szef kompanii', 3, {
      personnelName: 'st. sierż. Piotr Kaczmarek',
    }),
    node('UNIT-0011', 'UNIT-0007', 'role_slot', 'radiotelephone_uav', 'Radiotelefonista węzła łączności', 4, {
      personnelName: 'kpr. Anna Mazur',
      assignedResourceIds: ['RES-0007'],
    }),

    // Level 3: 1st Platoon Squads
    node('UNIT-0012', 'UNIT-0003', 'squad', 'platoon_hq', 'Dowództwo 1 Plutonu', 1, {
      callsign: 'ALFA-10',
    }),
    node('UNIT-0013', 'UNIT-0003', 'squad', 'infantry_squad', '1 Drużyna Lekkiej Piechoty', 2, {
      callsign: 'ALFA-11',
      equipmentRequirements: [
        { id: 'req-sq1-radio', label: 'Radiostacja drużynowa', categoryId: 'cat-electronics', requiredCount: 1 },
      ],
    }),
    node('UNIT-0014', 'UNIT-0003', 'squad', 'infantry_squad', '2 Drużyna Lekkiej Piechoty', 3, {
      callsign: 'ALFA-12',
    }),
    node('UNIT-0015', 'UNIT-0003', 'squad', 'infantry_squad', '3 Drużyna Lekkiej Piechoty', 4, {
      callsign: 'ALFA-13',
    }),

    // Level 4: 1st Platoon HQ Roles
    node('UNIT-0016', 'UNIT-0012', 'role_slot', 'platoon_leader', 'Dowódca plutonu', 1, {
      personnelName: 'ppor. Jakub Wiśniewski',
    }),
    node('UNIT-0017', 'UNIT-0012', 'role_slot', 'platoon_sergeant', 'Pomocnik dowódcy plutonu', 2, {
      personnelName: 'mł. chor. Adam Wójcik',
    }),

    // Level 4: 1st Squad Polish Infantry Roles
    node('UNIT-0018', 'UNIT-0013', 'role_slot', 'squad_leader', 'Dowódca drużyny', 1, {
      personnelName: 'kpr. Michał Kowalczyk',
    }),
    node('UNIT-0019', 'UNIT-0013', 'role_slot', 'assistant_squad_leader', 'Zastępca dowódcy drużyny', 2, {
      personnelName: 'st. szer. Paweł Kamiński',
    }),
    node('UNIT-0020', 'UNIT-0013', 'role_slot', 'machine_gunner', 'Celowniczy UKM-2000', 3, {
      personnelName: 'szer. Dawid Lewandowski',
    }),
    node('UNIT-0021', 'UNIT-0013', 'role_slot', 'ammo_bearer', 'Amunicyjny', 4, {
      personnelName: 'szer. Kacper Dąbrowski',
    }),
    node('UNIT-0022', 'UNIT-0013', 'role_slot', 'grenadier', 'Strzelec granatnika', 5, {
      personnelName: 'szer. Szymon Kozłowski',
    }),
    node('UNIT-0023', 'UNIT-0013', 'role_slot', 'sharpshooter', 'Strzelec wyborowy', 6, {
      personnelName: 'st. szer. Łukasz Jankowski',
    }),
    node('UNIT-0024', 'UNIT-0013', 'role_slot', 'combat_medic', 'Ratownik pola walki', 7, {
      personnelName: 'szer. Natalia Król',
    }),
    node('UNIT-0025', 'UNIT-0013', 'role_slot', 'rifleman', 'Strzelec', 8, {
      personnelName: 'szer. Bartosz Pawlak',
    }),

    // Level 4: 2nd Squad Roles
    node('UNIT-0026', 'UNIT-0014', 'role_slot', 'squad_leader', 'Dowódca drużyny', 1),
    node('UNIT-0027', 'UNIT-0014', 'role_slot', 'assistant_squad_leader', 'Zastępca dowódcy drużyny', 2),
    node('UNIT-0028', 'UNIT-0014', 'role_slot', 'machine_gunner', 'Celowniczy karabinu maszynowego', 3),
    node('UNIT-0029', 'UNIT-0014', 'role_slot', 'grenadier', 'Strzelec granatnika', 4),

    // Level 4: 3rd Squad Roles
    node('UNIT-0030', 'UNIT-0015', 'role_slot', 'squad_leader', 'Dowódca drużyny', 1),
    node('UNIT-0031', 'UNIT-0015', 'role_slot', 'machine_gunner', 'Celowniczy karabinu maszynowego', 2),
    node('UNIT-0032', 'UNIT-0015', 'role_slot', 'rifleman', 'Strzelec', 3),

    // Level 3: 2nd Platoon Squads
    node('UNIT-0033', 'UNIT-0004', 'squad', 'platoon_hq', 'Dowództwo 2 Plutonu', 1, {
      callsign: 'ALFA-20',
    }),
    node('UNIT-0034', 'UNIT-0004', 'squad', 'infantry_squad', '1 Drużyna Lekkiej Piechoty', 2, {
      callsign: 'ALFA-21',
    }),
    node('UNIT-0035', 'UNIT-0004', 'squad', 'infantry_squad', '2 Drużyna Lekkiej Piechoty', 3, {
      callsign: 'ALFA-22',
    }),
    node('UNIT-0036', 'UNIT-0033', 'role_slot', 'platoon_leader', 'Dowódca plutonu', 1),
    node('UNIT-0037', 'UNIT-0034', 'role_slot', 'squad_leader', 'Dowódca drużyny', 1),
    node('UNIT-0038', 'UNIT-0035', 'role_slot', 'squad_leader', 'Dowódca drużyny', 1),

    // Level 3: Support Platoon Squads
    node('UNIT-0039', 'UNIT-0005', 'squad', 'mortar_section', 'Sekcja Moździerzy 60 mm', 1, {
      callsign: 'ALFA-W1',
    }),
    node('UNIT-0040', 'UNIT-0005', 'squad', 'antitank_section', 'Sekcja Przeciwpancerna (PPK)', 2, {
      callsign: 'ALFA-W2',
    }),
    node('UNIT-0041', 'UNIT-0005', 'squad', 'recon_squad', 'Drużyna Rozpoznawcza / BSP', 3, {
      callsign: 'ALFA-R',
      assignedResourceIds: ['RES-0005', 'RES-0006', 'RES-0013'],
      equipmentRequirements: [
        { id: 'req-uav-kits', label: 'Zestawy BSP / FPV', categoryId: 'cat-drones', requiredCount: 4 },
      ],
    }),
    node('UNIT-0042', 'UNIT-0041', 'role_slot', 'squad_leader', 'Dowódca drużyny rozpoznawczej', 1, {
      personnelName: 'plut. Tomasz Lis',
    }),
    node('UNIT-0043', 'UNIT-0041', 'role_slot', 'uav_operator', 'Operator BSP FlyEye', 2, {
      personnelName: 'kpr. Marcin Wilk',
      assignedResourceIds: ['RES-0005'],
    }),
    node('UNIT-0047', 'UNIT-0041', 'role_slot', 'fpv_pilot', 'Pilot FPV-7 „Osa”', 3, {
      assignedResourceIds: ['RES-0013'],
    }),

    // Level 3: Logistics & Transport Section Squads
    node('UNIT-0044', 'UNIT-0006', 'squad', 'transport_squad', 'Drużyna Transportowa i Transporterów', 1, {
      callsign: 'ALFA-L1',
      assignedResourceIds: ['RES-0001', 'RES-0002', 'RES-0003'],
    }),
    node('UNIT-0045', 'UNIT-0044', 'role_slot', 'squad_leader', 'Dowódca drużyny transportowej', 1, {
      personnelName: 'st. kpr. Rafał Sikora',
    }),
    node('UNIT-0046', 'UNIT-0044', 'role_slot', 'driver_mechanic', 'Kierowca-mechanik (Jelcz / BWP)', 2, {
      personnelName: 'szer. Oskar Brzeziński',
      assignedResourceIds: ['RES-0001', 'RES-0003'],
    }),
  ];
}

export function createFullSeedBundle(): ErpSeedBundle {
  const catalog = createSeedCatalog();
  return {
    categories: catalog.categories,
    resources: catalog.resources,
    units: createSeedUnits(),
    unitTemplates: createDefaultUnitTemplates(),
  };
}

