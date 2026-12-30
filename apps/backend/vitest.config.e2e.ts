import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // только для тестов; настоящий секрет задаётся в .env
    env: { JWT_ACCESS_SECRET: 'e2e-only-secret-not-for-production-use' },
  },
});
