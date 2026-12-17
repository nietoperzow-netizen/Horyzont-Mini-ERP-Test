import type {
  EquipmentRequirement,
  UnitRolePresetKey,
  UnitTemplateDefinition,
  UnitTemplateNodeSpec,
} from '../../contracts/erp';

const NOW = '2026-12-16T10:00:00.000Z';

function slot(
  key: string,
  rolePreset: UnitRolePresetKey,
  nameKey: string,
  name: string,
): UnitTemplateNodeSpec {
  return {
    key,
    echelon: 'role_slot',
    rolePreset,
    nameKey,
    name,
    children: [],
  };
}

function buildWot12Section(key: string, name: string, callsignSuffix?: string): UnitTemplateNodeSpec {
  return {
    key,
    echelon: 'squad',
    rolePreset: 'wot_section_12',
    name,
    callsignSuffix,
    equipmentRequirements: [
      {
        id: `${key}-req-radio`,
        label: 'Radiostacja taktyczna VHF',
        categoryId: 'cat-electronics',
        requiredCount: 2,
      },
    ],
    children: [
      slot(`${key}-1`, 'section_leader', 'units.presets.section_leader', 'Dowódca sekcji'),
      slot(`${key}-2`, 'assistant_section_leader', 'units.presets.assistant_section_leader', 'Zastępca dowódcy sekcji'),
      slot(`${key}-3`, 'senior_marksman', 'units.presets.senior_marksman', 'Starszy strzelec wyborowy'),
      slot(`${key}-4`, 'sharpshooter', 'units.presets.sharpshooter', 'Strzelec wyborowy'),
      slot(`${key}-5`, 'mg_gunner', 'units.presets.mg_gunner', 'Strzelec (celowniczy) KM'),
      slot(`${key}-6`, 'at_grenadier', 'units.presets.at_grenadier', 'Strzelec granatnika ppanc'),
      slot(`${key}-7`, 'senior_radiotelephone', 'units.presets.senior_radiotelephone', 'Starszy radiotelefonista'),
      slot(`${key}-8`, 'radiotelephone', 'units.presets.radiotelephone', 'Radiotelefonista'),
      slot(`${key}-9`, 'senior_sapper', 'units.presets.senior_sapper', 'Starszy saper'),
      slot(`${key}-10`, 'sapper', 'units.presets.sapper', 'Saper'),
      slot(`${key}-11`, 'senior_medic', 'units.presets.senior_medic', 'Starszy ratownik (TCCC)'),
      slot(`${key}-12`, 'combat_medic', 'units.presets.combat_medic', 'Ratownik (TCCC)'),
    ],
  };
}

function buildClassicInfantrySquad(
  key: string,
  name: string,
  callsignSuffix?: string,
): UnitTemplateNodeSpec {
  return {
    key,
    echelon: 'squad',
    rolePreset: 'infantry_squad',
    name,
    callsignSuffix,
    equipmentRequirements: [
      {
        id: `${key}-req-radio`,
        label: 'Radiostacja drużynowa',
        categoryId: 'cat-electronics',
        requiredCount: 1,
      },
    ],
    children: [
      slot(`${key}-1`, 'squad_leader', 'units.presets.squad_leader', 'Dowódca drużyny'),
      slot(`${key}-2`, 'assistant_squad_leader', 'units.presets.assistant_squad_leader', 'Zastępca dowódcy drużyny'),
      slot(`${key}-3`, 'machine_gunner', 'units.presets.machine_gunner', 'Celowniczy karabinu maszynowego'),
      slot(`${key}-4`, 'ammo_bearer', 'units.presets.ammo_bearer', 'Amunicyjny'),
      slot(`${key}-5`, 'grenadier', 'units.presets.grenadier', 'Strzelec granatnika'),
      slot(`${key}-6`, 'sharpshooter', 'units.presets.sharpshooter', 'Strzelec wyborowy'),
      slot(`${key}-7`, 'combat_medic', 'units.presets.combat_medic', 'Ratownik pola walki'),
      slot(`${key}-8`, 'rifleman', 'units.presets.rifleman', 'Strzelec'),
    ],
  };
}

function buildFlyEyeTeam(
  key: string,
  name: string,
  callsignSuffix?: string,
  reqs?: EquipmentRequirement[],
): UnitTemplateNodeSpec {
  return {
    key,
    echelon: 'squad',
    rolePreset: 'uav_flyeye_team',
    name,
    callsignSuffix,
    equipmentRequirements: reqs ?? [
      {
        id: `${key}-req-uav`,
        label: 'Zestaw BSP FlyEye',
        categoryId: 'cat-drones',
        requiredCount: 1,
      },
      {
        id: `${key}-req-veh`,
        label: 'Pojazd zespołu BSP',
        categoryId: 'cat-wheeled',
        requiredCount: 1,
      },
    ],
    children: [
      slot(`${key}-1`, 'squad_leader', 'units.presets.squad_leader', 'Dowódca zespołu BSP'),
      slot(`${key}-2`, 'uav_operator', 'units.presets.uav_operator', 'Operator lotu BSP'),
      slot(`${key}-3`, 'uav_payload_operator', 'units.presets.uav_payload_operator', 'Operator głowicy EO/IR'),
      slot(`${key}-4`, 'driver_mechanic', 'units.presets.driver_mechanic', 'Kierowca-mechanik'),
    ],
  };
}

function buildFpvCrew(
  key: string,
  name: string,
  callsignSuffix?: string,
): UnitTemplateNodeSpec {
  return {
    key,
    echelon: 'squad',
    rolePreset: 'fpv_crew',
    name,
    callsignSuffix,
    equipmentRequirements: [
      {
        id: `${key}-req-fpv`,
        label: 'Zestaw uderzeniowy FPV',
        categoryId: 'cat-drones',
        requiredCount: 1,
      },
      {
        id: `${key}-req-elec`,
        label: 'Gogle / Stacja naziemna FPV',
        categoryId: 'cat-electronics',
        requiredCount: 1,
      },
    ],
    children: [
      slot(`${key}-1`, 'squad_leader', 'units.presets.squad_leader', 'Dowódca zespołu FPV'),
      slot(`${key}-2`, 'fpv_pilot', 'units.presets.fpv_pilot', 'Pilot FPV'),
      slot(`${key}-3`, 'fpv_navigator', 'units.presets.fpv_navigator', 'Nawigator / Operator łączności'),
      slot(`${key}-4`, 'uav_technician', 'units.presets.uav_technician', 'Technik polowy / Uzbrojenie'),
    ],
  };
}

function buildWarmateTeam(
  key: string,
  name: string,
  callsignSuffix?: string,
): UnitTemplateNodeSpec {
  return {
    key,
    echelon: 'squad',
    rolePreset: 'warmate_team',
    name,
    callsignSuffix,
    equipmentRequirements: [
      {
        id: `${key}-req-bsu`,
        label: 'Zestaw amunicji krążącej Warmate',
        categoryId: 'cat-drones',
        requiredCount: 1,
      },
      {
        id: `${key}-req-veh`,
        label: 'Pojazd zespołu BSU',
        categoryId: 'cat-wheeled',
        requiredCount: 1,
      },
    ],
    children: [
      slot(`${key}-1`, 'squad_leader', 'units.presets.squad_leader', 'Dowódca zespołu BSU'),
      slot(`${key}-2`, 'uav_operator', 'units.presets.uav_operator', 'Operator systemu uderzeniowego'),
      slot(`${key}-3`, 'uav_technician', 'units.presets.uav_technician', 'Technik uzbrojenia BSU'),
      slot(`${key}-4`, 'driver_mechanic', 'units.presets.driver_mechanic', 'Kierowca-mechanik'),
    ],
  };
}

export function createDefaultUnitTemplates(): UnitTemplateDefinition[] {
  return [
    {
      id: 'TPL-WOT-PLLP',
      nameKey: 'units.templates.wotPlatoonName',
      name: 'Pluton lekkiej piechoty WOT (3×12)',
      descriptionKey: 'units.templates.wotPlatoonDesc',
      description: 'Dowództwo plutonu oraz 3 dwunastoosobowe sekcje lekkiej piechoty WOT („Wspaniała Dwunastka”).',
      rootEchelon: 'platoon',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: {
        key: 'wot-platoon',
        echelon: 'platoon',
        rolePreset: 'wot_light_infantry_platoon',
        nameKey: 'units.presets.wot_light_infantry_platoon',
        name: 'Pluton lekkiej piechoty (WOT)',
        children: [
          {
            key: 'wot-hq',
            echelon: 'squad',
            rolePreset: 'platoon_hq',
            nameKey: 'units.presets.platoon_hq',
            name: 'Dowództwo plutonu',
            callsignSuffix: '0',
            children: [
              slot('wot-hq-1', 'platoon_leader', 'units.presets.platoon_leader', 'Dowódca plutonu'),
              slot('wot-hq-2', 'platoon_sergeant', 'units.presets.platoon_sergeant', 'Pomocnik dowódcy plutonu'),
              slot('wot-hq-3', 'radiotelephone', 'units.presets.radiotelephone', 'Radiotelefonista plutonu'),
            ],
          },
          buildWot12Section('wot-sec-1', '1 Sekcja Lekkiej Piechoty (WOT)', '1'),
          buildWot12Section('wot-sec-2', '2 Sekcja Lekkiej Piechoty (WOT)', '2'),
          buildWot12Section('wot-sec-3', '3 Sekcja Lekkiej Piechoty (WOT)', '3'),
        ],
      },
    },
    {
      id: 'TPL-INF-PL',
      nameKey: 'units.templates.classicPlatoonName',
      name: 'Pluton piechoty z drużynami (klasyczny)',
      descriptionKey: 'units.templates.classicPlatoonDesc',
      description: 'Dowództwo plutonu oraz 3 ośmioosobowe drużyny piechoty wojsk operacyjnych.',
      rootEchelon: 'platoon',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: {
        key: 'inf-platoon',
        echelon: 'platoon',
        rolePreset: 'infantry_platoon',
        nameKey: 'units.presets.infantry_platoon',
        name: 'Pluton piechoty',
        children: [
          {
            key: 'inf-hq',
            echelon: 'squad',
            rolePreset: 'platoon_hq',
            nameKey: 'units.presets.platoon_hq',
            name: 'Dowództwo plutonu',
            callsignSuffix: '0',
            children: [
              slot('inf-hq-1', 'platoon_leader', 'units.presets.platoon_leader', 'Dowódca plutonu'),
              slot('inf-hq-2', 'platoon_sergeant', 'units.presets.platoon_sergeant', 'Pomocnik dowódcy plutonu'),
            ],
          },
          buildClassicInfantrySquad('inf-sq-1', '1 Drużyna Piechoty', '1'),
          buildClassicInfantrySquad('inf-sq-2', '2 Drużyna Piechoty', '2'),
          buildClassicInfantrySquad('inf-sq-3', '3 Drużyna Piechoty', '3'),
        ],
      },
    },
    {
      id: 'TPL-BSP-FLYEYE',
      nameKey: 'units.templates.flyEyePlatoonName',
      name: 'Pluton rozpoznawczo-obrazowy BSP (FlyEye)',
      descriptionKey: 'units.templates.flyEyePlatoonDesc',
      description: 'Dowództwo, 2 zespoły rozpoznawcze klasy FlyEye oraz sekcja techniczno-retransmisyjna.',
      rootEchelon: 'platoon',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: {
        key: 'flyeye-platoon',
        echelon: 'platoon',
        rolePreset: 'uav_recon_platoon',
        nameKey: 'units.presets.uav_recon_platoon',
        name: 'Pluton rozpoznawczo-obrazowy BSP',
        children: [
          {
            key: 'flyeye-hq',
            echelon: 'squad',
            rolePreset: 'platoon_hq',
            nameKey: 'units.presets.platoon_hq',
            name: 'Dowództwo plutonu BSP',
            callsignSuffix: '0',
            children: [
              slot('flyeye-hq-1', 'platoon_leader', 'units.presets.platoon_leader', 'Dowódca plutonu BSP'),
              slot('flyeye-hq-2', 'platoon_sergeant', 'units.presets.platoon_sergeant', 'Pomocnik dowódcy plutonu'),
            ],
          },
          buildFlyEyeTeam('flyeye-t1', '1 Zespół BSP FlyEye', '1'),
          buildFlyEyeTeam('flyeye-t2', '2 Zespół BSP FlyEye', '2'),
          {
            key: 'flyeye-tech',
            echelon: 'squad',
            rolePreset: 'uav_tech_section',
            nameKey: 'units.presets.uav_tech_section',
            name: 'Sekcja techniczna i retransmisji',
            callsignSuffix: 'T',
            equipmentRequirements: [
              {
                id: 'flyeye-tech-req-elec',
                label: 'Węzeł retransmisyjny / Zasilanie',
                categoryId: 'cat-electronics',
                requiredCount: 1,
              },
            ],
            children: [
              slot('flyeye-tech-1', 'uav_technician', 'units.presets.uav_technician', 'Technik obsługi naziemnej BSP'),
              slot('flyeye-tech-2', 'radiotelephone', 'units.presets.radiotelephone', 'Specjalista łączności i retransmisji'),
            ],
          },
        ],
      },
    },
    {
      id: 'TPL-BSP-FPV',
      nameKey: 'units.templates.fpvPlatoonName',
      name: 'Pluton rozpoznawczo-uderzeniowy FPV',
      descriptionKey: 'units.templates.fpvPlatoonDesc',
      description: 'Dowództwo, 3 załogi FPV (pilot, nawigator, technik) oraz sekcja warsztatowo-amunicyjna.',
      rootEchelon: 'platoon',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: {
        key: 'fpv-platoon',
        echelon: 'platoon',
        rolePreset: 'fpv_strike_platoon',
        nameKey: 'units.presets.fpv_strike_platoon',
        name: 'Pluton rozpoznawczo-uderzeniowy FPV',
        children: [
          {
            key: 'fpv-hq',
            echelon: 'squad',
            rolePreset: 'platoon_hq',
            nameKey: 'units.presets.platoon_hq',
            name: 'Dowództwo plutonu FPV',
            callsignSuffix: '0',
            children: [
              slot('fpv-hq-1', 'platoon_leader', 'units.presets.platoon_leader', 'Dowódca plutonu FPV'),
              slot('fpv-hq-2', 'platoon_sergeant', 'units.presets.platoon_sergeant', 'Koordynator wsparcia BSP'),
            ],
          },
          buildFpvCrew('fpv-c1', '1 Zespół FPV', '1'),
          buildFpvCrew('fpv-c2', '2 Zespół FPV', '2'),
          buildFpvCrew('fpv-c3', '3 Zespół FPV', '3'),
          {
            key: 'fpv-tech',
            echelon: 'squad',
            rolePreset: 'uav_tech_section',
            nameKey: 'units.presets.uav_tech_section',
            name: 'Sekcja warsztatowa i ładowania',
            callsignSuffix: 'W',
            equipmentRequirements: [
              {
                id: 'fpv-tech-req-wh',
                label: 'Pakiety akumulatorów / Części',
                categoryId: 'cat-warehouse',
                requiredCount: 1,
              },
            ],
            children: [
              slot('fpv-tech-1', 'uav_technician', 'units.presets.uav_technician', 'Technik montażu i serwisu FPV'),
              slot('fpv-tech-2', 'driver_mechanic', 'units.presets.driver_mechanic', 'Kierowca wozu warsztatowego'),
            ],
          },
        ],
      },
    },
    {
      id: 'TPL-BSP-WARMATE',
      nameKey: 'units.templates.warmatePlatoonName',
      name: 'Pluton uderzeniowy BSU (Warmate)',
      descriptionKey: 'units.templates.warmatePlatoonDesc',
      description: 'Pluton amunicji krążącej Warmate z dwoma zespołami uderzeniowymi.',
      rootEchelon: 'platoon',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: {
        key: 'warmate-platoon',
        echelon: 'platoon',
        rolePreset: 'loitering_strike_platoon',
        nameKey: 'units.presets.loitering_strike_platoon',
        name: 'Pluton uderzeniowy BSU (Warmate)',
        children: [
          {
            key: 'warmate-hq',
            echelon: 'squad',
            rolePreset: 'platoon_hq',
            nameKey: 'units.presets.platoon_hq',
            name: 'Dowództwo plutonu BSU',
            callsignSuffix: '0',
            children: [
              slot('warmate-hq-1', 'platoon_leader', 'units.presets.platoon_leader', 'Dowódca plutonu BSU'),
              slot('warmate-hq-2', 'platoon_sergeant', 'units.presets.platoon_sergeant', 'Pomocnik dowódcy plutonu'),
            ],
          },
          buildWarmateTeam('warmate-t1', '1 Zespół Uderzeniowy Warmate', '1'),
          buildWarmateTeam('warmate-t2', '2 Zespół Uderzeniowy Warmate', '2'),
        ],
      },
    },
    {
      id: 'TPL-SUPPORT-PL',
      nameKey: 'units.templates.supportPlatoonName',
      name: 'Pluton wsparcia (klp)',
      descriptionKey: 'units.templates.supportPlatoonDesc',
      description: 'Pluton wsparcia kompanii lekkiej piechoty: moździerze 60 mm, PPK oraz drużyna rozpoznawcza BSP.',
      rootEchelon: 'platoon',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: {
        key: 'sup-platoon',
        echelon: 'platoon',
        rolePreset: 'support_platoon',
        nameKey: 'units.presets.support_platoon',
        name: 'Pluton wsparcia',
        children: [
          {
            key: 'sup-hq',
            echelon: 'squad',
            rolePreset: 'platoon_hq',
            nameKey: 'units.presets.platoon_hq',
            name: 'Dowództwo plutonu wsparcia',
            callsignSuffix: '0',
            children: [
              slot('sup-hq-1', 'platoon_leader', 'units.presets.platoon_leader', 'Dowódca plutonu wsparcia'),
            ],
          },
          {
            key: 'sup-mortar',
            echelon: 'squad',
            rolePreset: 'mortar_section',
            nameKey: 'units.presets.mortar_section',
            name: 'Sekcja Moździerzy 60 mm',
            callsignSuffix: '1',
            children: [
              slot('sup-m-1', 'squad_leader', 'units.presets.squad_leader', 'Dowódca sekcji moździerzy'),
              slot('sup-m-2', 'grenadier', 'units.presets.grenadier', 'Celowniczy moździerza'),
              slot('sup-m-3', 'ammo_bearer', 'units.presets.ammo_bearer', 'Ładowniczy / Amunicyjny'),
            ],
          },
          {
            key: 'sup-at',
            echelon: 'squad',
            rolePreset: 'antitank_section',
            nameKey: 'units.presets.antitank_section',
            name: 'Sekcja Przeciwpancerna (PPK)',
            callsignSuffix: '2',
            children: [
              slot('sup-at-1', 'squad_leader', 'units.presets.squad_leader', 'Dowódca sekcji PPK'),
              slot('sup-at-2', 'at_grenadier', 'units.presets.at_grenadier', 'Operator PPK'),
              slot('sup-at-3', 'ammo_bearer', 'units.presets.ammo_bearer', 'Amunicyjny'),
            ],
          },
          buildFlyEyeTeam('sup-uav', 'Drużyna Rozpoznawcza BSP', 'R', [
            {
              id: 'sup-uav-req-drone',
              label: 'Zestaw BSP taktyczny',
              categoryId: 'cat-drones',
              requiredCount: 1,
            },
          ]),
        ],
      },
    },
    {
      id: 'TPL-WOT-SEC12',
      nameKey: 'units.templates.wotSectionName',
      name: 'Sekcja lekkiej piechoty WOT (12 os.)',
      descriptionKey: 'units.templates.wotSectionDesc',
      description: 'Pełna 12-osobowa sekcja WOT („Wspaniała Dwunastka”) ze wszystkimi etatami funkcyjnymi.',
      rootEchelon: 'squad',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: buildWot12Section('wot-sec-standalone', 'Sekcja Lekkiej Piechoty (WOT)'),
    },
    {
      id: 'TPL-INF-SQUAD',
      nameKey: 'units.templates.classicSquadName',
      name: 'Drużyna piechoty (8 os.)',
      descriptionKey: 'units.templates.classicSquadDesc',
      description: 'Klasyczna 8-osobowa drużyna piechoty gotowa do dodania w wybranym plutonie.',
      rootEchelon: 'squad',
      isSystem: true,
      createdAt: NOW,
      updatedAt: NOW,
      rootNode: buildClassicInfantrySquad('inf-sq-standalone', 'Drużyna Piechoty'),
    },
  ];
}
