/**
 * O palpite à espera de resposta (docs/fase-6-palavra.md, seção 3). A sala não numera respostas: quem
 * diz o que houve com ele é a próxima visão, um aviso ou a volta da conexão. Puro, e só no celular.
 *
 * Nunca se reenvia sozinho; e, como leva a corrida, a palavra e a tentativa, mandado de novo pela
 * pessoa ele não vale duas vezes.
 */
import { chave } from '../palavras/leitor';
import type { MinhaCorrida } from './tipos';

export interface Envio {
  corrida: number;
  palavra: number;
  tentativa: number;
  /** Em chave. */
  letras: string;
}

/**
 * - aceito: as dicas dele chegaram.
 * - fechou: a palavra dele acabou, por ele mesmo ou de outro jeito.
 * - devolvido: recusado, perdido no caminho, ou o lugar dele já é de outro palpite (um que demorou tanto que
 *   foi dado como perdido, e tinha valido); as letras voltam para o trilho.
 * - esperando: o que chegou é a jogada de outra pessoa.
 */
export type Desfecho = 'esperando' | 'aceito' | 'fechou' | 'devolvido';

export interface Sinais {
  /** Chegou um aviso que ainda não tinha sido visto. */
  avisou: boolean;
  /** A conexão caiu depois do envio, e esta é a primeira visão desde então. */
  voltou: boolean;
}

export function desfechoDo(envio: Envio, minha: MinhaCorrida, { avisou, voltou }: Sinais): Desfecho {
  if (minha.palavra > envio.palavra) return 'fechou';
  const noLugar = minha.lances.at(envio.tentativa);
  if (noLugar) return chave(noLugar.grafia) === envio.letras ? 'aceito' : 'devolvido';
  return avisou || voltou ? 'devolvido' : 'esperando';
}
