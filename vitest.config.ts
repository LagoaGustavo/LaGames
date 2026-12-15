import { defineConfig } from 'vitest/config';

// Testes da lógica pura (motor das salas, regras dos jogos): sem navegador e sem servidor.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});
