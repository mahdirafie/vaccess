import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MikroORM } from '@mikro-orm/postgresql';
import ormConfig from '../../config/mikro-orm.config';
import { Province } from '../../modules/building/entities/province.entity';
import { City } from '../../modules/building/entities/city.entity';

type ProvinceSeedRow = {
  id: number;
  name: string;
  slug: string;
  tel_prefix?: string;
};

type CitySeedRow = {
  id: number;
  name: string;
  slug: string;
  province_id: number;
};

function loadJson<T>(fileName: string): T {
  const filePath = join(__dirname, '../data', fileName);
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

async function seedIranLocations() {
  const provincesData = loadJson<ProvinceSeedRow[]>('iran-provinces.json');
  const citiesData = loadJson<CitySeedRow[]>('iran-cities.json');

  const orm = await MikroORM.init(ormConfig);
  const em = orm.em.fork();

  try {
    const officialIdToProvince = new Map<number, Province>();

    for (const row of provincesData) {
      let province = await em.findOne(Province, { officialId: row.id });

      if (province) {
        em.assign(province, {
          name: row.name,
          slug: row.slug,
          telPrefix: row.tel_prefix,
        });
      } else {
        province = em.create(Province, {
          officialId: row.id,
          name: row.name,
          slug: row.slug,
          telPrefix: row.tel_prefix,
        });
      }

      officialIdToProvince.set(row.id, province);
    }

    await em.flush();
    console.log(`Seeded ${provincesData.length} provinces.`);

    let createdOrUpdated = 0;
    for (const row of citiesData) {
      const province = officialIdToProvince.get(row.province_id);
      if (!province) {
        console.warn(
          `Skipping city ${row.name} (${row.id}): unknown province_id ${row.province_id}`,
        );
        continue;
      }

      const officialId = String(row.id);
      let city = await em.findOne(City, { officialId });

      if (city) {
        em.assign(city, {
          name: row.name,
          slug: row.slug,
          province,
        });
      } else {
        city = em.create(City, {
          officialId,
          name: row.name,
          slug: row.slug,
          province,
        });
      }

      createdOrUpdated += 1;
    }

    await em.flush();
    console.log(`Seeded ${createdOrUpdated} cities.`);
  } finally {
    await orm.close(true);
  }
}

void seedIranLocations().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});