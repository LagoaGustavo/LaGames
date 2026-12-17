/**
 * Dicas (docs/jogos/sudoku-design.md, [8] e 7.3): o que mostrar quando o jogador pede ajuda.
 *
 * 1. Primeiro o erro: um número do tabuleiro que não bate com a solução.
 * 2. Senão, as técnicas rodam a partir dos NÚMEROS do tabuleiro (as anotações do jogador ficam
 *    de fora: podem estar incompletas) até aparecer uma colocação. Do trecho ficam só os passos
 *    que levam a ela; o mais difícil deles é o do degrau 2.
 * 3. Plano B honesto ('revelar'): nenhuma técnica achou passo, ou um passo não conferiu com a
 *    solução (rede de segurança: a dica nunca põe número errado).
 */
import { aplicarPasso } from './avaliador';
import { CAIXA, UNIDADES, bit, contarBits } from './geometria';
import type { Grade } from './geometria';
import { TECNICAS, criarEstado, type Eliminacao, type Estado, type Passo, type Tecnica } from './tecnicas';

export type TipoDeDica = 'erro' | 'passo' | 'revelar';

export interface Dica {
  tipo: TipoDeDica;
  /** A casa da dica: a do número errado, ou a casa a preencher. */
  celula: number;
  /** O número errado (erro) ou o certo (passo, revelar). */
  digito: number;
  /** Degraus 1 e 2: onde olhar (0–26). */
  unidades: number[];
  /** Degrau 3: as casas que provam o passo (sem a própria casa), em ordem crescente. */
  base: number[];
  /** O que o trecho eliminou, uma entrada por casa: o Aplicar risca nas anotações do jogador. */
  eliminar: Eliminacao[];
  /** O trecho: as eliminações necessárias, na ordem, e a colocação no fim. Vazio em erro e revelar. */
  passos: Passo[];
  /** O passo do degrau 2 (o mais difícil do trecho); null em erro e revelar. */
  principal: Passo | null;
}

/** O passo bate com a solução: põe o número certo numa casa vazia, só tira o que havia e nunca o certo. */
function confere(passo: Passo, estado: Estado, solucao: Grade): boolean {
  if (passo.colocar) {
    const { celula, digito } = passo.colocar;
    return !estado.valores[celula] && digito === solucao[celula];
  }
  const eliminar = passo.eliminar ?? [];
  return (
    eliminar.length > 0 &&
    eliminar.every(({ celula, mascara }) => mascara > 0 && (estado.candidatos[celula] & mascara) === mascara && !(mascara & bit(solucao[celula])))
  );
}

/** As técnicas até a primeira colocação; null se travou ou se algum passo não conferiu. */
function trecho(estado: Estado, solucao: Grade, tecnicas: readonly Tecnica[]): Passo[] | null {
  const passos: Passo[] = [];
  // Cada passo que confere coloca ou tira ao menos um candidato: o laço sempre acaba.
  for (;;) {
    let passo: Passo | null = null;
    for (let k = 0; k < tecnicas.length && !passo; k++) passo = tecnicas[k].buscar(estado);
    if (!passo || !confere(passo, estado, solucao)) return null;
    passos.push(passo);
    if (passo.colocar) return passos;
    aplicarPasso(estado, passo);
  }
}

/** As casas cujos candidatos o passo usa: a base e as unidades (no único nu, só a própria casa). */
function celulasDoPasso(passo: Passo): number[] {
  if (passo.tecnica === 'unicoNu') return [passo.colocar!.celula];
  return [...passo.base, ...passo.unidades.flatMap((u) => UNIDADES[u])];
}

/**
 * Do trecho, só o que a colocação precisa: de trás para a frente, fica a eliminação que mexeu
 * numa casa usada por um passo que ficou. As que ficam veem os mesmos candidatos de antes.
 */
function necessarios(passos: readonly Passo[]): Passo[] {
  const colocacao = passos[passos.length - 1];
  const usadas = new Set(celulasDoPasso(colocacao));
  const ficam = [colocacao];
  for (let k = passos.length - 2; k >= 0; k--) {
    const p = passos[k];
    if (!p.eliminar!.some((e) => usadas.has(e.celula))) continue;
    ficam.unshift(p);
    for (const i of celulasDoPasso(p)) usadas.add(i);
  }
  return ficam;
}

/** O plano B: a casa vazia com menos candidatos (a primeira, no empate). */
function revelar(estado: Estado, solucao: Grade): Dica {
  let celula = -1;
  for (let i = 0; i < 81; i++) {
    if (estado.valores[i]) continue;
    if (celula < 0 || contarBits(estado.candidatos[i]) < contarBits(estado.candidatos[celula])) celula = i;
  }
  return { tipo: 'revelar', celula, digito: solucao[celula], unidades: [18 + CAIXA[celula]], base: [], eliminar: [], passos: [], principal: null };
}

/**
 * A próxima dica para o tabuleiro `valores` (pistas e números do jogador; 0 = vazia).
 * null: nada a dizer (tabuleiro cheio e certo). `tecnicas` só muda nos testes.
 */
export function proximaDica(valores: Grade, solucao: Grade, tecnicas: readonly Tecnica[] = TECNICAS): Dica | null {
  for (let i = 0; i < 81; i++) {
    if (valores[i] && valores[i] !== solucao[i]) {
      return { tipo: 'erro', celula: i, digito: valores[i], unidades: [18 + CAIXA[i]], base: [], eliminar: [], passos: [], principal: null };
    }
  }
  if (valores.every((v) => v > 0)) return null;

  const passos = trecho(criarEstado(valores), solucao, tecnicas);
  if (!passos) return revelar(criarEstado(valores), solucao);

  const ficam = necessarios(passos);
  const { celula, digito } = ficam[ficam.length - 1].colocar!;
  // O degrau 2: a eliminação mais difícil (a última, no empate); sem eliminação, a colocação.
  let principal = ficam[ficam.length - 1];
  for (let k = 0; k < ficam.length - 1; k++) {
    if (k === 0 || ficam[k].nivel >= principal.nivel) principal = ficam[k];
  }
  const unidades = principal.tecnica === 'unicoNu' ? [18 + CAIXA[celula]] : principal.unidades;

  const base = new Set<number>();
  const porCasa = new Map<number, number>();
  for (const p of ficam) {
    for (const i of p.base) if (i !== celula) base.add(i);
    for (const e of p.eliminar ?? []) porCasa.set(e.celula, (porCasa.get(e.celula) ?? 0) | e.mascara);
  }
  const eliminar = [...porCasa].map(([c, mascara]) => ({ celula: c, mascara })).sort((a, b) => a.celula - b.celula);
  return { tipo: 'passo', celula, digito, unidades, base: [...base].sort((a, b) => a - b), eliminar, passos: ficam, principal };
}

/** Identifica o passo da dica: reabrir no mesmo passo volta ao mesmo degrau e não conta de novo. */
export function chaveDaDica(dica: Dica): string {
  return `${dica.tipo}:${dica.celula}:${dica.digito}:${dica.principal?.tecnica ?? ''}`;
}
