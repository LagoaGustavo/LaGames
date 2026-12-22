import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Efemero } from '../core/jogo';
import { PING, PONG, PROTOCOLO } from '../core/sala/contrato';
import { ClienteDaSala } from './cliente';

/*
 * O Vitest roda em Node, sem navegador: o WebSocket, o `window` e o `document` que o
 * cliente usa são falsos, e os timers também (o ping de 25 s e os prazos de 10 s).
 */

class WebSocketFalso {
  static readonly OPEN = 1;
  static criados: WebSocketFalso[] = [];

  readyState = 0;
  readonly enviadas: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((evento: { data: unknown }) => void) | null = null;
  onclose: ((evento: { code: number }) => void) | null = null;

  constructor(readonly url: string) {
    WebSocketFalso.criados.push(this);
  }

  send(dados: string): void {
    this.enviadas.push(dados);
  }

  close(): void {
    this.readyState = 3;
  }

  /* Do lado do "servidor": */

  abrir(): void {
    this.readyState = WebSocketFalso.OPEN;
    this.onopen?.();
  }

  receber(mensagem: unknown): void {
    this.onmessage?.({ data: typeof mensagem === 'string' ? mensagem : JSON.stringify(mensagem) });
  }

  /** As mensagens em JSON que o celular mandou (sem os pings). */
  get mensagens(): unknown[] {
    return this.enviadas.filter((m) => m !== PING).map((m) => JSON.parse(m) as unknown);
  }
}

function eventosFalsos() {
  return { addEventListener: vi.fn(), removeEventListener: vi.fn() };
}

const ESTADO = {
  t: 'estado',
  versao: 3,
  agora: 1_000_000,
  sala: { codigo: '4821', jogo: 'mural', jogadores: [{ id: 'j1', nome: 'Ana', conectado: true }] },
  visao: { n: 1 },
};

let cliente: ClienteDaSala;

beforeEach(() => {
  vi.useFakeTimers();
  WebSocketFalso.criados = [];
  vi.stubGlobal('WebSocket', WebSocketFalso);
  vi.stubGlobal('window', { location: { protocol: 'http:', host: 'x' }, ...eventosFalsos() });
  vi.stubGlobal('document', { visibilityState: 'visible', ...eventosFalsos() });
  cliente = new ClienteDaSala({ codigo: '4821', nome: 'Ana', chave: 'chave-da-ana' });
});

afterEach(() => {
  cliente.fechar();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Conecta, abre e recebe o `bem-vindo` e o primeiro estado. Devolve o socket. */
function conectarEEntrar(): WebSocketFalso {
  cliente.conectar();
  const ws = WebSocketFalso.criados.at(-1)!;
  ws.abrir();
  ws.receber({ t: 'bem-vindo', jogadorId: 'j1' });
  ws.receber(ESTADO);
  return ws;
}

describe('ClienteDaSala: conexão (como antes)', () => {
  it('abre o WebSocket da sala e entra com o protocolo, o nome e a chave', () => {
    cliente.conectar();
    const ws = WebSocketFalso.criados.at(-1)!;
    expect(ws.url).toBe('ws://x/api/salas/4821/ws');
    ws.abrir();
    expect(ws.mensagens).toEqual([{ t: 'entrar', protocolo: PROTOCOLO, nome: 'Ana', chave: 'chave-da-ana' }]);
    expect(ws.enviadas).toContain(PING);
  });

  it('guarda o bem-vindo e o estado em `atual`', () => {
    conectarEEntrar();
    expect(cliente.atual).toMatchObject({
      status: 'conectado',
      eu: 'j1',
      jogo: 'mural',
      jogadores: ESTADO.sala.jogadores,
      visao: { n: 1 },
    });
  });

  it('manda ações como antes', () => {
    const ws = conectarEEntrar();
    cliente.enviar({ tipo: 'escrever' });
    expect(ws.mensagens.at(-1)).toEqual({ t: 'acao', acao: { tipo: 'escrever' } });
  });

  it('ação recusada vira aviso', () => {
    const ws = conectarEEntrar();
    ws.receber({ t: 'erro', codigo: 'acao-invalida', mensagem: 'Não pode.' });
    expect(cliente.atual.aviso?.mensagem).toBe('Não pode.');
  });
});

describe('ClienteDaSala: mensagens efêmeras', () => {
  it('o efemero chega aos ouvintes de aoEfemero e `atual` não muda', () => {
    const ws = conectarEEntrar();
    const recebidos: Efemero[] = [];
    const outros: Efemero[] = [];
    cliente.aoEfemero((e) => recebidos.push(e));
    cliente.aoEfemero((e) => outros.push(e));
    const aoMudar = vi.fn();
    cliente.assinar(aoMudar);
    const antes = cliente.atual;

    ws.receber({ t: 'efemero', de: 'j2', em: 1_000_500, dados: { objeto: 'tomate', alvo: 'j1' } });

    const esperado = { de: 'j2', em: 1_000_500, dados: { objeto: 'tomate', alvo: 'j1' } };
    expect(recebidos).toEqual([esperado]);
    expect(outros).toEqual([esperado]);
    expect(cliente.atual).toBe(antes);
    expect(aoMudar).not.toHaveBeenCalled();
  });

  it('também os da própria sala (de: "sala")', () => {
    const ws = conectarEEntrar();
    const recebidos: Efemero[] = [];
    cliente.aoEfemero((e) => recebidos.push(e));
    ws.receber({ t: 'efemero', de: 'sala', em: 5, dados: { tipo: 'voltou', jogador: 'j3' } });
    expect(recebidos).toEqual([{ de: 'sala', em: 5, dados: { tipo: 'voltou', jogador: 'j3' } }]);
  });

  it('a função devolvida por aoEfemero cancela', () => {
    const ws = conectarEEntrar();
    const ouvinte = vi.fn();
    const cancelar = cliente.aoEfemero(ouvinte);
    ws.receber({ t: 'efemero', de: 'j2', em: 1, dados: 1 });
    cancelar();
    ws.receber({ t: 'efemero', de: 'j2', em: 2, dados: 2 });
    expect(ouvinte).toHaveBeenCalledTimes(1);
  });

  it('mensagem de tipo desconhecido é ignorada (protege celulares antigos)', () => {
    const ws = conectarEEntrar();
    const ouvinte = vi.fn();
    cliente.aoEfemero(ouvinte);
    const aoMudar = vi.fn();
    cliente.assinar(aoMudar);
    const antes = cliente.atual;

    expect(() => ws.receber({ t: 'novidade-do-futuro', dados: { qualquer: 1 } })).not.toThrow();
    expect(() => ws.receber('isto não é json')).not.toThrow();

    expect(cliente.atual).toBe(antes);
    expect(aoMudar).not.toHaveBeenCalled();
    expect(ouvinte).not.toHaveBeenCalled();
  });

  it('enviarEfemero manda { t: "efemero", dados } com a conexão aberta', () => {
    const ws = conectarEEntrar();
    cliente.enviarEfemero({ emoji: 'fogo' });
    expect(ws.mensagens.at(-1)).toEqual({ t: 'efemero', dados: { emoji: 'fogo' } });
  });

  it('enviarEfemero sem ter entrado (ou sem conexão) é descartado em silêncio', () => {
    cliente.conectar();
    const ws = WebSocketFalso.criados.at(-1)!;
    cliente.enviarEfemero({ emoji: 'fogo' }); // ainda abrindo
    ws.abrir();
    cliente.enviarEfemero({ emoji: 'fogo' }); // aberto, mas sem bem-vindo
    expect(ws.mensagens).toEqual([{ t: 'entrar', protocolo: PROTOCOLO, nome: 'Ana', chave: 'chave-da-ana' }]);
    expect(cliente.atual.aviso).toBeNull();
  });
});

describe('ClienteDaSala: conferirConexao (uma ação sem resposta)', () => {
  it('manda um ping; sem pong em 3 s, reconecta', () => {
    const ws = conectarEEntrar();
    vi.advanceTimersByTime(1_000);
    ws.receber(PONG);
    const pings = ws.enviadas.filter((m) => m === PING).length;
    cliente.conferirConexao();
    expect(ws.enviadas.filter((m) => m === PING).length).toBe(pings + 1);
    vi.advanceTimersByTime(2_999);
    expect(cliente.atual.status).toBe('conectado');
    vi.advanceTimersByTime(1);
    expect(cliente.atual.status).toBe('reconectando');
  });

  it('com o pong a tempo, a conexão fica', () => {
    const ws = conectarEEntrar();
    ws.receber(PONG);
    cliente.conferirConexao();
    vi.advanceTimersByTime(500);
    ws.receber(PONG);
    vi.advanceTimersByTime(10_000);
    expect(cliente.atual.status).toBe('conectado');
    expect(WebSocketFalso.criados).toHaveLength(1);
  });

  it('sem conexão aberta, não faz nada', () => {
    cliente.conectar();
    const ws = WebSocketFalso.criados.at(-1)!;
    cliente.conferirConexao();
    expect(ws.enviadas).toEqual([]);
  });
});
