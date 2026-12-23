/**
 * As regras da corrida, puras, no formato RegrasOnline: rodam na sala (worker/sala.ts), que guarda o
 * estado e confere cada palpite (docs/fase-6-palavra.md, seção 3).
 *
 * - Todo mundo recebe a mesma sequência, na mesma ordem, e cada pessoa anda no seu ritmo.
 * - O acerto que completa a meta acaba a corrida na mesma hora: o 1º lugar é de uma pessoa só, e o que
 *   chegar depois não conta. Errar e pular não contam: a pessoa segue até completar em acertos.
 * - Não há limite de tempo. Só uma corrida abandonada, 10 minutos sem palpite, a sala encerra sozinha.
 * - O palpite traz a corrida, a palavra e a tentativa a que se refere: repetido ou atrasado, não vale
 *   duas vezes nem entra na palavra errada.
 * - A sequência sai só das palavras livres: a corrida nunca entrega uma palavra do dia.
 */
import { AUTOR_DA_SALA, AcaoInvalida, definirRegras, type Contexto } from '../../../core/sala/contrato';
import { LETRAS, TENTATIVAS } from '../motor/dicas';
import { existe } from '../palavras/dicionario';
import { chave } from '../palavras/leitor';
import { LIVRE } from '../palavras/livre';
import { AINDA_NAO, JA_TENTOU, NAO_CONHECO, PALPITE_PASSADO } from '../textos';
import { META_PADRAO, metaValida } from './meta';
import { quemComanda, quemLarga } from './pessoas';
import { certasDe } from './placar';
import {
  FOLGA_NA_LARGADA_MS,
  LARGADA_MS,
  MINIMO_DE_PESSOAS,
  PALAVRAS_A_MAIS,
  PARADA_MS,
  PERTO_DO_FIM,
  type AcaoDaCorrida,
  type Como,
  type Corredor,
  type Corrida,
  type EstadoDaCorrida,
  type Fim,
  type VisaoDaCorrida,
} from './tipos';
import { alcanceDa, visao } from './visao';

/** As palavras da corrida, em chaves: as do jogo livre. */
const LIVRES: readonly string[] = LIVRE.map(chave);

export function estadoInicial(): EstadoDaCorrida {
  return { v: 1, fase: 'preparar', meta: META_PADRAO, soAssistem: [], corrida: null, usadas: [] };
}

/* ------------------------------------------------------------------ A sequência */

/** Tira `quantas` da lista (ou todas, se não houver), em ordem sorteada. Gasta a lista. */
function tirar(quantas: number, lista: string[], aleatorio: () => number): string[] {
  const tiradas: string[] = [];
  while (tiradas.length < quantas && lista.length) {
    const i = Math.floor(aleatorio() * lista.length);
    tiradas.push(lista[i]);
    // A última ocupa o lugar da que saiu: não precisa empurrar a lista.
    lista[i] = lista.at(-1)!;
    lista.pop();
  }
  return tiradas;
}

/**
 * `quantas` palavras para emendar na `sequencia`, sem repetir o que já está nela. As `usadas` (já
 * reveladas na sala) só voltam se as outras acabarem; e uma palavra só se repete na mesma corrida se o
 * conjunto inteiro já tiver saído. Nos dois casos, volta primeiro a que apareceu há mais tempo.
 */
export function sortearPalavras(quantas: number, sequencia: readonly string[], usadas: readonly string[], aleatorio: () => number): string[] {
  const fora = new Set([...sequencia, ...usadas]);
  const novas = tirar(quantas, LIVRES.filter((p) => !fora.has(p)), aleatorio);
  // Um conjunto guarda a primeira vez de cada uma: de trás para a frente, é a última aparição que conta.
  const antigas = [...new Set([...usadas, ...sequencia, ...novas].reverse())].reverse();
  return [...novas, ...tirar(quantas, antigas.slice(0, quantas - novas.length), aleatorio)];
}

/** Perto do fim da sequência, ela cresce, igual para todo mundo. */
function comPalavras(corrida: Corrida, usadas: readonly string[], aleatorio: () => number): Corrida {
  const { sequencia } = corrida;
  if (alcanceDa(corrida) <= sequencia.length - PERTO_DO_FIM) return corrida;
  return { ...corrida, sequencia: [...sequencia, ...sortearPalavras(PALAVRAS_A_MAIS, sequencia, usadas, aleatorio)] };
}

/* ------------------------------------------------------------------ Ler o que veio da rede */

const invalida = () => new AcaoInvalida('Ação inválida.');

function inteiro(valor: unknown): number {
  if (!Number.isInteger(valor) || (valor as number) < 0) throw invalida();
  return valor as number;
}

export function lerAcao(entrada: unknown): AcaoDaCorrida {
  const a = (entrada ?? {}) as Record<string, unknown>;
  switch (a.tipo) {
    case 'comecar':
    case 'preparar':
    case 'encerrar':
    case 'correr':
    case 'prazo':
      return { tipo: a.tipo };
    case 'meta':
      if (!metaValida(a.palavras)) throw invalida();
      return { tipo: 'meta', palavras: a.palavras };
    case 'assistir':
      if (typeof a.sim !== 'boolean') throw invalida();
      return { tipo: 'assistir', sim: a.sim };
    case 'palpite': {
      const letras = typeof a.letras === 'string' && a.letras.length <= 2 * LETRAS ? chave(a.letras) : '';
      if (letras.length !== LETRAS || !/^[a-z]*$/.test(letras)) throw invalida();
      return { tipo: 'palpite', corrida: inteiro(a.corrida), palavra: inteiro(a.palavra), tentativa: inteiro(a.tentativa), letras };
    }
    case 'pular':
      return { tipo: 'pular', corrida: inteiro(a.corrida), palavra: inteiro(a.palavra) };
    default:
      throw invalida();
  }
}

/* ------------------------------------------------------------------ Aplicar */

export function aplicar(estado: EstadoDaCorrida, acao: AcaoDaCorrida, ctx: Contexto): EstadoDaCorrida {
  switch (acao.tipo) {
    case 'meta':
      exigirComando(ctx);
      foraDaCorrida(estado);
      return { ...estado, meta: acao.palavras };
    case 'preparar':
      exigirComando(ctx);
      foraDaCorrida(estado);
      return { ...estado, fase: 'preparar' };
    case 'comecar':
      exigirComando(ctx);
      foraDaCorrida(estado);
      return comecar(estado, ctx);
    case 'encerrar':
      exigirComando(ctx);
      return acabar(estado, correndo(estado), 'encerrada', ctx.agora);
    case 'prazo': {
      const corrida = correndo(estado);
      if (ctx.autor !== AUTOR_DA_SALA || ctx.agora < prazo(estado)!) throw invalida();
      return acabar(estado, corrida, 'parada', ctx.agora);
    }
    case 'assistir': {
      const outros = estado.soAssistem.filter((id) => id !== ctx.autor);
      return { ...estado, soAssistem: acao.sim ? [...outros, ctx.autor] : outros };
    }
    case 'correr':
      return correr(estado, ctx);
    case 'palpite':
      return palpite(estado, acao, ctx);
    case 'pular':
      return pular(estado, acao, ctx);
  }
}

function exigirComando({ autor, jogadores }: Contexto): void {
  if (autor !== quemComanda(jogadores)) throw new AcaoInvalida('Só quem comanda a sala pode fazer isso.');
}

function foraDaCorrida(estado: EstadoDaCorrida): void {
  if (estado.fase === 'corrida') throw new AcaoInvalida('A corrida já começou.');
}

function correndo({ fase, corrida }: EstadoDaCorrida): Corrida {
  if (fase !== 'corrida') throw new AcaoInvalida('A corrida já acabou.');
  return corrida!;
}

const noComeco = (entrouEm: number): Corredor => ({ entrouEm, palavra: 0, palpites: [], anterior: null, fechadas: [] });

function comecar(estado: EstadoDaCorrida, { jogadores, agora, aleatorio }: Contexto): EstadoDaCorrida {
  const quem = quemLarga(jogadores, estado.soAssistem);
  if (quem.length < MINIMO_DE_PESSOAS) throw new AcaoInvalida(`A corrida precisa de ${MINIMO_DE_PESSOAS} pessoas.`);
  const comecaEm = agora + LARGADA_MS;
  const corrida: Corrida = {
    numero: (estado.corrida?.numero ?? 0) + 1,
    meta: estado.meta,
    comecaEm,
    ultimoPalpiteEm: comecaEm,
    acabou: null,
    sequencia: sortearPalavras(estado.meta + PALAVRAS_A_MAIS, [], estado.usadas, aleatorio),
    pessoas: Object.fromEntries(quem.map((id) => [id, noComeco(comecaEm)])),
  };
  return { ...estado, fase: 'corrida', corrida };
}

/** O fim: as palavras alcançadas vão ser reveladas, e a revanche não as usa. */
function acabar(estado: EstadoDaCorrida, corrida: Corrida, como: Fim['como'], em: number): EstadoDaCorrida {
  const reveladas = new Set(corrida.sequencia.slice(0, alcanceDa(corrida)));
  return { ...estado, fase: 'fim', corrida: { ...corrida, acabou: { em, como } }, usadas: [...estado.usadas.filter((p) => !reveladas.has(p)), ...reveladas] };
}

/** Entrar com a corrida andando, em qualquer hora dela: da primeira palavra. */
function correr(estado: EstadoDaCorrida, { autor, agora }: Contexto): EstadoDaCorrida {
  const corrida = correndo(estado);
  // Tocou duas vezes antes da resposta: já está dentro, e não há o que reclamar.
  if (Object.hasOwn(corrida.pessoas, autor)) return estado;
  return {
    ...estado,
    soAssistem: estado.soAssistem.filter((id) => id !== autor),
    corrida: { ...corrida, pessoas: { ...corrida.pessoas, [autor]: noComeco(Math.max(agora, corrida.comecaEm)) } },
  };
}

/** Eu na corrida, se a jogada é da palavra da vez e a largada já foi. Quem perdeu por um instante não lê um erro. */
function naVez(estado: EstadoDaCorrida, jogada: { corrida: number; palavra: number }, { autor, agora }: Contexto): { corrida: Corrida; eu: Corredor } {
  const { fase, corrida } = estado;
  const eu = corrida && Object.hasOwn(corrida.pessoas, autor) ? corrida.pessoas[autor] : null;
  if (fase !== 'corrida' || !corrida || !eu) throw new AcaoInvalida(PALPITE_PASSADO);
  if (jogada.corrida !== corrida.numero || jogada.palavra !== eu.palavra) throw new AcaoInvalida(PALPITE_PASSADO);
  if (agora < corrida.comecaEm - FOLGA_NA_LARGADA_MS) throw new AcaoInvalida(AINDA_NAO);
  return { corrida, eu };
}

/** Anotada a minha jogada: ou a meta se completou, e acabou para todo mundo, ou a corrida segue. */
function comCorredor(estado: EstadoDaCorrida, antes: Corrida, eu: Corredor, { autor, agora, aleatorio }: Contexto): EstadoDaCorrida {
  const corrida = { ...antes, pessoas: { ...antes.pessoas, [autor]: eu } };
  if (certasDe(eu).length === corrida.meta) return acabar(estado, corrida, 'meta', agora);
  return { ...estado, corrida: comPalavras(corrida, estado.usadas, aleatorio) };
}

/** A palavra da vez acabou, e a próxima entra na hora. */
function fechar(eu: Corredor, como: Como, palpites: readonly string[], em: number): Corredor {
  return {
    ...eu,
    palavra: eu.palavra + 1,
    palpites: [],
    anterior: { palavra: eu.palavra, palpites },
    fechadas: [...eu.fechadas, { como, em, palpites: palpites.length }],
  };
}

function palpite(estado: EstadoDaCorrida, acao: Extract<AcaoDaCorrida, { tipo: 'palpite' }>, ctx: Contexto): EstadoDaCorrida {
  const { corrida, eu } = naVez(estado, acao, ctx);
  if (acao.tentativa !== eu.palpites.length) throw new AcaoInvalida(PALPITE_PASSADO);
  if (eu.palpites.includes(acao.letras)) throw new AcaoInvalida(JA_TENTOU);
  const certa = acao.letras === corrida.sequencia[eu.palavra];
  // A certa vale mesmo que uma lista nova já não a conheça (um deploy no meio): recusá-la seria o pior erro.
  if (!certa && !existe(acao.letras)) throw new AcaoInvalida(NAO_CONHECO);
  const palpites = [...eu.palpites, acao.letras];
  const agoraEu = certa || palpites.length >= TENTATIVAS ? fechar(eu, certa ? 'certa' : 'errada', palpites, ctx.agora) : { ...eu, palpites };
  return comCorredor(estado, { ...corrida, ultimoPalpiteEm: ctx.agora }, agoraEu, ctx);
}

function pular(estado: EstadoDaCorrida, acao: Extract<AcaoDaCorrida, { tipo: 'pular' }>, ctx: Contexto): EstadoDaCorrida {
  const { corrida, eu } = naVez(estado, acao, ctx);
  if (!eu.palpites.length) throw new AcaoInvalida('Dá para pular depois do primeiro palpite.');
  return comCorredor(estado, corrida, fechar(eu, 'pulada', eu.palpites, ctx.agora), ctx);
}

/* ------------------------------------------------------------------ O relógio da sala */

/**
 * Quando a sala encerra sozinha uma corrida abandonada. É só uma rede de segurança: se o alarme atrasar e
 * alguém ainda jogar, o palpite vale e a conta recomeça.
 */
function prazo({ fase, corrida }: EstadoDaCorrida): number | null {
  return fase === 'corrida' ? corrida!.ultimoPalpiteEm + PARADA_MS : null;
}

export const regrasDaCorrida = definirRegras<EstadoDaCorrida, AcaoDaCorrida, VisaoDaCorrida>({
  inicial: estadoInicial,
  lerAcao,
  aplicar,
  visao,
  prazo,
  // Um celular que some sem avisar também sai de quem comanda, em até 1 minuto (design 7.6).
  presencaImporta: true,
});
