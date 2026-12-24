/** O jogo livre: cada partida foge das rodas já usadas e das palavras das últimas partidas. */
import type { Acervo, Letras } from './acervo';
import { montar, primeiro, type Vistas } from './gerador';
import type { Grade } from './grade';
import { criarSorteio } from './sorteio';

/** O que o celular lembra do jogo livre (design 9.3). */
export interface Memoria {
  /** As letras das rodas já usadas. */
  usadas: readonly string[];
  /** As palavras das últimas partidas, da mais velha para a mais nova. */
  ultimas: readonly (readonly string[])[];
}

export const MEMORIA_VAZIA: Memoria = { usadas: [], ultimas: [] };
export const PARTIDAS_LEMBRADAS = 100;
const RODAS_NA_MESA = 20;

export interface Livre {
  letras: Letras;
  quantas: number;
  grade: Grade;
  ordem: string;
  memoria: Memoria;
}

export function contarVistas(ultimas: Memoria['ultimas']): Vistas {
  const vistas = new Map<string, number>();
  for (const palavras of ultimas) for (const p of palavras) vistas.set(p, (vistas.get(p) ?? 0) + 1);
  return vistas;
}

/** Uma partida nova. Entre algumas rodas ainda não usadas, fica a de palavras menos vistas. */
export function partidaLivre(acervo: Acervo, letras: Letras, quantas: number, semente: number, memoria: Memoria): Livre {
  const servem = acervo.comMedida(letras, quantas);
  const jaUsadas = new Set(memoria.usadas);
  const novas = servem.filter((r) => !jaUsadas.has(r));
  // Acabaram as rodas desta medida: ela recomeça, e as das outras medidas continuam lembradas.
  const usadas = novas.length ? memoria.usadas : memoria.usadas.filter((r) => !servem.includes(r));
  const vistas = contarVistas(memoria.ultimas);
  const r = criarSorteio(semente);
  const mesa = r.embaralhar([...(novas.length ? novas : servem)]).slice(0, RODAS_NA_MESA);
  const cansaco = (l: string) =>
    acervo
      .roda(l)
      .palavras.map((p) => vistas.get(p) ?? 0)
      .sort((a, b) => a - b)
      .slice(0, quantas)
      .reduce((a, b) => a + b, 0);
  const porCansaco = mesa.map((l, i) => ({ l, i, c: cansaco(l) })).sort((a, b) => a.c - b.c || a.i - b.i);
  return primeiro((volta) => {
    const roda = acervo.roda(porCansaco[volta % porCansaco.length].l);
    const montada = montar(roda, quantas, r.ate(0x100000000), vistas);
    return (
      montada && {
        letras,
        quantas,
        ...montada,
        memoria: {
          usadas: [...usadas, roda.letras],
          ultimas: [...memoria.ultimas.slice(1 - PARTIDAS_LEMBRADAS), montada.grade.palavras.map((w) => w.p)],
        },
      }
    );
  });
}
