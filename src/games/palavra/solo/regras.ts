/**
 * A partida no modo um celular: a palavra do dia e o jogo livre (docs/fase-6-palavra.md, seção 3).
 * Pura, no formato RegrasOnline: roda em `criarPartidaLocal` (src/core/partida-local.ts).
 *
 * - Secreta e palpites são chaves; as dicas são calculadas (`lancesDe`), nunca guardadas.
 * - `inicial()` é uma partida vazia que nunca é jogada: a de verdade nasce de `novaDoDia` ou
 *   `novaLivre` e entra em `criarPartidaLocal` pelo `retomar`.
 * - Palpite recusado vira aviso, com a frase pronta, e não gasta tentativa.
 */
import { AcaoInvalida, definirRegras } from '../../../core/sala/contrato';
import { dataValida } from '../motor/dia';
import { dicas, LETRAS, TENTATIVAS, type Lance } from '../motor/dicas';
import { faltaNoPalpite } from '../motor/exigente';
import { existe } from '../palavras/dicionario';
import { chave } from '../palavras/leitor';
import { palavraDoDia, sortearLivre } from '../palavras/secretas';
import { faltamLetras, JA_TENTOU, NAO_CONHECO, recadoDaFalta } from '../textos';

export type TipoDePartida = 'dia' | 'livre';
export type Fim = null | 'acertou' | 'naoDeu';

export interface Partida {
  /** 'd:2026-12-22' ou 'l:<quando começou>:<secreta>'. */
  id: string;
  /** 'AAAA-MM-DD', só na do dia: continua valendo para o dia em que começou. */
  data?: string;
  secreta: string;
  palpites: readonly string[];
  exigente: boolean;
  fim: Fim;
}

export type AcaoDoSolo = { tipo: 'palpite'; letras: string };

/* ------------------------------------------------------------------ Partida nova */

export function novaDoDia(data: string, exigente: boolean): Partida {
  return { id: `d:${data}`, data, secreta: palavraDoDia(data), palpites: [], exigente, fim: null };
}

export interface NovaLivre {
  /** As palavras livres que já saíram neste celular (nas estatísticas). */
  jogadas: readonly string[];
  exigente: boolean;
  agora: number;
  aleatorio: () => number;
}

export function novaLivre({ jogadas, exigente, agora, aleatorio }: NovaLivre): Partida {
  const secreta = sortearLivre(jogadas, aleatorio);
  return { id: `l:${agora}:${secreta}`, secreta, palpites: [], exigente, fim: null };
}

/* ------------------------------------------------------------------ Consultas */

export const tipoDaPartida = (partida: Partida): TipoDePartida => (partida.data === undefined ? 'livre' : 'dia');

/** Os palpites com as dicas, na ordem. */
export function lancesDe({ palpites, secreta }: Partida): Lance[] {
  return palpites.map((letras) => ({ letras, dicas: dicas(letras, secreta) }));
}

function fimDe(palpites: readonly string[], secreta: string): Fim {
  if (palpites.at(-1) === secreta) return 'acertou';
  return palpites.length >= TENTATIVAS ? 'naoDeu' : null;
}

/* ------------------------------------------------------------------ Regras */

export function lerAcao(entrada: unknown): AcaoDoSolo {
  const a = (entrada ?? {}) as Record<string, unknown>;
  if (a.tipo !== 'palpite' || typeof a.letras !== 'string') throw new AcaoInvalida('Ação inválida.');
  const letras = chave(a.letras);
  if (!/^[a-z]*$/.test(letras) || letras.length > LETRAS) throw new AcaoInvalida('Ação inválida.');
  return { tipo: 'palpite', letras };
}

export function aplicar(partida: Partida, { letras }: AcaoDoSolo): Partida {
  if (!partida.id) throw new AcaoInvalida('Nenhuma partida aberta.');
  if (partida.fim) throw new AcaoInvalida('A partida acabou.');
  if (letras.length < LETRAS) throw new AcaoInvalida(faltamLetras(letras.length));
  if (partida.palpites.includes(letras)) throw new AcaoInvalida(JA_TENTOU);
  // A secreta vale mesmo que uma lista nova já não a conheça: recusar a palavra certa seria o pior erro.
  if (letras !== partida.secreta && !existe(letras)) throw new AcaoInvalida(NAO_CONHECO);
  const falta = partida.exigente ? faltaNoPalpite(letras, lancesDe(partida)) : null;
  if (falta) throw new AcaoInvalida(recadoDaFalta(falta));
  const palpites = [...partida.palpites, letras];
  return { ...partida, palpites, fim: fimDe(palpites, partida.secreta) };
}

export const regrasDoSolo = definirRegras<Partida, AcaoDoSolo, Partida>({
  inicial: () => ({ id: '', secreta: '', palpites: [], exigente: false, fim: null }),
  lerAcao,
  aplicar,
  // Um celular só: não há de quem esconder.
  visao: (partida) => partida,
});

/* ------------------------------------------------------------------ Ler o que estava guardado */

const ehChave = (x: unknown): x is string => typeof x === 'string' && /^[a-z]{5}$/.test(x);

/** Uma partida guardada (no save ou nas estatísticas), ou null se não fizer sentido. */
export function lerPartida(dados: unknown): Partida | null {
  if (typeof dados !== 'object' || dados === null) return null;
  const { id, data, secreta, palpites, exigente, fim } = dados as Record<string, unknown>;
  if (typeof id !== 'string' || !ehChave(secreta) || typeof exigente !== 'boolean') return null;
  if (data === undefined ? !id.startsWith('l:') : !dataValida(data) || id !== `d:${data}`) return null;
  if (!Array.isArray(palpites) || palpites.length > TENTATIVAS || !palpites.every(ehChave)) return null;
  // Sem repetir, e ninguém joga depois de acertar.
  if (new Set(palpites).size !== palpites.length || palpites.slice(0, -1).includes(secreta)) return null;
  return fim === fimDe(palpites, secreta) ? (dados as Partida) : null;
}
