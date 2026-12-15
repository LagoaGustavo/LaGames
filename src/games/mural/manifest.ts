import { definirJogo } from '../../core/jogo';

/**
 * App de teste das salas online (docs/PLANO.md, 6.1). Sai do catálogo quando
 * o Papelito em vários aparelhos estiver pronto (Fase 3).
 */
export default definirJogo({
  id: 'mural',
  nome: 'Mural (teste)',
  emoji: '🧪',
  descricao: 'Recados ao vivo entre celulares, para testar as salas online.',
  jogadores: { min: 2, max: 16 },
  modos: {
    'varios-aparelhos': 'Cada um no seu celular, mandando recados.',
  },
  carregar: () => import('./jogo'),
});
