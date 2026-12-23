/** O que os dois cartões da entrada dizem em cada situação (design, tela [1]). Puro. */
import { grafia } from '../palavras/dicionario';
import { diaFeito, NOME_DA_PARTIDA, porExtenso, tentativaDaVez } from '../textos';
import type { Partida } from './regras';
import type { SituacaoDoDia } from './sessao';

export interface Cartao {
  titulo: string;
  linha: string;
}

const continuar = (qual: string, { palpites }: Partida): Cartao => ({ titulo: `Continuar ${qual}`, linha: tentativaDaVez(palpites.length).replace('t', 'T') });

export function cartaoDoDia(situacao: SituacaoDoDia): Cartao {
  if (situacao.tipo === 'novo') return { titulo: NOME_DA_PARTIDA.dia, linha: `${porExtenso(situacao.hoje)} · igual para todos` };
  const { partida } = situacao;
  if (situacao.tipo === 'noMeio') return continuar('a palavra do dia', partida);
  return {
    titulo: `${NOME_DA_PARTIDA.dia}: ${grafia(partida.secreta).toUpperCase()}`,
    linha: diaFeito(partida.fim === 'acertou' ? partida.palpites.length : null),
  };
}

export function cartaoDaLivre(noMeio: Partida | null): Cartao {
  return noMeio ? continuar('o jogo livre', noMeio) : { titulo: NOME_DA_PARTIDA.livre, linha: 'Quantas quiser' };
}
