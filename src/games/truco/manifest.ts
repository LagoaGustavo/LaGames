import { definirJogo } from '../../core/jogo';

export default definirJogo({
  id: 'truco',
  nome: 'Truco',
  emoji: '🃏',
  descricao: 'Blefe, truco e seis! Em duplas ou mano a mano.',
  jogadores: { min: 2, max: 4 },
  modos: {
    'varios-aparelhos': 'Cada um com suas cartas no próprio celular.',
  },
});
