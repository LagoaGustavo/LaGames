import { definirJogo } from '../../core/jogo';
import icone from './logo-simbolo.svg';

/**
 * O Truco (docs/fase-5-truco.md): na etapa 12 ele sai do "Em breve" e abre sempre (até ali, só com
 * `?bancada` no endereço).
 */
export default definirJogo({
  id: 'truco',
  nome: 'Truco',
  emoji: '🃏',
  icone,
  descricao: 'Blefe, truco e seis! Em duplas, todos na mesma mesa.',
  jogadores: { min: 4, max: 4 },
  modos: {
    'varios-aparelhos': 'Cada um com suas cartas no próprio celular.',
  },
  carregar: () => import('./jogo'),
});
