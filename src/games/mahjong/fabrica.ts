/**
 * A fábrica de mesas, do lado da tela.
 *
 * - Gerador: conversa com o Worker (pedidos com id); se ele falhar ou se calar, a mesma busca roda na
 *   tela, um sorteio por vez (plano B), com o mesmo resultado.
 * - Reserva: uma mesa de cada tamanho, mais o desafio de hoje, no localStorage. Repõe uma por vez,
 *   começando pelo tamanho preferido. Cada mesa é conferida ao ler, e o guardado é relido antes de
 *   cada uso: com duas abas abertas, a mesa que uma já entregou não volta pela outra.
 * - Formação: a mesa livre nunca repete a formação das 3 últimas entregues daquele tamanho.
 * - Cancelar: quem desiste usa o `sinal`; a mesa que estava sendo feita vai para a reserva.
 * - Ciclo de vida: criar ao abrir o jogo, `encerrar` ao sair (um deploy apaga o arquivo do Worker
 *   antigo; uma partida aberta na versão velha não conseguiria criar outro).
 */
import { dataLocal } from '../../core/data';
import type { MensagemAoWorker, MensagemDoWorker } from './gerador.worker';
import { ehData, sementeDoDia, sorteioDoDia, versaoDe } from './motor/desafio';
import { formacaoPorId } from './motor/formacoes';
import { TAMANHOS, type Tamanho } from './motor/geometria';
import type { Mesa } from './motor/gerador';
import { ALGORITMO, regrasDaVersao, type Nivel } from './motor/niveis';
import { NIVEL_LIVRE, buscaDoPedido, type Pedido } from './pedido';
import type { TamanhoLivre } from './preferencias';
import type { MesaPronta } from './regras';

/* ------------------------------------------------------------------ Gerador */

export interface Gerador {
  gerar(pedido: Pedido): Promise<MesaPronta>;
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
  /** Já de pé, quanto ele pode ficar calado com uma mesa pedida (ms). */
  silencio?: number;
  /** Como o plano B agenda o próximo sorteio (padrão: MessageChannel). */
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

/** Junta ao que a busca achou o que o pedido já sabia. */
function completar(pedido: Pedido, { formacao, faces }: Mesa): MesaPronta {
  if (!('data' in pedido)) return { formacao, faces, nivel: NIVEL_LIVRE, semente: pedido.semente, algoritmo: ALGORITMO };
  const { data } = pedido;
  return { formacao, faces, nivel: sorteioDoDia(data).nivel, semente: sementeDoDia(data), algoritmo: versaoDe(data), data };
}

export function criarGerador(opcoes: OpcoesDoGerador = {}): Gerador {
  const { criarWorker = workerDeVerdade, espera = 3000, silencio = 10_000, agendar = proximoTique } = opcoes;
  interface Pendente {
    pedido: Pedido;
    ok(mesa: MesaPronta): void;
    falha(erro: unknown): void;
  }
  const pendentes = new Map<number, Pendente>();
  let proximoId = 1;
  let worker: CanalDoWorker | null = null;
  let dePe = false;
  let encerrado = false;
  let relogio: ReturnType<typeof setTimeout> | undefined;

  /** Roda a busca na tela, um sorteio por tique, sem travar o toque. */
  function naTela({ pedido, ok, falha }: Pendente) {
    try {
      const busca = buscaDoPedido(pedido);
      const tentar = () => {
        if (encerrado) return falha(new Error('Gerador encerrado.'));
        try {
          const mesa = busca.tentar();
          if (mesa) ok(completar(pedido, mesa));
          else agendar(tentar);
        } catch (erro) {
          falha(erro);
        }
      };
      agendar(tentar);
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
    lista.forEach(naTela);
  }

  /** O Worker pode morrer sem avisar. Cada mensagem dele dá mais tempo; sem nada pedido, ninguém espera. */
  function vigiar() {
    clearTimeout(relogio);
    if (pendentes.size) relogio = setTimeout(cairParaATela, silencio);
  }

  try {
    const novo = criarWorker();
    worker = novo;
    novo.onmessage = ({ data }) => {
      dePe = true;
      if (data !== 'pronto') {
        const pendente = pendentes.get(data.id);
        pendentes.delete(data.id);
        if ('erro' in data) pendente?.falha(new Error(data.erro));
        else pendente?.ok(completar(pendente.pedido, data.mesa));
      }
      vigiar();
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
        else if (!worker) naTela(pendente);
        else {
          const id = proximoId++;
          pendentes.set(id, pendente);
          worker.postMessage({ id, pedido });
          if (dePe && pendentes.size === 1) vigiar();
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

export const CHAVE_DA_RESERVA = 'lagames:mahjong:reserva';

/** Quantas entregas passam até uma formação poder voltar. */
const SEM_REPETIR = 3;

interface Reserva {
  mesas: Partial<Record<Tamanho, MesaPronta>>;
  /** O desafio de hoje; o de outro dia é jogado fora. */
  dia: MesaPronta | null;
  /** As últimas formações entregues de cada tamanho, da mais antiga à mais nova. */
  ultimas: Partial<Record<Tamanho, readonly string[]>>;
}

const tamanhoDa = (formacao: string) => formacaoPorId(formacao)?.tamanho;

/** Uma mesa guardada ainda serve: formato e versão do sorteio (a mais nova na livre, a da data no desafio). */
function lerMesa(x: unknown): MesaPronta | null {
  if (typeof x !== 'object' || x === null) return null;
  const { formacao, nivel, semente, algoritmo, faces, data } = x as Record<string, unknown>;
  const f = typeof formacao === 'string' ? formacaoPorId(formacao) : null;
  if (!f || !Array.isArray(faces) || faces.length !== f.n) return null;
  if (typeof semente !== 'number' || !Number.isInteger(semente) || semente < 0 || semente > 0xffffffff) return null;
  if (data !== undefined) {
    if (!ehData(data) || semente !== sementeDoDia(data)) return null;
    const certo = sorteioDoDia(data);
    if (f.id !== certo.formacao.id || nivel !== certo.nivel) return null;
  } else if (nivel !== NIVEL_LIVRE) return null;
  if (algoritmo !== (data === undefined ? ALGORITMO : versaoDe(data))) return null;
  const copias = new Map<unknown, number>();
  for (const d of faces) copias.set(d, (copias.get(d) ?? 0) + 1);
  const { desenhos } = regrasDaVersao(algoritmo);
  for (const [d, n] of copias) {
    if (!Number.isInteger(d) || (d as number) < 0 || (d as number) >= desenhos) return null;
    if (n !== 2 && (n !== 4 || nivel === NIVEL_LIVRE)) return null;
  }
  const pronta = { formacao: f.id, nivel: nivel as Nivel, semente, algoritmo, faces: faces as number[] };
  return data === undefined ? pronta : { ...pronta, data };
}

function lerReserva(texto: string | null): Reserva {
  const reserva: Reserva = { mesas: {}, dia: null, ultimas: {} };
  let guardada: Partial<Record<keyof Reserva, Record<string, unknown> | null>> | null;
  try {
    guardada = JSON.parse(texto ?? 'null');
  } catch {
    return reserva;
  }
  for (const tamanho of TAMANHOS) {
    const pronta = lerMesa(guardada?.mesas?.[tamanho]);
    if (pronta && !pronta.data && tamanhoDa(pronta.formacao) === tamanho) reserva.mesas[tamanho] = pronta;
  }
  const dia = lerMesa(guardada?.dia);
  if (dia?.data) reserva.dia = dia;
  for (const tamanho of TAMANHOS) {
    const ultimas = guardada?.ultimas?.[tamanho];
    if (Array.isArray(ultimas)) reserva.ultimas[tamanho] = ultimas.filter((id) => typeof id === 'string').slice(-SEM_REPETIR);
  }
  return reserva;
}

/* ------------------------------------------------------------------ Fábrica */

/** Com `sinal` cancelado, a promessa é recusada quando a mesa terminar (a tela já não espera por ela). */
export interface Fabrica {
  /** Uma mesa livre: da reserva na hora, ou feita agora. Depois, repõe. */
  pedir(tamanho: Tamanho, sinal?: AbortSignal): Promise<MesaPronta>;
  /** Uma mesa livre na formação dada, mesmo que tenha acabado de sair. */
  pedirFormacao(id: string, sinal?: AbortSignal): Promise<MesaPronta>;
  /** O desafio de uma data. O de hoje fica na reserva até o dia virar; os outros são feitos na hora. */
  pedirDoDia(data: string, sinal?: AbortSignal): Promise<MesaPronta>;
  /** Repõe o que falta, uma mesa por vez, começando pelo tamanho dado; 'sortida' começa pelos dois. */
  repor(tamanho?: TamanhoLivre): void;
  encerrar(): void;
}

export interface OpcoesDaFabrica extends OpcoesDoGerador {
  /** Onde guardar a reserva (padrão: localStorage; null não guarda). */
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** A data local de hoje, 'AAAA-MM-DD'. */
  hoje?: () => string;
  /** 32 bits ao acaso: escolhem a formação e a semente de uma mesa livre. */
  acaso?: () => number;
  /** Um gerador pronto (testes); sem ele, a fábrica cria o seu. */
  gerador?: Gerador;
}

function acasoDoAparelho(): number {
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
  const acaso = opcoes.acaso ?? acasoDoAparelho;
  const gerador = opcoes.gerador ?? criarGerador(opcoes);

  /** O texto guardado como esta aba o viu pela última vez. */
  let visto = lerGuardada();
  const reserva = lerReserva(visto);
  /** Uma mesa livre sendo feita. `levada`: alguém espera por ela; sem isso, ela vai para a reserva. */
  interface Obra {
    tamanho: Tamanho;
    formacao: string;
    levada: boolean;
    promessa: Promise<MesaPronta>;
  }
  const obras = new Set<Obra>();
  /** Os dias sendo feitos agora: dois pedidos da mesma data esperam a mesma busca. */
  const dias = new Map<string, Promise<MesaPronta>>();
  let preferido: TamanhoLivre = 'sortida';
  let encerrada = false;

  function lerGuardada(): string | null {
    try {
      return armazenamento?.getItem(CHAVE_DA_RESERVA) ?? null;
    } catch {
      return null;
    }
  }

  /** Se outra aba mexeu no guardado, vale o dela. Sem conseguir gravar, o texto não muda e a memória continua valendo. */
  function atualizar() {
    const texto = lerGuardada();
    if (texto === null || texto === visto) return;
    visto = texto;
    Object.assign(reserva, lerReserva(texto));
  }

  function guardar() {
    const texto = JSON.stringify(reserva);
    try {
      armazenamento?.setItem(CHAVE_DA_RESERVA, texto);
      visto = texto;
    } catch {
      // cheio ou bloqueado: a reserva só vive enquanto o jogo está aberto
    }
  }

  /** Saiu há pouco? */
  const repetida = (formacao: string) => reserva.ultimas[tamanhoDa(formacao)!]?.includes(formacao) ?? false;

  /** A guardada que ficou repetida (o desafio saiu com a mesma formação) também dá lugar a outra. */
  function falta(tamanho: Tamanho): boolean {
    const guardada = reserva.mesas[tamanho];
    return !guardada || repetida(guardada.formacao);
  }

  function sortearFormacao(tamanho: Tamanho): string {
    const outras = regrasDaVersao(ALGORITMO).formacoes[tamanho].filter((f) => !repetida(f.id));
    return outras[acaso() % outras.length].id;
  }

  function comecarObra(formacao: string, levada: boolean): Obra {
    const tamanho = tamanhoDa(formacao)!;
    const obra: Obra = { tamanho, formacao, levada, promessa: semVazar(gerador.gerar({ formacao, semente: acaso() })) };
    obras.add(obra);
    obra.promessa.then(
      (pronta) => {
        obras.delete(obra);
        atualizar();
        if (!obra.levada && falta(tamanho) && !repetida(formacao)) {
          reserva.mesas[tamanho] = pronta;
          guardar();
        }
        reporDepois();
      },
      // Erro ou fábrica encerrada: para aqui; o próximo pedido tenta de novo.
      () => obras.delete(obra),
    );
    return obra;
  }

  function fazerODia(data: string): Promise<MesaPronta> {
    const andando = dias.get(data);
    if (andando) return andando;
    const promessa = semVazar(gerador.gerar({ data }));
    dias.set(data, promessa);
    promessa.then(
      (pronta) => {
        dias.delete(data);
        // Um dia passado, ou o dia que virou enquanto a mesa era feita, não toma o lugar do de hoje.
        if (data === hoje()) {
          atualizar();
          reserva.dia = pronta;
          guardar();
        }
        reporDepois();
      },
      () => dias.delete(data),
    );
    return promessa;
  }

  /** A mesa sai para a tela, e a próxima já começa a ser feita. */
  function entregar(pronta: MesaPronta, sinal?: AbortSignal): MesaPronta {
    if (sinal?.aborted) throw new Error('Pedido cancelado.');
    atualizar();
    const tamanho = tamanhoDa(pronta.formacao)!;
    reserva.ultimas[tamanho] = [...(reserva.ultimas[tamanho] ?? []), pronta.formacao].slice(-SEM_REPETIR);
    guardar();
    repor();
    return pronta;
  }

  /** Da reserva, da obra que ninguém espera, ou de uma obra nova: a primeira que `serve`. */
  function livre(tamanho: Tamanho, serve: (formacao: string) => boolean, qual: () => string, sinal?: AbortSignal): Promise<MesaPronta> {
    atualizar();
    const guardada = reserva.mesas[tamanho];
    if (guardada && serve(guardada.formacao)) {
      delete reserva.mesas[tamanho];
      return Promise.resolve(entregar(guardada));
    }
    let obra = [...obras].find((o) => !o.levada && o.tamanho === tamanho && serve(o.formacao));
    if (obra) obra.levada = true;
    else obra = comecarObra(qual(), true);
    const minha = obra;
    sinal?.addEventListener('abort', () => (minha.levada = false), { once: true });
    return semVazar(minha.promessa.then((pronta) => entregar(pronta, sinal)));
  }

  /** Espera a mesa ser entregue, para a próxima já nascer com outra formação. */
  function reporDepois() {
    queueMicrotask(() => repor());
  }

  function repor(tamanho?: TamanhoLivre) {
    if (tamanho) preferido = tamanho;
    if (encerrada || obras.size || dias.size) return;
    atualizar();
    const antes = TAMANHOS.find((t) => (preferido === 'sortida' || t === preferido) && falta(t));
    if (!antes && reserva.dia?.data !== hoje()) return void fazerODia(hoje());
    const vaga = antes ?? TAMANHOS.find(falta);
    if (vaga) comecarObra(sortearFormacao(vaga), false);
  }

  return {
    pedir: (tamanho, sinal) => livre(tamanho, (id) => !repetida(id), () => sortearFormacao(tamanho), sinal),
    pedirFormacao(id, sinal) {
      const tamanho = tamanhoDa(id);
      if (!tamanho) return semVazar(Promise.reject(new Error(`Formação desconhecida: "${id}".`)));
      return livre(tamanho, (formacao) => formacao === id, () => id, sinal);
    },
    pedirDoDia(data, sinal) {
      if (!ehData(data)) return semVazar(Promise.reject(new Error('Data inválida.')));
      atualizar();
      const pronta = reserva.dia?.data === data ? Promise.resolve(reserva.dia) : fazerODia(data);
      return semVazar(pronta.then((mesa) => entregar(mesa, sinal)));
    },
    repor,
    encerrar() {
      encerrada = true;
      gerador.encerrar();
    },
  };
}
