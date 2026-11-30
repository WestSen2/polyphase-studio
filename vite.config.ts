import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const repository = process.env.GITHUB_REPOSITORY;
const pagesBase = process.env.GITHUB_ACTIONS && repository
  ? `/${repository.split('/')[1]}/`
  : '/';

export default defineConfig({
  base: pagesBase,
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 7100,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
