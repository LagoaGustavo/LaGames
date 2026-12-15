import { definirJogo } from '../../core/jogo';

export default definirJogo({
  id: 'papelito',
  nome: 'Papelito',
  emoji: '📝',
  descricao: 'As mesmas palavras em 4 rodadas, cada uma com regras mais apertadas.',
  jogadores: { min: 4 },
  modos: {
    'um-aparelho': 'Passa o celular: quem dá a dica segura o aparelho.',
    'varios-aparelhos': 'Cada um escreve suas palavras no próprio celular.',
  },
  // Cada um no seu celular chega na Fase 3 (regras online no servidor).
  emBreve: ['varios-aparelhos'],
  carregar: () => import('./jogo'),
});
