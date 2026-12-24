import { definirJogo } from '../../core/jogo';
import icone from './logo-simbolo.svg';

export default definirJogo({
  id: 'mahjong',
  nome: 'Mahjong',
  emoji: '🀄',
  icone,
  descricao: 'Ache os pares e limpe a mesa.',
  jogadores: { min: 1, max: 1 },
  modos: {
    'um-aparelho': 'Solo.',
  },
  carregar: () => import('./jogo'),
});
