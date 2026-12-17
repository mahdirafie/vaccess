// import { MikroORM } from '@mikro-orm/postgresql';
// import ormConfig from '../../config/mikro-orm.config';
// import { Admin } from '../../modules/admin/entities/admin.entity';

// const ADMINS = [
//   { firstName: 'Admin', lastName: 'One', phone: '09362532122' },
//   { firstName: 'Admin', lastName: 'Two', phone: '09043476782' },
//   { firstName: 'Admin', lastName: 'Three', phone: '09196183291' },
// ] as const;

// async function seedAdmins() {
//   const orm = await MikroORM.init(ormConfig);
//   const em = orm.em.fork();

//   try {
//     for (const adminData of ADMINS) {
//       const existing = await em.findOne(Admin, { phone: adminData.phone });

//       if (existing) {
//         em.assign(existing, {
//           firstName: adminData.firstName,
//           lastName: adminData.lastName,
//         });
//         console.log(`Updated admin ${adminData.phone}`);
//       } else {
//         em.create(Admin, { ...adminData });
//         console.log(`Created admin ${adminData.phone}`);
//       }
//     }

//     await em.flush();
//     console.log(`Seeded ${ADMINS.length} admins.`);
//   } finally {
//     await orm.close(true);
//   }
// }

// void seedAdmins().catch((error: unknown) => {
//   console.error(error);
//   process.exitCode = 1;
// });
