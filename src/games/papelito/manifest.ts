import { definirJogo } from '../../core/jogo';
import icone from './logo-simbolo.svg';

export default definirJogo({
  id: 'papelito',
  nome: 'Papelito',
  emoji: '📝',
  icone,
  descricao: 'As mesmas palavras em 4 rodadas, cada uma com regras mais apertadas.',
  jogadores: { min: 4 },
  modos: {
    'um-aparelho': 'Passa o celular: quem dá a dica segura o aparelho.',
    'varios-aparelhos': 'Cada um escreve suas palavras no próprio celular.',
  },
  carregar: () => import('./jogo'),
});
