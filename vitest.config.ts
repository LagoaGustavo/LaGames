import { defineConfig } from 'vitest/config';

// Testes da lógica pura (motor das salas, regras dos jogos, calendário do Letras): sem navegador e sem servidor.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'ferramentas/**/*.test.mjs'],
    // A instrumentação da cobertura deixa o código mais lento: os testes de tempo afrouxam com ela.
    env: { COBERTURA: process.argv.includes('--coverage') ? '1' : '' },
    // Só com `npm run cobertura`: os motores do Sudoku e do Truco têm de ficar em 100% (design 7.8 de cada um),
    // e a lógica pura das manilhas, do gesto da mão, das dicas de primeira vez, do toque firme, dos
    // anúncios, dos arremessos, do roteiro dos efeitos, das preferências e da mão sem segurar do Truco também.
    // O motor, a corrida e os anúncios do Letras (docs/fase-6-palavra.md) seguem a mesma regra,
    // e também o motor e o gesto do Connect, e o motor e o toque do Mahjong (docs/fase-8-mahjong.md).
    coverage: {
      provider: 'v8',
      include: [
        'src/games/sudoku/motor/**/*.ts',
        'src/games/truco/motor/**/*.ts',
        'src/games/truco/manilhas/**/*.ts',
        'src/games/truco/gestoDaMao.ts',
        'src/games/truco/maoSemSegurar.ts',
        'src/games/truco/primeiraVez.ts',
        'src/games/truco/toqueFirme.ts',
        'src/games/truco/anuncios.ts',
        'src/games/truco/arremessos.ts',
        'src/games/truco/arremessos/desenhos.ts',
        'src/games/truco/roteiro.ts',
        'src/games/truco/preferencias.ts',
        'src/games/palavra/motor/**/*.ts',
        'src/games/palavra/corrida/**/*.ts',
        'src/games/palavra/anuncios.ts',
        'src/games/connect/motor/**/*.ts',
        'src/games/connect/gesto.ts',
        'src/games/mahjong/motor/**/*.ts',
        'src/games/mahjong/toque.ts',
        // Ciranda (docs/fase-9-cruzadinha.md): o motor, o dedo, as regras, o que fica guardado e o que se ouve.
        'src/games/cruzadinha/motor/**/*.ts',
        'src/games/cruzadinha/{anuncios,festa,gesto,regras}.ts',
      ],
      exclude: ['**/*.test.ts'],
      reporter: ['text-summary', 'text'],
      thresholds: { 100: true },
    },
  },
});
