import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: {
      DATABASE_URL: 'postgres://postgres:postgres@localhost:5433/retrobid_test',
      TYPEORM_SYNCHRONIZE: 'true',
      JWT_SECRET: 'testtesttesttesttesttesttesttes=',
      TZ: 'Europe/Berlin',
    },
  },
});
