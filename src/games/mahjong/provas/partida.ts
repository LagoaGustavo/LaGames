/** Só para testes: partidas prontas e um jeito de jogá-las. */
import { embaralhar, mulberry32, type Sorteio } from '../motor/aleatorio';
import { FORMACOES, formacaoPorId } from '../motor/formacoes';
import { pares } from '../motor/geometria';
import { gerar } from '../motor/gerador';
import { NIVEIS, VERSOES, type Nivel } from '../motor/niveis';
import { mesaDe, novaPartida, regrasDoMahjong, saidaDe, type AcaoDoMahjong, type EstadoDoMahjong, type MesaPronta } from '../regras';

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

export function paresDe(e: EstadoDoMahjong) {
  const { formacao, faces, resta } = mesaDe(e);
  return pares(formacao, resta, faces);
}

/** Tira pares pela ordem que limpa a mesa: até o fim ou só alguns. Precisa haver saída. */
export function jogarPelaSaida(e: EstadoDoMahjong, quantos = Infinity, agora = T0): EstadoDoMahjong {
  for (const [a, b] of saidaDe(e).ordem.slice(0, quantos)) e = agir(e, { tipo: 'tirar', a, b }, agora);
  return e;
}

/** Tira pares ao acaso até acabar ou travar. */
export function jogarAoAcaso(e: EstadoDoMahjong, sorteio: Sorteio, agora = T0): EstadoDoMahjong {
  for (let ps = paresDe(e); ps.length; ps = paresDe(e)) {
    const [a, b] = ps[Math.floor(sorteio() * ps.length)];
    e = agir(e, { tipo: 'tirar', a, b }, agora);
  }
  return e;
}

/** Uma partida travada, com vários desenhos repetidos 4 vezes. */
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
