import { MikroORM } from '@mikro-orm/postgresql';
import ormConfig from '../../config/mikro-orm.config';
import { Plan } from '../../modules/plan/entities/plan.entity';

type PlanSeed = {
  title: string;
  maxBarbers: number;
  months: number;
  price: number;
  descriptions: string[];
};

const MONTHS = [6, 12, 24, 36] as const;

const PLAN_TIERS = [
  {
    title: 'free',
    maxBarbers: 2,
    days: 7,
    basePrice: 0,
    descriptions: ['Free trial', 'Up to 2 barbers'],
  },
  {
    title: 'boronxz',
    maxBarbers: 1,
    basePrice: 100000,
    descriptions: ['Bronze plan', 'Up to 1 barber'],
  },
  {
    title: 'silver',
    maxBarbers: 5,
    basePrice: 300000,
    descriptions: ['Silver plan', 'Up to 5 barbers'],
  },
  {
    title: 'golden',
    maxBarbers: 50,
    basePrice: 900000,
    descriptions: ['Golden plan', 'Up to 50 barbers'],
  },
] as const;

function buildPlans(): PlanSeed[] {
  const plans: PlanSeed[] = [];

  for (const tier of PLAN_TIERS) {
    if (tier.title === 'free') {
      plans.push({
        title: tier.title,
        maxBarbers: tier.maxBarbers,
        months: 0,
        price: 0,
        descriptions: [...tier.descriptions, '7 days duration'],
      });
      continue;
    }

    for (const months of MONTHS) {
      const price = Math.round((tier.basePrice * months) / 6);
      plans.push({
        title: tier.title,
        maxBarbers: tier.maxBarbers,
        months,
        price,
        descriptions: [...tier.descriptions, `${months} months duration`],
      });
    }
  }

  return plans;
}

async function seedPlans() {
  const orm = await MikroORM.init(ormConfig);
  const em = orm.em.fork();

  try {
    const plans = buildPlans();

    for (const planData of plans) {
      const existing = await em.findOne(Plan, {
        title: planData.title,
        months: planData.months,
      });

      if (existing) {
        em.assign(existing, {
          price: planData.price,
          maxBarbers: planData.maxBarbers,
          descriptions: planData.descriptions,
        });
        console.log(`Updated plan ${planData.title} (${planData.months} months)`);
      } else {
        em.create(Plan, planData);
        console.log(`Created plan ${planData.title} (${planData.months} months)`);
      }
    }

    await em.flush();
    console.log(`Seeded ${plans.length} plans.`);
  } finally {
    await orm.close(true);
  }
}

void seedPlans().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
