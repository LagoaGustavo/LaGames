/**
 * Estatísticas do Sudoku neste aparelho (design 7.5, [16]), fora do save.
 *
 * - Por nível: resolvidas, sem ajudas, soma do tempo (média de todas) e o melhor tempo, que
 *   conta SÓ partidas sem ajudas (estudo 6.10).
 * - Por dia: o desfecho do puzzle do dia (feito ou "ficou para outra vez"), os ~400 últimos.
 * - Registro idempotente pelo id da partida: StrictMode, recarregar ou reabrir nunca contam a
 *   mesma vitória duas vezes. Desistências não entram nas contas por nível.
 * - Nada que pune: sem taxa de vitória, sem desistências contadas, sem sequência de dias.
 */
import { ajudasUsadas, formatarTempo, nomeDoNivel, ordemDasCaixas, temAjuda } from './consultas';
import { NIVEIS } from './motor/niveis';
import type { Nivel } from './motor/tecnicas';
import { dataDoDiario, type Ajudas, type EstadoDoSudoku } from './regras';

export const CHAVE_DAS_ESTATISTICAS = 'lagames:sudoku:estatisticas';
export const DIAS_GUARDADOS = 400;
/** Ids já contados que a lista lembra (os mais recentes). */
export const IDS_GUARDADOS = 200;

export interface DoNivel {
  resolvidas: number;
  semAjudas: number;
  /** Soma do tempo de todas as resolvidas (ms), para a média. */
  somaDoTempo: number;
  /** Melhor tempo só sem ajudas (ms); null: nenhuma sem ajudas ainda. */
  melhor: number | null;
  /** O id da partida dona do melhor tempo. */
  recordeDe: string | null;
}

export interface DoDia {
  /** 'AAAA-MM-DD'. */
  data: string;
  nivel: Nivel;
  desfecho: 'feito' | 'outraVez';
  tempo: number;
  /** As ajudas usadas, como o cartão mostra ("2 dicas", "verificar"...). */
  ajudas: string[];
  /** As mesmas ajudas, como a partida guarda: "Tentar de novo" pelo cartão as herda (design [15]). */
  marcas: Ajudas;
  /** A ordem em que cada caixa foi completada (o "retrato" do cartão). */
  caixas: number[];
  viuSolucao: boolean;
}

export interface Estatisticas {
  v: 1;
  niveis: Record<Nivel, DoNivel>;
  /** Em ordem de data. */
  dias: DoDia[];
  /** As partidas já contadas por nível. */
  contadas: string[];
}

const nivelVazio = (): DoNivel => ({ resolvidas: 0, semAjudas: 0, somaDoTempo: 0, melhor: null, recordeDe: null });

export function estatisticasVazias(): Estatisticas {
  return { v: 1, niveis: { 1: nivelVazio(), 2: nivelVazio(), 3: nivelVazio(), 4: nivelVazio(), 5: nivelVazio() }, dias: [], contadas: [] };
}

/* ------------------------------------------------------------------ Registrar */

/**
 * Conta o fim da partida (vitória ou desistência). Devolve o mesmo objeto se nada mudou
 * (já contada): quem chama só grava quando muda.
 */
export function registrarFim(est: Estatisticas, estado: EstadoDoSudoku): Estatisticas {
  const fim = estado.fim;
  if (!fim) return est;
  let novo = est;

  const data = dataDoDiario(estado);
  if (data) {
    const antes = est.dias.find((d) => d.data === data);
    const dia: DoDia = {
      data,
      nivel: estado.nivel,
      desfecho: fim.tipo === 'resolvida' ? 'feito' : 'outraVez',
      tempo: fim.tempo,
      ajudas: ajudasUsadas(estado.ajudas),
      marcas: { ...estado.ajudas },
      caixas: ordemDasCaixas(estado),
      viuSolucao: Boolean(fim.viuSolucao || (antes?.desfecho === 'outraVez' && antes.viuSolucao)),
    };
    // Feito é para sempre; "outra vez" muda se virou feito, viu a solução ou somou ajudas.
    const muda =
      !antes ||
      (antes.desfecho === 'outraVez' &&
        (dia.desfecho === 'feito' || dia.viuSolucao !== antes.viuSolucao || JSON.stringify(dia.marcas) !== JSON.stringify(antes.marcas)));
    if (muda) {
      const dias = [...est.dias.filter((d) => d.data !== data), dia].sort((a, b) => (a.data < b.data ? -1 : 1)).slice(-DIAS_GUARDADOS);
      novo = { ...novo, dias };
    }
  }

  if (fim.tipo === 'resolvida' && !est.contadas.includes(estado.id)) {
    const n = est.niveis[estado.nivel];
    const sem = !temAjuda(estado.ajudas);
    const bateu = sem && (n.melhor === null || fim.tempo < n.melhor);
    const nivel: DoNivel = {
      resolvidas: n.resolvidas + 1,
      semAjudas: n.semAjudas + (sem ? 1 : 0),
      somaDoTempo: n.somaDoTempo + fim.tempo,
      melhor: bateu ? fim.tempo : n.melhor,
      recordeDe: bateu ? estado.id : n.recordeDe,
    };
    novo = { ...novo, niveis: { ...novo.niveis, [estado.nivel]: nivel }, contadas: [...est.contadas, estado.id].slice(-IDS_GUARDADOS) };
  }
  return novo;
}

/**
 * "Tentar de novo" o puzzle do dia pelo cartão da abertura: é o mesmo puzzle do zero, como
 * Recomeçar, e as ajudas da tentativa que ficou para outra vez continuam (decisão 12.11).
 */
export function herdarAjudasDoDia(est: Estatisticas, estado: EstadoDoSudoku): EstadoDoSudoku {
  const data = dataDoDiario(estado);
  const antes = data ? registroDoDia(est, data) : null;
  if (!antes || antes.desfecho !== 'outraVez' || !temAjuda(antes.marcas)) return estado;
  const a = estado.ajudas;
  const b = antes.marcas;
  return {
    ...estado,
    ajudas: { dicas: a.dicas + b.dicas, preencheu: a.preencheu || b.preencheu, errosNaHora: a.errosNaHora || b.errosNaHora, verificou: a.verificou + b.verificou },
  };
}

/* ------------------------------------------------------------------ Consultas */

/** A média de tempo do nível (todas as resolvidas), ou null. */
export function mediaDoNivel(n: DoNivel): number | null {
  return n.resolvidas ? n.somaDoTempo / n.resolvidas : null;
}

export function totais(est: Estatisticas): { resolvidas: number; semAjudas: number } {
  return NIVEIS.reduce((t, nv) => ({ resolvidas: t.resolvidas + est.niveis[nv].resolvidas, semAjudas: t.semAjudas + est.niveis[nv].semAjudas }), {
    resolvidas: 0,
    semAjudas: 0,
  });
}

export function registroDoDia(est: Estatisticas, data: string): DoDia | null {
  return est.dias.find((d) => d.data === data) ?? null;
}

export function diasFeitos(est: Estatisticas): number {
  return est.dias.filter((d) => d.desfecho === 'feito').length;
}

/**
 * A linha do recorde no cartão da vitória ([14]), depois de registrada (antes: null).
 * Partida com ajudas mais rápida que o recorde não comemora.
 */
export function textoDoRecorde(est: Estatisticas, estado: EstadoDoSudoku): string | null {
  if (estado.fim?.tipo !== 'resolvida' || !est.contadas.includes(estado.id)) return null;
  const n = est.niveis[estado.nivel];
  const nome = nomeDoNivel(estado.nivel);
  if (n.resolvidas === 1) return `Primeiro ${nome} resolvido!`;
  if (n.recordeDe === estado.id) return `Melhor tempo no ${nome}!`;
  if (n.melhor === null) return null;
  return temAjuda(estado.ajudas) ? `Seu melhor (sem ajudas): ${formatarTempo(n.melhor)}` : `Seu melhor: ${formatarTempo(n.melhor)}`;
}

/** Bateu o recorde do nível agora (o som `recorde` do cartão). */
export function ehRecordeNovo(est: Estatisticas, estado: EstadoDoSudoku): boolean {
  return estado.fim?.tipo === 'resolvida' && est.niveis[estado.nivel].recordeDe === estado.id;
}

export type DiaDaSemana = { data: string; rotulo: string; marca: 'feito' | 'nao' | 'hoje' | 'depois' };

const ROTULOS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

function texto(d: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** A semana de hoje (segunda a domingo), só como calendário: feito ✓ ou não ·, hoje aberto ○. */
export function semanaDoDia(est: Estatisticas, hoje: string): DiaDaSemana[] {
  const [a, m, d] = hoje.split('-').map(Number);
  const segunda = new Date(a, m - 1, d - ((new Date(a, m - 1, d).getDay() + 6) % 7));
  return ROTULOS.map((rotulo, k) => {
    const data = texto(new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + k));
    const feito = registroDoDia(est, data)?.desfecho === 'feito';
    const marca = feito ? 'feito' : data === hoje ? 'hoje' : data > hoje ? 'depois' : 'nao';
    return { data, rotulo, marca };
  });
}

/* ------------------------------------------------------------------ Guardar */

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const natural = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function lerNivel(x: unknown): DoNivel {
  if (!ehObjeto(x) || !natural(x.resolvidas) || !natural(x.semAjudas) || !natural(x.somaDoTempo)) return nivelVazio();
  if (x.semAjudas > x.resolvidas) return nivelVazio();
  const melhor = natural(x.melhor) ? x.melhor : null;
  return {
    resolvidas: x.resolvidas,
    semAjudas: x.semAjudas,
    somaDoTempo: x.somaDoTempo,
    melhor,
    recordeDe: melhor !== null && typeof x.recordeDe === 'string' ? x.recordeDe : null,
  };
}

function lerDia(x: unknown): DoDia[] {
  if (!ehObjeto(x) || typeof x.data !== 'string' || !DATA.test(x.data)) return [];
  if (!NIVEIS.includes(x.nivel as Nivel) || (x.desfecho !== 'feito' && x.desfecho !== 'outraVez') || !natural(x.tempo)) return [];
  const ajudas = Array.isArray(x.ajudas) ? x.ajudas.filter((a): a is string => typeof a === 'string') : [];
  const m = ehObjeto(x.marcas) ? x.marcas : {};
  const marcas: Ajudas = {
    dicas: natural(m.dicas) ? m.dicas : 0,
    preencheu: m.preencheu === true,
    errosNaHora: m.errosNaHora === true,
    verificou: natural(m.verificou) ? m.verificou : 0,
  };
  // Registro antigo sem as marcas: com ajudas no texto, vale como uma dica (nunca some do registro).
  if (!temAjuda(marcas) && ajudas.length) marcas.dicas = 1;
  const caixas = Array.isArray(x.caixas) && x.caixas.length === 9 && x.caixas.every(natural) ? (x.caixas as number[]) : new Array<number>(9).fill(0);
  return [{ data: x.data, nivel: x.nivel as Nivel, desfecho: x.desfecho, tempo: x.tempo, ajudas, marcas, caixas, viuSolucao: x.viuSolucao === true }];
}

/** Lê o texto guardado; estragado ou de outra versão: começa do zero (o que der, aproveita). */
export function interpretarEstatisticas(textoGuardado: string | null): Estatisticas {
  let x: unknown;
  try {
    x = JSON.parse(textoGuardado ?? 'null');
  } catch {
    return estatisticasVazias();
  }
  if (!ehObjeto(x) || x.v !== 1) return estatisticasVazias();
  const niveis = ehObjeto(x.niveis) ? x.niveis : {};
  return {
    v: 1,
    niveis: { 1: lerNivel(niveis[1]), 2: lerNivel(niveis[2]), 3: lerNivel(niveis[3]), 4: lerNivel(niveis[4]), 5: lerNivel(niveis[5]) },
    dias: (Array.isArray(x.dias) ? x.dias.flatMap(lerDia) : []).sort((a, b) => (a.data < b.data ? -1 : 1)).slice(-DIAS_GUARDADOS),
    contadas: Array.isArray(x.contadas) ? x.contadas.filter((i): i is string => typeof i === 'string').slice(-IDS_GUARDADOS) : [],
  };
}

export function lerEstatisticas(): Estatisticas {
  try {
    return interpretarEstatisticas(localStorage.getItem(CHAVE_DAS_ESTATISTICAS));
  } catch {
    return estatisticasVazias();
  }
}

/** Guarda neste aparelho (cheio ou bloqueado: vale só até fechar). */
export function gravarEstatisticas(est: Estatisticas): void {
  try {
    localStorage.setItem(CHAVE_DAS_ESTATISTICAS, JSON.stringify(est));
  } catch {
    // sem onde guardar
  }
}
