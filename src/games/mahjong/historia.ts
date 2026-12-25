/**
 * Os folhetos e as estatísticas, neste aparelho, numa chave só: assim os dois nunca discordam.
 *
 * - Um folheto por dia, para sempre, e os 12 últimos do jogo livre. O primeiro de um dia fica.
 * - Por tamanho e nível: mesas limpas e melhor tempo, que só vale sem dica e sem rearranjo.
 * - A mesma partida nunca conta duas vezes, nem terminada em duas abas.
 * - Nada que pune: sem partidas abandonadas, sem sequência de dias.
 */
import { DESENHOS } from './desenhos';
import { ehData } from './motor/desafio';
import { TAMANHOS, type Tamanho } from './motor/geometria';
import { NIVEIS, type Nivel } from './motor/niveis';
import { carimbosDe, deVersaoNova, mesaDe, type EstadoDoMahjong, type Origem } from './regras';

export const CHAVE_DA_HISTORIA = 'lagames:mahjong:historia';
/** A do formato guardado: não anda junto com a do save da partida. */
const VERSAO = 1;
export const FOLHETOS_LIVRES = 12;
/** Ids já contados que a lista lembra. Os dias não dependem dela: ficam guardados para sempre. */
export const IDS_GUARDADOS = 200;

export interface Folheto {
  id: string;
  origem: Origem;
  data: string | null;
  /** Quando ficou pronto (ms). */
  em: number;
  formacao: string;
  tamanho: Tamanho;
  nivel: Nivel;
  /** Os ids dos desenhos, na ordem em que saíram. Mudar a lista de desenhos não muda folheto antigo. */
  desenhos: readonly string[];
  tempo: number;
  dicas: number;
  rearranjos: number;
}

export interface Marca {
  limpas: number;
  /** Melhor tempo (ms), só de mesas sem dica e sem rearranjo; null: nenhum ainda. */
  melhor: number | null;
}

export interface Historia {
  v: 1;
  marcas: Readonly<Record<Tamanho, Readonly<Record<Nivel, Marca>>>>;
  /** Pela data 'AAAA-MM-DD'. */
  dias: Readonly<Record<string, Folheto>>;
  /** Do mais novo para o mais antigo. */
  livres: readonly Folheto[];
  contadas: readonly string[];
}

/** Uma marca por tamanho e nível. */
function marcas(de: (tamanho: Tamanho, nivel: Nivel) => Marca): Historia['marcas'] {
  const porNivel = (t: Tamanho) => Object.fromEntries(NIVEIS.map((n) => [n, de(t, n)])) as Record<Nivel, Marca>;
  return Object.fromEntries(TAMANHOS.map((t) => [t, porNivel(t)])) as Record<Tamanho, Record<Nivel, Marca>>;
}

export function historiaVazia(): Historia {
  return { v: 1, marcas: marcas(() => ({ limpas: 0, melhor: null })), dias: {}, livres: [], contadas: [] };
}

/* ------------------------------------------------------------------ Registrar */

/** O folheto de uma mesa limpa. */
export function folhetoDe(e: EstadoDoMahjong & { fim: NonNullable<EstadoDoMahjong['fim']> }): Folheto {
  const { id, origem, data, nivel, dicas, rearranjos } = e;
  const { id: formacao, tamanho } = mesaDe(e).formacao;
  const desenhos = carimbosDe(e).map((d) => DESENHOS[d].id);
  return { id, origem, data, em: e.fim.em, formacao, tamanho, nivel, desenhos, tempo: e.fim.tempo, dicas, rearranjos };
}

/** Soma uma mesa limpa à história. Devolve o mesmo objeto se ela já estava lá. */
export function somar(h: Historia, f: Folheto, ajudada: boolean): Historia {
  const { data, tamanho, nivel, tempo } = f;
  if (data !== null && h.dias[data]) return h;
  const jaContada = h.contadas.includes(f.id);
  if (data === null && jaContada) return h;
  const guardada: Historia = data !== null ? { ...h, dias: { ...h.dias, [data]: f } } : { ...h, livres: [f, ...h.livres].slice(0, FOLHETOS_LIVRES) };
  if (jaContada) return guardada;

  const { limpas, melhor } = h.marcas[tamanho][nivel];
  const marca: Marca = { limpas: limpas + 1, melhor: ajudada || (melhor !== null && melhor <= tempo) ? melhor : tempo };
  return {
    ...guardada,
    marcas: { ...h.marcas, [tamanho]: { ...h.marcas[tamanho], [nivel]: marca } },
    contadas: [...h.contadas, f.id].slice(-IDS_GUARDADOS),
  };
}

/** Mesas limpas que o aparelho não deixou guardar (cheio ou bloqueado). Valem até fechar, e a próxima gravação as leva. */
let porGuardar: { folheto: Folheto; ajudada: boolean }[] = [];

export function lerHistoria(): Historia {
  let guardada: Historia;
  try {
    guardada = interpretarHistoria(localStorage.getItem(CHAVE_DA_HISTORIA));
  } catch {
    guardada = historiaVazia();
  }
  return porGuardar.reduce((h, { folheto, ajudada }) => somar(h, folheto, ajudada), guardada);
}

/**
 * Registra a mesa limpa. Parte sempre do que está guardado: outra aba, ou o app instalado, pode ter terminado
 * outra. `guardou` false: não foi para o aparelho (cheio, bloqueado, ou com a história de um app mais novo que este),
 * então a partida não deve sair do save.
 */
export function registrarFim(e: EstadoDoMahjong): { historia: Historia; guardou: boolean } {
  if (e.fim) porGuardar.push({ folheto: folhetoDe({ ...e, fim: e.fim }), ajudada: e.ajudada });
  const historia = lerHistoria();
  if (!porGuardar.length) return { historia, guardou: true };
  try {
    if (deVersaoNova(abrir(localStorage.getItem(CHAVE_DA_HISTORIA)), VERSAO)) return { historia, guardou: false };
    localStorage.setItem(CHAVE_DA_HISTORIA, JSON.stringify(historia));
    porGuardar = [];
    return { historia, guardou: true };
  } catch {
    return { historia, guardou: false };
  }
}

/* ------------------------------------------------------------------ Ler */

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Até o maior instante que uma data aceita. */
const naoNegativo = (x: unknown): x is number => typeof x === 'number' && x >= 0 && x <= 8.64e15;
const contagem = (x: unknown): x is number => naoNegativo(x) && Number.isInteger(x);
const texto = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60;

/**
 * Um folheto bem formado, do dia pedido ou livre (null). Formação ou desenho que esta versão não conhece, e data no
 * futuro, passam: jogar fora aqui apagaria o folheto na próxima gravação.
 */
function lerFolheto(x: unknown, data: string | null): Folheto | null {
  if (!ehObjeto(x) || x.data !== data || x.origem !== (data === null ? 'livre' : 'diario')) return null;
  if (!texto(x.id) || !texto(x.formacao) || !TAMANHOS.includes(x.tamanho as Tamanho) || !NIVEIS.includes(x.nivel as Nivel)) return null;
  if (!Array.isArray(x.desenhos) || !x.desenhos.length || x.desenhos.length > 99 || !x.desenhos.every(texto)) return null;
  if (!naoNegativo(x.em) || !naoNegativo(x.tempo) || !contagem(x.dicas) || !contagem(x.rearranjos)) return null;
  return x as unknown as Folheto;
}

function lerMarca(x: unknown): Marca {
  if (!ehObjeto(x) || !contagem(x.limpas)) return { limpas: 0, melhor: null };
  return { limpas: x.limpas, melhor: naoNegativo(x.melhor) ? x.melhor : null };
}

function abrir(guardado: string | null): unknown {
  try {
    return JSON.parse(guardado ?? 'null');
  } catch {
    return null;
  }
}

/** Lê o texto guardado; o que estiver estragado sai, o resto é aproveitado. */
export function interpretarHistoria(guardado: string | null): Historia {
  const x = abrir(guardado);
  if (!ehObjeto(x) || x.v !== 1) return historiaVazia();

  const lidas = ehObjeto(x.marcas) ? x.marcas : {};
  const dias: Record<string, Folheto> = {};
  for (const [data, valor] of Object.entries(ehObjeto(x.dias) ? x.dias : {})) {
    const folheto = ehData(data) ? lerFolheto(valor, data) : null;
    if (folheto) dias[data] = folheto;
  }
  const livres = (Array.isArray(x.livres) ? x.livres : []).map((f) => lerFolheto(f, null)).filter((f) => f !== null);
  return {
    v: 1,
    marcas: marcas((t, n) => lerMarca(ehObjeto(lidas[t]) ? lidas[t][n] : null)),
    dias,
    livres: livres.slice(0, FOLHETOS_LIVRES),
    contadas: (Array.isArray(x.contadas) ? x.contadas : []).filter(texto).slice(-IDS_GUARDADOS),
  };
}
