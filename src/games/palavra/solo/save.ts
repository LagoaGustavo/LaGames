/**
 * O save do modo um celular: a partida do dia e a livre, cada uma no seu lugar, só enquanto estão no
 * meio. A que terminou sai daqui e vai para as estatísticas (estatisticas.ts).
 */
import { somarDias } from '../motor/dia';
import { NOME_DA_PARTIDA, tentativaDaVez } from '../textos';
import { lerPartida, tipoDaPartida, type Partida, type TipoDePartida } from './regras';

export interface SaveDoPalavra {
  v: 1;
  /** A última jogada: é a que o "Continuar partida" do catálogo abre. */
  ativa: TipoDePartida;
  dia?: Partida;
  livre?: Partida;
}

const TIPOS: readonly TipoDePartida[] = ['dia', 'livre'];
const outra = (tipo: TipoDePartida): TipoDePartida => (tipo === 'dia' ? 'livre' : 'dia');

export interface LeituraDoSave {
  save: SaveDoPalavra | null;
  /** Algo estava estragado: "Não deu para abrir a partida salva. Comece outra." */
  descartou: boolean;
  /** Alguma partida saiu, estragada ou velha: o que está guardado precisa ser gravado de novo. */
  mudou: boolean;
}

/**
 * A do dia que ainda se continua: a de hoje e a de ontem. Uma de amanhã é de quando o relógio do celular
 * estava adiantado.
 */
export const aindaVale = (data: string, hoje: string): boolean => data <= hoje && data >= somarDias(hoje, -1);

/**
 * Lê o save, conferindo cada partida: só a estragada se perde. A do dia que já não vale some em silêncio.
 */
export function lerSave(dados: unknown, hoje: string): LeituraDoSave {
  if (dados === null || dados === undefined) return { save: null, descartou: false, mudou: false };
  const d = (typeof dados === 'object' ? dados : {}) as Record<string, unknown>;
  if (d.v !== 1) return { save: null, descartou: true, mudou: true };
  const save: SaveDoPalavra = { v: 1, ativa: d.ativa === 'livre' ? 'livre' : 'dia' };
  let descartou = false;
  for (const tipo of TIPOS) {
    if (d[tipo] === undefined) continue;
    const partida = lerPartida(d[tipo]);
    if (!partida || partida.fim || tipoDaPartida(partida) !== tipo) descartou = true;
    else if (partida.data === undefined || aindaVale(partida.data, hoje)) save[tipo] = partida;
  }
  const mudou = TIPOS.some((tipo) => d[tipo] !== undefined && !save[tipo]);
  return { save: comAtivaCerta(save), descartou, mudou };
}

/** A ativa precisa existir; sem partida nenhuma, não há save. */
function comAtivaCerta(save: SaveDoPalavra): SaveDoPalavra | null {
  if (save[save.ativa]) return save;
  return save[outra(save.ativa)] ? { ...save, ativa: outra(save.ativa) } : null;
}

/** O save depois de uma jogada: a partida no meio fica, e é a ativa; a que terminou sai. */
export function guardarPartida(save: SaveDoPalavra | null, partida: Partida): SaveDoPalavra | null {
  const tipo = tipoDaPartida(partida);
  return comAtivaCerta({ v: 1, ...save, ativa: tipo, [tipo]: partida.fim ? undefined : partida });
}

/** O save sem as partidas que não passam em `fica`. Ficaram todas: o mesmo objeto. */
export function filtrarSave(save: SaveDoPalavra, fica: (partida: Partida) => boolean): SaveDoPalavra | null {
  const saem = TIPOS.filter((tipo) => save[tipo] && !fica(save[tipo]));
  if (!saem.length) return save;
  const novo = { ...save };
  for (const tipo of saem) delete novo[tipo];
  return comAtivaCerta(novo);
}

/** Desligar o modo exigente vale na hora, também para as partidas no meio. Ligar, só na próxima. */
export function semExigente(save: SaveDoPalavra): SaveDoPalavra {
  const novo = { ...save };
  for (const tipo of TIPOS) {
    const partida = save[tipo];
    if (partida) novo[tipo] = { ...partida, exigente: false };
  }
  return novo;
}

/** A linha do "Continuar partida", no catálogo: "Palavra do dia · tentativa 3 de 6". */
export function resumoDoSave(save: SaveDoPalavra): string {
  return `${NOME_DA_PARTIDA[save.ativa]} · ${tentativaDaVez(save[save.ativa]?.palpites.length ?? 0)}`;
}
