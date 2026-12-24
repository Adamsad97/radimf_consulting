import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Un fichier à la fois : ils partagent la base, et une connexion y efface les sessions expirées d'un autre test.
    fileParallelism: false,
  },
});
