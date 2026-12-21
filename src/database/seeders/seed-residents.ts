
import { MikroORM } from '@mikro-orm/postgresql';
import ormConfig from '../../config/mikro-orm.config';
import { User } from '../../modules/user/entities/user.entity';
import { Manager } from '../../modules/manager/entities/manager.entity';
import { Resident } from '../../modules/resident/entities/resident.entity';

const RESIDENTS = [
    { firstName: 'MAHDI', lastName: 'RAFIE', phone: '09188931775' },
    { firstName: 'MORTEZA', lastName: 'MORTEZAEI', phone: '09362532122' },
    { firstName: 'MOHADESE', lastName: 'DAVOODI', phone: '09184377232' },
    { firstName: 'MILAD', lastName: 'TALAEI', phone: '09217357668' },
] as const;

async function seedResidents() {
    const orm = await MikroORM.init(ormConfig);
    const em = orm.em.fork();

    try {
        for (const residentData of RESIDENTS) {
            let user = await em.findOne(User, {
                phone: residentData.phone,
            });

            if (!user) {
                console.log(`User ${residentData.phone} not found. Creating a new one.`);
                user = em.create(User, { firstName: residentData.firstName, 
                    lastName: residentData.lastName,
                    phone: residentData.phone });
            }

            const existing = await em.findOne(Resident, { user });

            if (existing) {
                em.assign(user, {
                    firstName: residentData.firstName,
                    lastName: residentData.lastName,
                });

                console.log(`Updated resident ${residentData.phone}`);
            } else {
                em.create(Resident, { user });

                console.log(`Created resident ${residentData.phone}`);
            }
        }

        await em.flush();
        console.log(`Seeded ${RESIDENTS.length} residents.`);
    } finally {
        await orm.close(true);
    }
}

void seedResidents().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});
