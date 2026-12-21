
import { MikroORM } from '@mikro-orm/postgresql';
import ormConfig from '../../config/mikro-orm.config';
import { Admin } from '../../modules/admin/entities/admin.entity';
import { User } from '../../modules/user/entities/user.entity';

const ADMINS = [
    { firstName: 'MAHDI', lastName: 'RAFIE', phone: '09188931775' },
    { firstName: 'MORTEZA', lastName: 'MORTEZAEI', phone: '09362532122' },
] as const;

async function seedAdmins() {
    const orm = await MikroORM.init(ormConfig);
    const em = orm.em.fork();

    try {
        for (const adminData of ADMINS) {
            let user = await em.findOne(User, {
                phone: adminData.phone,
            });

            if (!user) {
                console.log(`User ${adminData.phone} not found. Creating a new one.`);
                user = em.create(User, { firstName: adminData.firstName, 
                    lastName: adminData.lastName,
                    phone: adminData.phone });
            }

            const existing = await em.findOne(Admin, { user });

            if (existing) {
                em.assign(user, {
                    firstName: adminData.firstName,
                    lastName: adminData.lastName,
                });

                console.log(`Updated admin ${adminData.phone}`);
            } else {
                em.create(Admin, { user });

                console.log(`Created admin ${adminData.phone}`);
            }
        }

        await em.flush();
        console.log(`Seeded ${ADMINS.length} admins.`);
    } finally {
        await orm.close(true);
    }
}

void seedAdmins().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});
