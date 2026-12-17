/**
 * A fábrica de puzzles, do lado da tela (design 7.6).
 *
 * - Gerador: conversa com o Worker (pedidos com id); se ele falhar ou não responder ao
 *   "pronto?" em 3 s, a mesma busca roda na tela, uma tentativa por vez (plano B), com o
 *   mesmo resultado.
 * - Estoque: 1 puzzle de reserva por nível, mais o do dia, no localStorage. Repõe um puzzle
 *   por vez, começando pelo último nível pedido. Cada puzzle é conferido ao ler.
 * - Ciclo de vida: criar ao abrir o jogo, `encerrar` ao sair (um deploy apaga o arquivo do
 *   Worker antigo; uma partida aberta na versão velha não conseguiria criar outro).
 */
import type { MensagemAoWorker, MensagemDoWorker } from './gerador.worker';
import { criarBuscaDoDia, dataLocal, sementeDoDia } from './motor/diario';
import { estaCompleta, lerGrade } from './motor/geometria';
import { criarBusca } from './motor/gerador';
import type { Busca, Metricas, Resultado } from './motor/gerador';
import { ALGORITMO, NIVEIS } from './motor/niveis';
import { contarSolucoes } from './motor/solucoes';
import type { Nivel } from './motor/tecnicas';

/** Um puzzle livre (nível e semente) ou o do dia (data local 'AAAA-MM-DD'). */
export type Pedido = { nivel: Nivel; semente: number } | { data: string };

/** Um puzzle pronto para virar partida: o que vai para o estado e para o estoque. */
export interface PuzzlePronto {
  pistas: string;
  solucao: string;
  /** O nível do puzzle (um abaixo do pedido só se a busca bateu no teto de tentativas). */
  nivel: Nivel;
  semente: number;
  /** Só no puzzle do dia. */
  data?: string;
  algoritmo: number;
}

/** O puzzle e quanto custou (a Bancada mostra). */
export interface Gerado extends PuzzlePronto {
  metricas: Metricas;
  ms: number;
}

/* ------------------------------------------------------------------ Gerador */

export type Onde = 'worker' | 'tela';

export interface Gerador {
  /** Onde as buscas rodam agora: no Worker ou, no plano B, na tela. */
  readonly onde: Onde;
  gerar(pedido: Pedido): Promise<Gerado>;
  /** Encerra o Worker e as buscas na tela; o que estava pendente é recusado. */
  encerrar(): void;
}

/** O pedaço do Worker que a fábrica usa (os testes passam um de mentira). */
export interface CanalDoWorker {
  onmessage: ((evento: { data: MensagemDoWorker }) => void) | null;
  onerror: ((evento: unknown) => void) | null;
  onmessageerror: ((evento: unknown) => void) | null;
  postMessage(mensagem: MensagemAoWorker): void;
  terminate(): void;
}

export interface OpcoesDoGerador {
  criarWorker?: () => CanalDoWorker;
  /** Quanto esperar a resposta ao "pronto?" antes de desistir do Worker (ms). */
  espera?: number;
  /** Como o plano B agenda a próxima tentativa (padrão: MessageChannel). */
  agendar?: (tentar: () => void) => void;
  /** Avisa quando o gerador passa para a tela. */
  aoCairParaATela?: () => void;
}

/** Escrito assim, literal, para o Vite achar o Worker e gerar um arquivo próprio. */
function workerDeVerdade(): CanalDoWorker {
  return new Worker(new URL('./gerador.worker.ts', import.meta.url), { type: 'module' }) as unknown as CanalDoWorker;
}

let canal: MessageChannel | null = null;
const fila: (() => void)[] = [];

/** O próximo tique sem a espera mínima de 4 ms do setTimeout encadeado. */
export function proximoTique(tentar: () => void): void {
  if (typeof MessageChannel === 'undefined') {
    setTimeout(tentar, 0);
    return;
  }
  if (!canal) {
    canal = new MessageChannel();
    canal.port1.onmessage = () => fila.shift()?.();
  }
  fila.push(tentar);
  canal.port2.postMessage(null);
}

/** Roda a busca na tela, uma tentativa por tique, sem travar o toque. */
export function rodarNaTela(busca: Busca, agendar = proximoTique, cancelada = () => false): Promise<Resultado> {
  return new Promise((ok, falha) => {
    const tentar = () => {
      if (cancelada()) {
        falha(new Error('Geração cancelada.'));
        return;
      }
      try {
        const r = busca.tentar();
        if (r) ok(r);
        else agendar(tentar);
      } catch (erro) {
        falha(erro);
      }
    };
    agendar(tentar);
  });
}

export function buscaDoPedido(pedido: Pedido): Busca {
  return 'data' in pedido ? criarBuscaDoDia(pedido.data) : criarBusca(pedido.nivel, pedido.semente);
}

function completar(pedido: Pedido, r: Resultado, ms: number): Gerado {
  const dia = 'data' in pedido;
  return {
    pistas: r.pistas,
    solucao: r.solucao,
    nivel: r.nivel,
    semente: dia ? sementeDoDia(pedido.data) : pedido.semente,
    ...(dia ? { data: pedido.data } : {}),
    algoritmo: ALGORITMO,
    metricas: r.metricas,
    ms,
  };
}

export function criarGerador(opcoes: OpcoesDoGerador = {}): Gerador {
  const { criarWorker = workerDeVerdade, espera = 3000, agendar = proximoTique, aoCairParaATela } = opcoes;
  type Pendente = { pedido: Pedido; ok: (g: Gerado) => void; falha: (e: unknown) => void };
  const pendentes = new Map<number, Pendente>();
  let proximoId = 1;
  let worker: CanalDoWorker | null = null;
  let onde: Onde = 'worker';
  let encerrado = false;
  let relogio: ReturnType<typeof setTimeout> | undefined;

  function naTela({ pedido, ok, falha }: Pendente) {
    const inicio = performance.now();
    rodarNaTela(buscaDoPedido(pedido), agendar, () => encerrado).then(
      (r) => ok(completar(pedido, r, performance.now() - inicio)),
      falha,
    );
  }

  function largarOWorker() {
    clearTimeout(relogio);
    if (!worker) return;
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
    worker.terminate();
    worker = null;
  }

  function cairParaATela() {
    if (onde === 'tela' || encerrado) return;
    onde = 'tela';
    largarOWorker();
    const lista = [...pendentes.values()];
    pendentes.clear();
    lista.forEach(naTela);
    aoCairParaATela?.();
  }

  try {
    const w = criarWorker();
    worker = w;
    w.onmessage = ({ data }) => {
      if (data === 'pronto') {
        clearTimeout(relogio);
        return;
      }
      const pendente = pendentes.get(data.id);
      if (!pendente) return;
      pendentes.delete(data.id);
      if ('erro' in data) pendente.falha(new Error(data.erro));
      else pendente.ok(completar(pendente.pedido, data, data.ms));
    };
    // Um arquivo que sumiu depois de um deploy chega como 'error', não como exceção.
    w.onerror = w.onmessageerror = cairParaATela;
    w.postMessage('pronto?');
    relogio = setTimeout(cairParaATela, espera);
  } catch {
    cairParaATela();
  }

  return {
    get onde() {
      return onde;
    },
    gerar(pedido) {
      return new Promise<Gerado>((ok, falha) => {
        if (encerrado) falha(new Error('Gerador encerrado.'));
        else if (onde === 'tela' || !worker) naTela({ pedido, ok, falha });
        else {
          const id = proximoId++;
          pendentes.set(id, { pedido, ok, falha });
          worker.postMessage({ id, ...pedido });
        }
      });
    },
    encerrar() {
      encerrado = true;
      largarOWorker();
      for (const { falha } of pendentes.values()) falha(new Error('Gerador encerrado.'));
      pendentes.clear();
    },
  };
}

/* ------------------------------------------------------------------ Estoque */

export const CHAVE_DO_ESTOQUE = 'lagames:sudoku:estoque';

export interface Estoque {
  algoritmo: number;
  /** A reserva de cada nível (partidas livres). */
  niveis: Partial<Record<Nivel, PuzzlePronto>>;
  /** O puzzle de hoje; o de outro dia é jogado fora ao ler. */
  dia: PuzzlePronto | null;
}

export function estoqueVazio(): Estoque {
  return { algoritmo: ALGORITMO, niveis: {}, dia: null };
}

const PISTAS = /^[1-9.]{81}$/;
const SOLUCAO = /^[1-9]{81}$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Confere um puzzle como um save: formato, versão do algoritmo, pistas coerentes com a
 * solução, solução completa e única. Recontar as soluções custa poucos ms.
 */
export function conferirPuzzle(p: unknown): p is PuzzlePronto {
  if (typeof p !== 'object' || p === null) return false;
  const { pistas, solucao, nivel, semente, data, algoritmo } = p as Record<string, unknown>;
  if (typeof pistas !== 'string' || !PISTAS.test(pistas)) return false;
  if (typeof solucao !== 'string' || !SOLUCAO.test(solucao)) return false;
  if (!NIVEIS.includes(nivel as Nivel) || algoritmo !== ALGORITMO) return false;
  if (typeof semente !== 'number' || !Number.isInteger(semente) || semente < 0 || semente > 0xffffffff) return false;
  if (data !== undefined && (typeof data !== 'string' || !DATA.test(data) || sementeDoDia(data) !== semente)) return false;
  for (let i = 0; i < 81; i++) if (pistas[i] !== '.' && pistas[i] !== solucao[i]) return false;
  return estaCompleta(lerGrade(solucao)) && contarSolucoes(lerGrade(pistas), 2) === 1;
}

/** Lê o estoque guardado: outro algoritmo, puzzle estragado ou dia que já passou saem. */
export function lerEstoque(texto: string | null, hoje: string): Estoque {
  const estoque = estoqueVazio();
  let guardado: unknown;
  try {
    guardado = JSON.parse(texto ?? 'null');
  } catch {
    return estoque;
  }
  if (typeof guardado !== 'object' || guardado === null) return estoque;
  const { algoritmo, niveis, dia } = guardado as Record<string, unknown>;
  if (algoritmo !== ALGORITMO) return estoque;
  if (typeof niveis === 'object' && niveis !== null) {
    for (const n of NIVEIS) {
      const p = (niveis as Record<string, unknown>)[n];
      if (conferirPuzzle(p) && p.data === undefined) estoque.niveis[n] = p;
    }
  }
  if (conferirPuzzle(dia) && dia.data === hoje) estoque.dia = dia;
  return estoque;
}

/* ------------------------------------------------------------------ Fábrica */

export interface Fabrica {
  readonly gerador: Gerador;
  /** O que há na reserva agora (só para ler). */
  readonly estoque: Readonly<Estoque>;
  /** Um puzzle livre do nível: da reserva na hora, ou gerado. Depois, repõe. */
  pedir(nivel: Nivel): Promise<PuzzlePronto>;
  /** O puzzle do dia (padrão: hoje). Fica na reserva até o dia virar. */
  pedirDoDia(data?: string): Promise<PuzzlePronto>;
  /** Repõe o que falta, um puzzle por vez, começando pelo nível dado (o último jogado). */
  repor(primeiro?: Nivel): void;
  /** Avisa quando o estoque muda ou o gerador cai para a tela. Devolve a função que cancela. */
  assinar(aoMudar: () => void): () => void;
  encerrar(): void;
}

export interface OpcoesDaFabrica extends OpcoesDoGerador {
  /** Onde guardar o estoque (padrão: localStorage; null não guarda). */
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** A data local de hoje, 'AAAA-MM-DD'. */
  hoje?: () => string;
  /** A semente de uma partida livre. */
  sementeLivre?: () => number;
  /** Um gerador pronto (testes); sem ele, a fábrica cria o seu. */
  gerador?: Gerador;
}

/** Semente livre: 32 bits do sorteio do aparelho. */
export function sementeAleatoria(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

function armazenamentoPadrao(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // alguns navegadores lançam erro ao tocar no localStorage no modo privado
  }
}

function soOPuzzle({ pistas, solucao, nivel, semente, data, algoritmo }: Gerado): PuzzlePronto {
  return { pistas, solucao, nivel, semente, ...(data !== undefined ? { data } : {}), algoritmo };
}

type Vaga = Nivel | 'dia';

export function criarFabrica(opcoes: OpcoesDaFabrica = {}): Fabrica {
  const armazenamento = opcoes.armazenamento === undefined ? armazenamentoPadrao() : opcoes.armazenamento;
  const hoje = opcoes.hoje ?? (() => dataLocal(new Date()));
  const sementeLivre = opcoes.sementeLivre ?? sementeAleatoria;
  const ouvintes = new Set<() => void>();
  const avisar = () => ouvintes.forEach((f) => f());
  const gerador =
    opcoes.gerador ??
    criarGerador({
      ...opcoes,
      aoCairParaATela: () => {
        opcoes.aoCairParaATela?.();
        avisar();
      },
    });

  let estoque = lerEstoque(lerGuardado(), hoje());
  /** A reposição em andamento: uma por vez. `levado`: um pedido urgente ficou com ela. */
  let repondo: { vaga: Vaga; data: string; promessa: Promise<PuzzlePronto>; levado: boolean } | null = null;
  let primeiro: Nivel = 1;
  let encerrada = false;

  function lerGuardado(): string | null {
    try {
      return armazenamento?.getItem(CHAVE_DO_ESTOQUE) ?? null;
    } catch {
      return null;
    }
  }

  function guardar() {
    try {
      armazenamento?.setItem(CHAVE_DO_ESTOQUE, JSON.stringify(estoque));
    } catch {
      // cheio ou bloqueado: a reserva só vive enquanto o jogo está aberto
    }
    avisar();
  }

  function gerar(vaga: Vaga, data: string): Promise<PuzzlePronto> {
    const pedido: Pedido = vaga === 'dia' ? { data } : { nivel: vaga, semente: sementeLivre() };
    return gerador.gerar(pedido).then(soOPuzzle);
  }

  function proximaVaga(): Vaga | undefined {
    if (estoque.dia && estoque.dia.data !== hoje()) {
      estoque = { ...estoque, dia: null };
      guardar();
    }
    const ordem: Vaga[] = [primeiro, 'dia', ...NIVEIS.filter((n) => n !== primeiro)];
    return ordem.find((v) => (v === 'dia' ? !estoque.dia : !estoque.niveis[v]));
  }

  function guardarNaVaga(vaga: Vaga, p: PuzzlePronto) {
    if (vaga === 'dia') {
      if (p.data !== hoje()) return; // o dia virou enquanto gerava
      estoque = { ...estoque, dia: p };
    } else {
      estoque = { ...estoque, niveis: { ...estoque.niveis, [vaga]: p } };
    }
    guardar();
  }

  function repor(nivel?: Nivel) {
    if (nivel) primeiro = nivel;
    if (encerrada || repondo) return;
    const vaga = proximaVaga();
    if (vaga === undefined) return;
    const data = hoje();
    const atual = { vaga, data, promessa: gerar(vaga, data), levado: false };
    repondo = atual;
    atual.promessa.then(
      (p) => {
        repondo = null;
        if (!atual.levado || vaga === 'dia') guardarNaVaga(vaga, p);
        repor();
      },
      () => {
        // Erro ou fábrica encerrada: para aqui; o próximo pedido tenta de novo.
        repondo = null;
      },
    );
  }

  return {
    gerador,
    get estoque() {
      return estoque;
    },
    pedir(nivel) {
      primeiro = nivel;
      const guardado = estoque.niveis[nivel];
      if (guardado) {
        const niveis = { ...estoque.niveis };
        delete niveis[nivel];
        estoque = { ...estoque, niveis };
        guardar();
        repor();
        return Promise.resolve(guardado);
      }
      // Só um pedido aproveita a reposição: dois jogos não podem sair com o mesmo puzzle.
      if (repondo?.vaga === nivel && !repondo.levado) {
        repondo.levado = true;
        return repondo.promessa;
      }
      // Urgente: vai direto ao Worker; espera no máximo a reposição que já está lá.
      const promessa = gerar(nivel, hoje());
      promessa.then(() => repor(), () => {});
      return promessa;
    },
    pedirDoDia(data = hoje()) {
      if (estoque.dia?.data === data) return Promise.resolve(estoque.dia);
      if (repondo?.vaga === 'dia' && repondo.data === data) return repondo.promessa;
      const promessa = gerar('dia', data);
      promessa.then((p) => {
        guardarNaVaga('dia', p);
        repor();
      }, () => {});
      return promessa;
    },
    repor,
    assinar(aoMudar) {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },
    encerrar() {
      encerrada = true;
      ouvintes.clear();
      gerador.encerrar();
    },
  };
}

