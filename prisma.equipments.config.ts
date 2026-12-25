import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: './prisma/equipments.prisma',
  migrations: {
    path: './prisma/equipments-migrations',
    seed: 'tsx prisma/equipments-seed.ts',
  },
  datasource: {
    url: env('EQUIPMENTS_DATABASE_URL'),
  },
});