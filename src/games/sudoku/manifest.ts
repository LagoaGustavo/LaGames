import { definirJogo } from '../../core/jogo';
import icone from './logo-simbolo.svg';

// A Bancada (medir o gerador no celular) continua escondida: abre pelo link discreto da
// abertura, que só aparece com `?bancada` no endereço.
export default definirJogo({
  id: 'sudoku',
  nome: 'Sudoku',
  emoji: '🔢',
  icone,
  descricao: 'Preencha a grade de 1 a 9 sem repetir.',
  jogadores: { min: 1, max: 1 },
  modos: {
    'um-aparelho': 'Solo.',
  },
  carregar: () => import('./jogo'),
});
