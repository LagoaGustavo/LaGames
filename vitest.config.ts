import { defineConfig } from 'vitest/config';

// Testes da lógica pura (motor das salas, regras dos jogos): sem navegador e sem servidor.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // A instrumentação da cobertura deixa o código mais lento: os testes de tempo afrouxam com ela.
    env: { COBERTURA: process.argv.includes('--coverage') ? '1' : '' },
    // Só com `npm run cobertura`: o motor do Sudoku tem de ficar em 100% (design 7.8).
    coverage: {
      provider: 'v8',
      include: ['src/games/sudoku/motor/**/*.ts'],
      exclude: ['**/*.test.ts'],
      reporter: ['text-summary', 'text'],
      thresholds: { 100: true },
    },
  },
});
