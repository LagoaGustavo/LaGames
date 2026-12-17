/**
 * Consultas puras sobre a partida de Sudoku: o que a tela mostra e que se calcula do estado
 * (conflitos, esgotados, o visual de cada casa, o foco do número, o que uma jogada completou,
 * a linha do save). Nada aqui muda o estado.
 */
import { UNIDADES, bit, unidadesDe } from './motor/geometria';
import { CRITERIOS } from './motor/niveis';
import type { Nivel } from './motor/tecnicas';
import {
  casasEmConflito,
  contagemDeDigitos,
  notasDe,
  numerosErrados,
  permitidos,
  pistaEm,
  solucaoEm,
  tempoDe,
  valorDe,
  type Ajudas,
  type EstadoDoSudoku,
  type SaveDoSudoku,
} from './regras';

/* ------------------------------------------------------------------ Contagens */

/** As casas com número repetido numa linha, coluna ou caixa (pistas incluídas). */
export function conflitos(estado: EstadoDoSudoku): Set<number> {
  return casasEmConflito(estado.celulas);
}

/** Os dígitos com os 9 no tabuleiro (a tecla fica apagada; o bloqueio olha só o tabuleiro). */
export function esgotados(estado: EstadoDoSudoku): number[] {
  const n = contagemDeDigitos(estado.celulas);
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => n[d] >= 9);
}

/** Quantas casas têm número (pistas incluídas): o "41 de 81" da abertura. */
export function casasPreenchidas(estado: EstadoDoSudoku): number {
  return estado.celulas.reduce((n, c) => n + (valorDe(c) ? 1 : 0), 0);
}

/** Onde o dígito ainda pode ir pela regra (casa vazia que não o vê). Nunca olha a solução. */
export function focoDoNumero(estado: EstadoDoSudoku, digito: number): number[] {
  const casas: number[] = [];
  for (let i = 0; i < 81; i++) if (!valorDe(estado.celulas[i]) && permitidos(estado.celulas, i) & bit(digito)) casas.push(i);
  return casas;
}

/* ------------------------------------------------------------------ Estado visual ([5], [9], 2.4) */

export type ModoDeErros = 'nunca' | 'conflitos' | 'naHora';

/** O que a dica aberta destaca (degrau 1–2: as unidades; degrau 3: a casa-alvo e o porquê). */
export interface DestaqueDaDica {
  degrau: 1 | 2 | 3;
  unidades: readonly number[];
  alvo: number | null;
  base: readonly number[];
}

/** O estado da tela que muda o visual (fora das regras). */
export interface Olhar {
  selecionada: number | null;
  /** O dígito do foco ou do pincel; com ele, a seleção, a cruz e a caixa somem. */
  foco: number | null;
  modo: ModoDeErros;
  dica?: DestaqueDaDica | null;
  /** Config: destaque da linha, coluna e caixa (padrão: ligado). */
  cruz?: boolean;
  /** Config: números iguais ao da casa selecionada em negrito (padrão: ligado; o foco sempre acende). */
  iguais?: boolean;
}

/** A camada de fundo: vale a de maior prioridade, nesta ordem (tabela 2.4). */
export type Fundo = 'selecionada' | 'conflito' | 'dica' | 'igual' | 'veu' | 'cruz' | 'caixa' | 'normal';

export interface VisualDaCelula {
  fundo: Fundo;
  /** Cor do número: pista em tinta, jogador em caneta, errado à vista em vermelho. */
  tinta: 'pista' | 'jogador' | 'erro' | null;
  /** Triângulo de conflito (soma-se a qualquer fundo). */
  conflito: boolean;
  /** Risco diagonal de erro. */
  erro: boolean;
  /** Mesmo número: peso + anel. */
  igual: boolean;
  /** As anotações acesas (máscara): a do número em destaque. */
  notasAcesas: number;
  /** Contorno tracejado da unidade da dica (degraus 1 e 2). */
  naDica: boolean;
  /** Contorno pontilhado: casa que prova a dica (degrau 3). */
  porque: boolean;
  /** Depois de "Mostrar a solução": o número certo em grafite (0 = nada). */
  grafite: number;
}

/** O visual das 81 casas. */
export function estadosVisuais(estado: EstadoDoSudoku, olhar: Olhar): VisualDaCelula[] {
  const { celulas, fim } = estado;
  const { foco, modo, dica } = olhar;
  const selecionada = foco ? null : olhar.selecionada;
  const emConflito = casasEmConflito(celulas);
  const revelados = new Set(estado.revelados);
  const marcados = new Set(estado.marcados);
  const errados = new Set(numerosErrados(estado));
  const desistiu = fim?.tipo === 'desistiu';
  const destaque = foco ?? (selecionada === null || olhar.iguais === false ? 0 : valorDe(celulas[selecionada]));
  const naUnidade = new Set<number>();
  if (dica && dica.degrau < 3) for (const u of dica.unidades) for (const i of UNIDADES[u]) naUnidade.add(i);
  const porque = new Set(dica?.degrau === 3 ? dica.base : []);
  const alvo = dica?.degrau === 3 ? dica.alvo : null;
  const [linha, coluna, caixa] = selecionada === null || olhar.cruz === false ? [-1, -1, -1] : unidadesDe(selecionada);

  return celulas.map((c, i) => {
    const valor = valorDe(c);
    const pista = pistaEm(estado, i) > 0;
    const errado = errados.has(i);
    const conflito = emConflito.has(i) && (modo !== 'nunca' || revelados.has(i));
    const erro = marcados.has(i) || (errado && (modo === 'naHora' || desistiu));
    const igual = destaque > 0 && valor === destaque;
    const pode = !valor && foco !== null && (permitidos(celulas, i) & bit(foco)) > 0;
    const veu = foco !== null && !igual && !pode;
    const [l, col, cx] = unidadesDe(i);

    let fundo: Fundo = 'normal';
    if (i === selecionada) fundo = 'selecionada';
    else if (conflito) fundo = 'conflito';
    else if (i === alvo) fundo = 'dica';
    else if (igual) fundo = 'igual';
    else if (veu) fundo = 'veu';
    else if (l === linha || col === coluna) fundo = 'cruz';
    else if (cx === caixa) fundo = 'caixa';

    const acende = destaque && !valor && (foco === null || pode) ? notasDe(c) & bit(destaque) : 0;
    return {
      fundo,
      tinta: !valor ? null : pista ? 'pista' : conflito || (errado && modo === 'naHora') ? 'erro' : 'jogador',
      conflito,
      erro,
      igual,
      notasAcesas: acende,
      naDica: naUnidade.has(i),
      porque: porque.has(i),
      grafite: fim?.viuSolucao && (!valor || errado) ? solucaoEm(estado, i) : 0,
    };
  });
}

/* ------------------------------------------------------------------ O que uma jogada completou */

export interface UnidadeCompleta {
  /** 0–8 linhas, 9–17 colunas, 18–26 caixas. */
  unidade: number;
  semRepeticao: boolean;
  /** Os 9 batem com a solução. */
  certa: boolean;
}

export interface Completou {
  unidades: UnidadeCompleta[];
  /** Os 9 de um número acabaram de ser colocados. */
  digito: null | { digito: number; semConflito: boolean; certo: boolean };
}

/**
 * O que a jogada na `celula` completou (linha, coluna, caixa, dígito): o que estava
 * incompleto antes e ficou cheio depois. Se a casa ficou vazia, nada. Quem decide se
 * celebra (conforme o modo de erros) é o roteiro.
 */
export function oQueCompletou(antes: EstadoDoSudoku, depois: EstadoDoSudoku, celula: number): Completou {
  const v = valorDe(depois.celulas[celula]);
  const resultado: Completou = { unidades: [], digito: null };
  if (!v) return resultado;
  const conflito = casasEmConflito(depois.celulas);
  const certa = (i: number) => valorDe(depois.celulas[i]) === solucaoEm(depois, i);
  const cheia = (celulas: readonly number[], u: number) => UNIDADES[u].every((i) => valorDe(celulas[i]) > 0);
  for (const u of unidadesDe(celula)) {
    if (cheia(antes.celulas, u) || !cheia(depois.celulas, u)) continue;
    const casas = UNIDADES[u];
    const digitos = new Set(casas.map((i) => valorDe(depois.celulas[i])));
    resultado.unidades.push({ unidade: u, semRepeticao: digitos.size === 9, certa: casas.every(certa) });
  }
  if (contagemDeDigitos(depois.celulas)[v] === 9 && contagemDeDigitos(antes.celulas)[v] < 9) {
    const casas: number[] = [];
    depois.celulas.forEach((c, i) => valorDe(c) === v && casas.push(i));
    resultado.digito = { digito: v, semConflito: casas.every((i) => !conflito.has(i)), certo: casas.every(certa) };
  }
  return resultado;
}

/* ------------------------------------------------------------------ [10] Grade cheia com erro */

/** As 81 casas cheias e a partida não acabou: como a solução é única, há repetição ([10]). */
export function gradeCheiaComErro(estado: EstadoDoSudoku): boolean {
  return Boolean(estado.id) && !estado.fim && estado.celulas.every((c) => valorDe(c) > 0);
}

/** O texto da faixa de [10]: [o destaque, o resto]. */
export const TEXTO_DA_GRADE_CHEIA: Record<ModoDeErros, readonly [string, string]> = {
  nunca: ['Tem algo errado.', 'Marquei as repetições.'],
  conflitos: ['Quase!', 'Ainda há repetições marcadas.'],
  naHora: ['Quase!', 'Corrija os números marcados.'],
};

/* ------------------------------------------------------------------ [14] Vitória */

/** A partida já usou alguma ajuda (dica, verificar, preencher, "Na hora"): fora do recorde. */
export function temAjuda(a: Ajudas): boolean {
  return a.dicas > 0 || a.preencheu || a.verificou > 0 || a.errosNaHora;
}

/** O que foi usado de ajuda, sem tom de punição: ["2 dicas", "verificar"]. Vazio: sem ajudas. */
export function ajudasUsadas(ajudas: Ajudas): string[] {
  const lista: string[] = [];
  if (ajudas.dicas) lista.push(ajudas.dicas === 1 ? '1 dica' : `${ajudas.dicas} dicas`);
  if (ajudas.verificou) lista.push('verificar');
  if (ajudas.preencheu) lista.push('preencher anotações');
  if (ajudas.errosNaHora) lista.push('erros na hora');
  return lista;
}

/** A ordem em que cada caixa (0–8) foi completada, 1–9 (0 = não entrou na lista). */
export function ordemDasCaixas(estado: EstadoDoSudoku): number[] {
  const ordem = new Array<number>(9).fill(0);
  estado.caixas.forEach((cx, k) => (ordem[cx] = k + 1));
  return ordem;
}

/* ------------------------------------------------------------------ Textos */

export function nomeDoNivel(nivel: Nivel): string {
  return CRITERIOS[nivel].nome;
}

/** "●●● Difícil". */
export function rotuloDoNivel(nivel: Nivel): string {
  return `${'●'.repeat(nivel)} ${nomeDoNivel(nivel)}`;
}

/** "07:42", ou "1:02:03" passando de uma hora. */
export function formatarTempo(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const dois = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${dois(m)}:${dois(s)}` : `${dois(m)}:${dois(s)}`;
}

/** A linha do card "Continuar partida": "Sudoku · ●● Médio · 07:42" ou "Sudoku · Do dia · 03:10". */
export function resumoDoSave(save: SaveDoSudoku, agora: number): string {
  const espaco = save[save.ativa];
  if (!espaco) return 'Sudoku';
  const { estado } = espaco;
  const qual = estado.origem === 'diario' ? 'Do dia' : rotuloDoNivel(estado.nivel);
  return `Sudoku · ${qual} · ${formatarTempo(tempoDe(estado, agora))}`;
}
