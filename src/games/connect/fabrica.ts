/**
 * A fábrica de fases, do lado da tela.
 *
 * - Gerador: conversa com o Worker (pedidos com id); se ele falhar ou não responder ao "pronto?" em
 *   3 s, a mesma busca roda na tela, uma tentativa por vez (plano B), com o mesmo resultado.
 * - Reserva: uma fase para cada uma das 18 combinações, mais o desafio de hoje, no localStorage.
 *   Repõe uma por vez, começando pela última combinação pedida. Cada fase é conferida ao ler.
 * - Repetição: lembra as últimas fases livres entregues e sorteia de novo se uma delas voltar.
 * - Ciclo de vida: criar ao abrir o jogo, `encerrar` ao sair (um deploy apaga o arquivo do Worker
 *   antigo; uma partida aberta na versão velha não conseguiria criar outro).
 */
import type { MensagemAoWorker, MensagemDoWorker } from './gerador.worker';
import { hash32 } from './motor/aleatorio';
import { criarBuscaDoDia, dataLocal, ehData, sementeDoDia } from './motor/desafio';
import { TAMANHOS, codificar, decodificar, type Tamanho } from './motor/geometria';
import { criarBusca, type Busca, type Resultado } from './motor/gerador';
import { ALGORITMO, niveisDe, type Nivel } from './motor/niveis';
import type { FasePronta } from './regras';

/** Uma fase livre ou a do dia (data local 'AAAA-MM-DD'). */
export type Pedido = { n: Tamanho; nivel: Nivel; semente: number } | { data: string };

/* ------------------------------------------------------------------ Gerador */

export interface Gerador {
  gerar(pedido: Pedido): Promise<FasePronta>;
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
}

/** Escrito assim, literal, para o Vite achar o Worker e gerar um arquivo próprio. */
function workerDeVerdade(): CanalDoWorker {
  return new Worker(new URL('./gerador.worker.ts', import.meta.url), { type: 'module' }) as unknown as CanalDoWorker;
}

let canal: MessageChannel | null = null;
const fila: (() => void)[] = [];

/** O próximo tique sem a espera mínima de 4 ms do setTimeout encadeado. */
function proximoTique(tentar: () => void): void {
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
function rodarNaTela(busca: Busca, agendar: (tentar: () => void) => void, cancelada: () => boolean): Promise<Resultado> {
  return new Promise((ok, falha) => {
    const tentar = () => {
      if (cancelada()) {
        falha(new Error('Geração cancelada.'));
        return;
      }
      try {
        const resultado = busca.tentar();
        if (resultado) ok(resultado);
        else agendar(tentar);
      } catch (erro) {
        falha(erro);
      }
    };
    agendar(tentar);
  });
}

function buscaDoPedido(pedido: Pedido): Busca {
  return 'data' in pedido ? criarBuscaDoDia(pedido.data) : criarBusca(pedido.n, pedido.nivel, pedido.semente);
}

/** Junta ao que a busca achou o que o pedido já sabia: a semente e a data. */
function completar(pedido: Pedido, { fase, n, nivel }: Pick<FasePronta, 'fase' | 'n' | 'nivel'>): FasePronta {
  const pronta = { fase, n, nivel, algoritmo: ALGORITMO };
  if ('data' in pedido) return { ...pronta, semente: sementeDoDia(pedido.data), data: pedido.data };
  return { ...pronta, semente: pedido.semente };
}

export function criarGerador(opcoes: OpcoesDoGerador = {}): Gerador {
  const { criarWorker = workerDeVerdade, espera = 3000, agendar = proximoTique } = opcoes;
  interface Pendente {
    pedido: Pedido;
    ok(fase: FasePronta): void;
    falha(erro: unknown): void;
  }
  const pendentes = new Map<number, Pendente>();
  let proximoId = 1;
  let worker: CanalDoWorker | null = null;
  let encerrado = false;
  let relogio: ReturnType<typeof setTimeout> | undefined;

  async function naTela({ pedido, ok, falha }: Pendente) {
    try {
      const { n, nivel, solucao } = await rodarNaTela(buscaDoPedido(pedido), agendar, () => encerrado);
      ok(completar(pedido, { fase: codificar(n, solucao), n, nivel }));
    } catch (erro) {
      falha(erro);
    }
  }

  function largarOWorker() {
    clearTimeout(relogio);
    if (!worker) return;
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
    worker.terminate();
    worker = null;
  }

  function cairParaATela() {
    largarOWorker();
    const lista = [...pendentes.values()];
    pendentes.clear();
    for (const pendente of lista) void naTela(pendente);
  }

  try {
    const novo = criarWorker();
    worker = novo;
    novo.onmessage = ({ data }) => {
      if (data === 'pronto') {
        clearTimeout(relogio);
        return;
      }
      const pendente = pendentes.get(data.id);
      if (!pendente) return;
      pendentes.delete(data.id);
      if ('erro' in data) pendente.falha(new Error(data.erro));
      else pendente.ok(completar(pendente.pedido, data));
    };
    // Um arquivo que sumiu depois de um deploy chega como 'error', não como exceção.
    novo.onerror = novo.onmessageerror = cairParaATela;
    relogio = setTimeout(cairParaATela, espera);
    novo.postMessage('pronto?');
  } catch {
    cairParaATela();
  }

  return {
    gerar(pedido) {
      return new Promise((ok, falha) => {
        const pendente: Pendente = { pedido, ok, falha };
        if (encerrado) falha(new Error('Gerador encerrado.'));
        else if (!worker) void naTela(pendente);
        else {
          const id = proximoId++;
          pendentes.set(id, pendente);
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

/* ------------------------------------------------------------------ Reserva */

export const CHAVE_DO_ESTOQUE = 'lagames:connect:estoque';
/** Quantas fases livres já entregues a reserva lembra, para não repetir. */
export const FASES_LEMBRADAS = 60;
/** Quantas vezes sorteia de novo quando a fase repete uma das lembradas. */
export const NOVOS_SORTEIOS = 5;

interface Vaga {
  chave: string;
  n: Tamanho;
  nivel: Nivel;
}

/** As 18 combinações oferecidas. */
const VAGAS: readonly Vaga[] = TAMANHOS.flatMap((n) => niveisDe(n).map((nivel) => ({ chave: `${n}-${nivel}`, n, nivel })));
const vagaDe = (n: Tamanho | undefined, nivel: Nivel | undefined) => VAGAS.find((v) => v.n === n && v.nivel === nivel);

interface Estoque {
  algoritmo: number;
  /** A reserva de cada combinação, pela chave da vaga. */
  fases: Record<string, FasePronta>;
  /** O desafio de hoje; o de outro dia é jogado fora. */
  dia: FasePronta | null;
  /** Assinaturas das últimas fases livres entregues, a mais recente no fim. */
  recentes: string[];
}

/** Uma fase guardada ainda serve: formato, versão do gerador e o tamanho da vaga. */
function lerFase(x: unknown): FasePronta | null {
  if (typeof x !== 'object' || x === null) return null;
  const { fase, n, nivel, semente, algoritmo, data } = x as Record<string, unknown>;
  const lida = decodificar(fase);
  if (!lida || lida.n !== n || !niveisDe(lida.n).includes(nivel as Nivel) || algoritmo !== ALGORITMO) return null;
  if (typeof semente !== 'number' || !Number.isInteger(semente) || semente < 0 || semente > 0xffffffff) return null;
  const pronta: FasePronta = { fase: fase as string, n: lida.n, nivel: nivel as Nivel, semente, algoritmo };
  if (data === undefined) return pronta;
  return ehData(data) && sementeDoDia(data) === semente ? { ...pronta, data } : null;
}

function lerEstoque(texto: string | null, hoje: string): Estoque {
  const estoque: Estoque = { algoritmo: ALGORITMO, fases: {}, dia: null, recentes: [] };
  let guardado: unknown;
  try {
    guardado = JSON.parse(texto ?? 'null');
  } catch {
    return estoque;
  }
  if (typeof guardado !== 'object' || guardado === null) return estoque;
  const { algoritmo, fases, dia, recentes } = guardado as Record<string, unknown>;
  // As lembradas valem para qualquer versão: a assinatura é do desenho, não da semente.
  if (Array.isArray(recentes)) estoque.recentes = recentes.filter((r): r is string => typeof r === 'string').slice(-FASES_LEMBRADAS);
  if (algoritmo !== ALGORITMO) return estoque;
  for (const { chave, n, nivel } of VAGAS) {
    const pronta = lerFase((fases as Record<string, unknown> | null | undefined)?.[chave]);
    // O nível pode ser menor que o da vaga: a busca bateu no teto de tentativas.
    if (pronta && pronta.data === undefined && pronta.n === n && pronta.nivel <= nivel) estoque.fases[chave] = pronta;
  }
  const doDia = lerFase(dia);
  if (doDia && doDia.data === hoje) estoque.dia = doDia;
  return estoque;
}

/**
 * Um texto curto que é igual para a mesma fase girada, espelhada ou com as cores trocadas: no 5×5
 * há poucas fases, e uma virada de lado ainda é a mesma.
 */
export function assinaturaDaFase(texto: string): string {
  const lida = decodificar(texto);
  if (!lida) return '';
  const { n, solucao } = lida;
  const viradas: ((x: number, y: number) => number)[] = [];
  const ate = n - 1;
  for (const espelhar of [false, true]) {
    const casa = (x: number, y: number) => y * n + (espelhar ? ate - x : x);
    viradas.push(casa, (x, y) => casa(ate - y, x), (x, y) => casa(ate - x, ate - y), (x, y) => casa(y, ate - x));
  }
  const textos = viradas.map((virar) => {
    const pares = solucao.map((c) => {
      const pontas = [c[0], c[c.length - 1]].map((i) => virar(i % n, Math.floor(i / n)));
      return pontas.sort((a, b) => a - b).join('-');
    });
    return pares.sort().join(';');
  });
  return hash32(`${n}:${textos.sort()[0]}`).toString(36);
}

/* ------------------------------------------------------------------ Fábrica */

export interface Fabrica {
  /** Uma fase livre: da reserva na hora, ou gerada. Depois, repõe. */
  pedir(n: Tamanho, nivel: Nivel): Promise<FasePronta>;
  /** O desafio de uma data. O de hoje fica na reserva até o dia virar; os outros são gerados. */
  pedirDoDia(data: string): Promise<FasePronta>;
  /** Repõe o que falta, uma fase por vez, começando pela combinação dada (a última jogada). */
  repor(n?: Tamanho, nivel?: Nivel): void;
  encerrar(): void;
}

export interface OpcoesDaFabrica extends OpcoesDoGerador {
  /** Onde guardar a reserva (padrão: localStorage; null não guarda). */
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** A data local de hoje, 'AAAA-MM-DD'. */
  hoje?: () => string;
  /** A semente de uma fase livre. */
  sementeLivre?: () => number;
  /** Um gerador pronto (testes); sem ele, a fábrica cria o seu. */
  gerador?: Gerador;
}

/** Semente livre: 32 bits do sorteio do aparelho. */
function sementeAleatoria(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

function armazenamentoPadrao(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // alguns navegadores lançam erro ao tocar no localStorage no modo privado
  }
}

/** Quem cancelou não espera mais a resposta: se ela falhar, ninguém precisa saber. */
function semVazar<T>(promessa: Promise<T>): Promise<T> {
  promessa.catch(() => undefined);
  return promessa;
}

export function criarFabrica(opcoes: OpcoesDaFabrica = {}): Fabrica {
  const armazenamento = opcoes.armazenamento === undefined ? armazenamentoPadrao() : opcoes.armazenamento;
  const hoje = opcoes.hoje ?? (() => dataLocal(new Date()));
  const sementeLivre = opcoes.sementeLivre ?? sementeAleatoria;
  const gerador = opcoes.gerador ?? criarGerador(opcoes);

  const estoque = lerEstoque(lerGuardado(), hoje());
  /** Os dias sendo gerados agora: dois pedidos da mesma data esperam a mesma busca. */
  const diasAndando = new Map<string, Promise<FasePronta>>();
  /** A reposição em andamento: uma por vez. `levada`: um pedido da tela ficou com ela. */
  let repondo: { vaga: Vaga | 'dia'; promessa: Promise<FasePronta>; levada: boolean } | null = null;
  let primeira: Vaga = VAGAS[0];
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
  }

  async function gerarLivre(n: Tamanho, nivel: Nivel): Promise<FasePronta> {
    for (let sorteio = 0; ; sorteio++) {
      const pronta = await gerador.gerar({ n, nivel, semente: sementeLivre() });
      if (sorteio === NOVOS_SORTEIOS || !estoque.recentes.includes(assinaturaDaFase(pronta.fase))) return pronta;
    }
  }

  async function gerarEGuardarODia(data: string): Promise<FasePronta> {
    try {
      const pronta = await gerador.gerar({ data });
      // Um dia passado, ou o dia que virou enquanto gerava, não toma o lugar do de hoje.
      if (data === hoje()) {
        estoque.dia = pronta;
        guardar();
      }
      return pronta;
    } finally {
      diasAndando.delete(data);
    }
  }

  function gerarDia(data: string): Promise<FasePronta> {
    const andando = diasAndando.get(data);
    if (andando) return andando;
    const promessa = semVazar(gerarEGuardarODia(data));
    diasAndando.set(data, promessa);
    return promessa;
  }

  /** A fase saiu para a tela: entra nas lembradas. */
  function entregar(pronta: FasePronta): FasePronta {
    estoque.recentes = [...estoque.recentes, assinaturaDaFase(pronta.fase)].slice(-FASES_LEMBRADAS);
    guardar();
    return pronta;
  }

  function proximaVaga(): Vaga | 'dia' | undefined {
    const falta = (vaga: Vaga) => !estoque.fases[vaga.chave];
    if (falta(primeira)) return primeira;
    if (estoque.dia?.data !== hoje()) return 'dia';
    return VAGAS.find(falta);
  }

  function repor(n?: Tamanho, nivel?: Nivel) {
    primeira = vagaDe(n, nivel) ?? primeira;
    if (encerrada || repondo) return;
    const vaga = proximaVaga();
    if (!vaga) return;
    const atual = { vaga, promessa: semVazar(vaga === 'dia' ? gerarDia(hoje()) : gerarLivre(vaga.n, vaga.nivel)), levada: false };
    repondo = atual;
    atual.promessa.then(
      (pronta) => {
        repondo = null;
        if (vaga !== 'dia' && !atual.levada) {
          estoque.fases[vaga.chave] = pronta;
          guardar();
        }
        repor();
      },
      () => {
        // Erro ou fábrica encerrada: para aqui; o próximo pedido tenta de novo.
        repondo = null;
      },
    );
  }

  return {
    pedir(n, nivel) {
      const vaga = vagaDe(n, nivel);
      primeira = vaga ?? primeira;
      const guardada = vaga && estoque.fases[vaga.chave];
      if (guardada) {
        delete estoque.fases[vaga.chave];
        entregar(guardada);
        repor();
        return Promise.resolve(guardada);
      }
      // Só um pedido aproveita a reposição: duas partidas não podem sair com a mesma fase.
      if (vaga && repondo?.vaga === vaga && !repondo.levada) {
        repondo.levada = true;
        return semVazar(repondo.promessa.then(entregar));
      }
      // Urgente: vai direto ao gerador; espera no máximo a reposição que já está lá.
      return semVazar(
        gerarLivre(n, nivel).then((pronta) => {
          entregar(pronta);
          repor();
          return pronta;
        }),
      );
    },
    pedirDoDia(data) {
      if (!ehData(data)) return semVazar(Promise.reject(new Error('Data inválida.')));
      if (estoque.dia?.data === data) return Promise.resolve(estoque.dia);
      return semVazar(
        gerarDia(data).then((pronta) => {
          repor();
          return pronta;
        }),
      );
    },
    repor,
    encerrar() {
      encerrada = true;
      gerador.encerrar();
    },
  };
}
