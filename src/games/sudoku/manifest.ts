import { definirJogo } from '../../core/jogo';

export default definirJogo({
  id: 'sudoku',
  nome: 'Sudoku',
  emoji: '🔢',
  descricao: 'Preencha a grade de 1 a 9 sem repetir.',
  jogadores: { min: 1, max: 1 },
  modos: {
    'um-aparelho': 'Solo.',
  },
});
