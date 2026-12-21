
import { MikroORM } from '@mikro-orm/postgresql';
import ormConfig from '../../config/mikro-orm.config';
import { User } from '../../modules/user/entities/user.entity';
import { Manager } from '../../modules/manager/entities/manager.entity';

const MANAGERS = [
    { firstName: 'MAHDI', lastName: 'RAFIE', phone: '09188931775' },
    { firstName: 'MORTEZA', lastName: 'MORTEZAEI', phone: '09362532122' },
] as const;

async function seedManagers() {
    const orm = await MikroORM.init(ormConfig);
    const em = orm.em.fork();

    try {
        for (const managerData of MANAGERS) {
            let user = await em.findOne(User, {
                phone: managerData.phone,
            });

            if (!user) {
                console.log(`User ${managerData.phone} not found. Creating a new one.`);
                user = em.create(User, { firstName: managerData.firstName, 
                    lastName: managerData.lastName,
                    phone: managerData.phone });
            }

            const existing = await em.findOne(Manager, { user });

            if (existing) {
                em.assign(user, {
                    firstName: managerData.firstName,
                    lastName: managerData.lastName,
                });

                console.log(`Updated manager ${managerData.phone}`);
            } else {
                em.create(Manager, { user });

                console.log(`Created manager ${managerData.phone}`);
            }
        }

        await em.flush();
        console.log(`Seeded ${MANAGERS.length} managers.`);
    } finally {
        await orm.close(true);
    }
}

void seedManagers().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});
