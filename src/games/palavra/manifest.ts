import { definirJogo } from '../../core/jogo';
import icone from './logo-simbolo.svg';

export default definirJogo({
  id: 'palavra',
  nome: 'Letras',
  emoji: '🔤',
  icone,
  descricao: 'Ache a palavra de 5 letras.',
  jogadores: { min: 1, max: 16 },
  modos: {
    'um-aparelho': 'Palavra do dia e jogo livre.',
    'varios-aparelhos': 'Corrida: as mesmas palavras, ganha quem chegar primeiro.',
  },
  carregar: () => import('./jogo'),
});
