import { definirJogo } from '../../core/jogo';
import icone from './logo-simbolo.svg';
import { NOME } from './textos';

export default definirJogo({
  id: 'cruzadinha',
  nome: NOME,
  emoji: '🌸',
  icone,
  descricao: 'Ligue as letras da roda e complete a cruzadinha.',
  jogadores: { min: 1, max: 1 },
  modos: {
    'um-aparelho': 'Solo.',
  },
  carregar: () => import('./jogo'),
});
