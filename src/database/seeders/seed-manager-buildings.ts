import { EntityManager, MikroORM } from '@mikro-orm/postgresql';
import ormConfig from '../../config/mikro-orm.config';
import { User } from '../../modules/user/entities/user.entity';
import { Manager } from '../../modules/manager/entities/manager.entity';
import { Building } from '../../modules/building/entities/building.entity';
import { Unit } from '../../modules/building/entities/unit.entity';
import { City } from '../../modules/building/entities/city.entity';

const FLOOR_COUNT = 10;
const UNITS_PER_FLOOR = 4;

const MANAGER_BUILDINGS = [
  {
    firstName: 'MORTEZA',
    lastName: 'MORTEZAEI',
    phone: '09362532122',
    buildingName: 'ساختمان مرتضی مرتضایی',
  },
  {
    firstName: 'MAHDI',
    lastName: 'RAFIE',
    phone: '09188931775',
    buildingName: 'ساختمان مهدی رفیعی',
  },
] as const;

function unitNameFor(floor: number, indexOnFloor: number): string {
  return `${floor}${String(indexOnFloor).padStart(2, '0')}`;
}

async function ensureUnits(
  em: EntityManager,
  building: Building,
): Promise<number> {
  let created = 0;

  for (let floor = 1; floor <= FLOOR_COUNT; floor += 1) {
    for (let indexOnFloor = 1; indexOnFloor <= UNITS_PER_FLOOR; indexOnFloor += 1) {
      const name = unitNameFor(floor, indexOnFloor);
      const existing = await em.findOne(Unit, {
        building: { id: building.id },
        name,
      });

      if (existing) {
        continue;
      }

      em.create(Unit, {
        building,
        floor,
        name,
      });
      created += 1;
    }
  }

  return created;
}

async function seedManagerBuildings() {
  const orm = await MikroORM.init(ormConfig);
  const em = orm.em.fork();

  try {
    const city = await em.findOne(City, { slug: 'تهران' });
    if (!city) {
      throw new Error(
        'City "تهران" not found. Run npm run seed:iran-locations first.',
      );
    }

    for (const entry of MANAGER_BUILDINGS) {
      let user = await em.findOne(User, { phone: entry.phone });

      if (!user) {
        user = em.create(User, {
          firstName: entry.firstName,
          lastName: entry.lastName,
          phone: entry.phone,
        });
        console.log(`Created user ${entry.phone}`);
      } else {
        em.assign(user, {
          firstName: entry.firstName,
          lastName: entry.lastName,
        });
      }

      let manager = await em.findOne(Manager, { user });

      if (!manager) {
        manager = em.create(Manager, { user });
        console.log(`Created manager ${entry.phone}`);
      }

      await em.flush();

      const loadedManager = await em.findOneOrFail(
        Manager,
        { id: manager.id },
        { populate: ['buildings.units'] },
      );

      let building = loadedManager.buildings
        .getItems()
        .find((b) => b.name === entry.buildingName);

      if (!building) {
        building = em.create(Building, {
          name: entry.buildingName,
          city,
          floorCount: FLOOR_COUNT,
          address: 'آدرس نمونه — تهران',
        });
        loadedManager.buildings.add(building);
        await em.flush();
        console.log(`Created building "${entry.buildingName}" for ${entry.phone}`);
      } else if (building.floorCount !== FLOOR_COUNT) {
        em.assign(building, { floorCount: FLOOR_COUNT });
        console.log(`Updated floor count for "${entry.buildingName}"`);
      } else {
        console.log(`Building "${entry.buildingName}" already exists for ${entry.phone}`);
      }

      const unitsCreated = await ensureUnits(em, building);
      await em.flush();

      if (unitsCreated > 0) {
        console.log(
          `Added ${unitsCreated} units to "${entry.buildingName}" (${FLOOR_COUNT} floors × ${UNITS_PER_FLOOR} units)`,
        );
      } else {
        console.log(
          `Units already complete for "${entry.buildingName}" (${FLOOR_COUNT * UNITS_PER_FLOOR} units)`,
        );
      }
    }

    console.log(`Seeded ${MANAGER_BUILDINGS.length} manager buildings.`);
  } finally {
    await orm.close(true);
  }
}

void seedManagerBuildings().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});