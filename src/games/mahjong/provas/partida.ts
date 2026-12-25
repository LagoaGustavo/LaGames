/** Só para testes: partidas prontas e um jeito de jogá-las. */
import { embaralhar, mulberry32, type Sorteio } from '../motor/aleatorio';
import { FORMACOES, formacaoPorId } from '../motor/formacoes';
import { pares } from '../motor/geometria';
import { gerar } from '../motor/gerador';
import { NIVEIS, VERSOES, type Nivel } from '../motor/niveis';
import { temSaida } from '../motor/saida';
import { dicaDe, mesaDe, novaPartida, regrasDoMahjong, type AcaoDoMahjong, type EstadoDoMahjong, type MesaPronta } from '../regras';

export const T0 = 1_000_000;

/** Uma mesa com saída, sem procurar a faixa do nível (que é a parte lenta do gerador). */
export function mesaPronta(formacao: string, nivel: Nivel, semente: number, data?: string): MesaPronta {
  const f = formacaoPorId(formacao)!;
  const sorteio = mulberry32(semente);
  const mapa = embaralhar(Array.from({ length: 36 }, (_, i) => i), sorteio);
  const faces = gerar(f, VERSOES[0].faixas[nivel].quartetos(f.n), sorteio).map((d) => mapa[d]);
  return { formacao, nivel, semente, algoritmo: 1, faces, data };
}

/** Passa pela validação da tela, como a partida de verdade. */
export function agir(e: EstadoDoMahjong, acao: AcaoDoMahjong, agora = T0): EstadoDoMahjong {
  return regrasDoMahjong.aplicar(e, regrasDoMahjong.lerAcao(acao), { autor: 'local', jogadores: [], agora, aleatorio: () => 0 });
}

/** Os pares livres da mesa, sem olhar o espaço. */
export function paresDe(e: EstadoDoMahjong) {
  const { formacao, faces, resta } = mesaDe(e);
  return pares(formacao, resta, faces);
}

export function tirarPar(e: EstadoDoMahjong, [a, b]: readonly [number, number], agora = T0): EstadoDoMahjong {
  return agir(agir(e, { tipo: 'pegar', i: a }, agora), { tipo: 'pegar', i: b }, agora);
}

/** Devolve o que estiver no espaço e tira pares pela ordem que limpa a mesa: até o fim ou só alguns. Precisa haver saída. */
export function jogarPelaSaida(e: EstadoDoMahjong, quantos = Infinity, agora = T0): EstadoDoMahjong {
  for (const i of mesaDe(e).espaco) e = agir(e, { tipo: 'devolver', i }, agora);
  const { formacao, faces, resta } = mesaDe(e);
  for (const par of temSaida(formacao, faces, resta).ordem.slice(0, quantos)) e = tirarPar(e, par, agora);
  return e;
}

/** Faz o que a dica manda: pega as peças dela ou devolve a que ela aponta. */
export function seguirDica(e: EstadoDoMahjong, agora = T0): EstadoDoMahjong {
  const { mesa, espaco } = dicaDe(e)!;
  if (!mesa.length) return agir(e, { tipo: 'devolver', i: espaco }, agora);
  return mesa.reduce((x, i) => agir(x, { tipo: 'pegar', i }, agora), e);
}

/** Tira pares ao acaso, sem deixar nada no espaço, até acabar ou não haver mais par livre. */
export function jogarAoAcaso(e: EstadoDoMahjong, sorteio: Sorteio, agora = T0): EstadoDoMahjong {
  for (let ps = paresDe(e); ps.length; ps = paresDe(e)) e = tirarPar(e, ps[Math.floor(sorteio() * ps.length)], agora);
  return e;
}

/** Uma partida sem par livre, com o espaço vazio e vários desenhos repetidos 4 vezes, como as de versões antigas. */
export function travada(semente = 1, data?: string): EstadoDoMahjong {
  for (;; semente++) {
    const mesa = mesaPronta(FORMACOES[semente % FORMACOES.length].id, 'dificil', semente, data);
    const e = jogarAoAcaso(novaPartida(mesa, data ? 'diario' : 'livre', T0), mulberry32(semente));
    if (!e.fim) return e;
  }
}

export function partidaAoAcaso(sorteio: Sorteio, data?: string): EstadoDoMahjong {
  const um = <T>(lista: readonly T[]) => lista[Math.floor(sorteio() * lista.length)];
  return novaPartida(mesaPronta(um(FORMACOES).id, um(NIVEIS), Math.floor(sorteio() * 2 ** 32), data), data ? 'diario' : 'livre', T0);
}

export const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
