import { definirJogo } from '../../core/jogo';
import icone from './logo-simbolo.svg';

export default definirJogo({
  id: 'connect',
  nome: 'Connect',
  emoji: '🧩',
  icone,
  descricao: 'Ligue os pares e cubra o chão inteiro.',
  jogadores: { min: 1, max: 1 },
  modos: {
    'um-aparelho': 'Solo.',
  },
  carregar: () => import('./jogo'),
});
