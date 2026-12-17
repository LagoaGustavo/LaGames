import { describe, expect, it } from 'vitest';
import {
  CHAVE_DO_ESTOQUE,
  conferirPuzzle,
  criarFabrica,
  criarGerador,
  estoqueVazio,
  lerEstoque,
  rodarNaTela,
  type CanalDoWorker,
  type Gerado,
  type Gerador,
  type Pedido,
  type PuzzlePronto,
} from './fabrica';
import type { MensagemAoWorker, MensagemDoWorker } from './gerador.worker';
import { puzzleDoDia, sementeDoDia } from './motor/diario';
import { criarBusca, gerarPuzzle, terminarBusca } from './motor/gerador';
import { ALGORITMO } from './motor/niveis';
import type { Nivel } from './motor/tecnicas';

const HOJE = '2026-12-17';
const proximo = (f: () => void) => setTimeout(f, 0);

function livre(nivel: Nivel, semente: number): PuzzlePronto {
  const { pistas, solucao, nivel: n } = gerarPuzzle(nivel, semente);
  return { pistas, solucao, nivel: n, semente, algoritmo: ALGORITMO };
}

function doDia(data: string): PuzzlePronto {
  const { pistas, solucao, nivel } = puzzleDoDia(data);
  return { pistas, solucao, nivel, semente: sementeDoDia(data), data, algoritmo: ALGORITMO };
}

function memoria(inicial?: string) {
  const dados = new Map<string, string>(inicial ? [[CHAVE_DO_ESTOQUE, inicial]] : []);
  return {
    dados,
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
  };
}

/* ------------------------------------------------------------------ Conferência */

describe('conferirPuzzle', () => {
  const bom = livre(2, 7);

  it('aceita o que o gerador faz, livre e do dia', () => {
    expect(conferirPuzzle(bom)).toBe(true);
    expect(conferirPuzzle(doDia(HOJE))).toBe(true);
  });

  it('recusa formato errado', () => {
    for (const ruim of [null, 3, 'x', {}, { ...bom, pistas: bom.pistas.slice(1) }, { ...bom, solucao: bom.solucao.replace('1', '.') }]) {
      expect(conferirPuzzle(ruim)).toBe(false);
    }
    expect(conferirPuzzle({ ...bom, nivel: 6 })).toBe(false);
    expect(conferirPuzzle({ ...bom, semente: -1 })).toBe(false);
    expect(conferirPuzzle({ ...bom, semente: 1.5 })).toBe(false);
    expect(conferirPuzzle({ ...bom, semente: '7' })).toBe(false);
  });

  it('recusa outro algoritmo', () => {
    expect(conferirPuzzle({ ...bom, algoritmo: ALGORITMO + 1 })).toBe(false);
  });

  it('recusa pista que não bate com a solução', () => {
    const i = bom.pistas.search(/[1-9]/);
    const outro = bom.pistas[i] === '9' ? '8' : '9';
    expect(conferirPuzzle({ ...bom, pistas: bom.pistas.slice(0, i) + outro + bom.pistas.slice(i + 1) })).toBe(false);
  });

  it('recusa solução com repetição', () => {
    const s = bom.solucao;
    const trocada = s[1] + s[0] + s.slice(2);
    expect(conferirPuzzle({ ...bom, solucao: trocada, pistas: '.'.repeat(81) })).toBe(false);
  });

  it('recusa puzzle com mais de uma solução', () => {
    expect(conferirPuzzle({ ...bom, pistas: '.'.repeat(81) })).toBe(false);
  });

  it('confere a data do dia contra a semente', () => {
    const dia = doDia(HOJE);
    expect(conferirPuzzle({ ...dia, data: '2026-12-18' })).toBe(false);
    expect(conferirPuzzle({ ...dia, data: '17/12/2026' })).toBe(false);
    expect(conferirPuzzle({ ...dia, data: 20261217 })).toBe(false);
  });
});

/* ------------------------------------------------------------------ Estoque */

describe('lerEstoque', () => {
  const facil = livre(1, 1);
  const dia = doDia(HOJE);

  it('sem nada, ou estragado, é vazio', () => {
    expect(lerEstoque(null, HOJE)).toEqual(estoqueVazio());
    expect(lerEstoque('{quebrado', HOJE)).toEqual(estoqueVazio());
    expect(lerEstoque('42', HOJE)).toEqual(estoqueVazio());
    expect(lerEstoque(JSON.stringify({ algoritmo: ALGORITMO, niveis: 5 }), HOJE)).toEqual(estoqueVazio());
  });

  it('lê o que guardou', () => {
    const texto = JSON.stringify({ algoritmo: ALGORITMO, niveis: { 1: facil }, dia });
    expect(lerEstoque(texto, HOJE)).toEqual({ algoritmo: ALGORITMO, niveis: { 1: facil }, dia });
  });

  it('joga fora o estoque de outro algoritmo', () => {
    const texto = JSON.stringify({ algoritmo: ALGORITMO + 1, niveis: { 1: facil }, dia });
    expect(lerEstoque(texto, HOJE)).toEqual(estoqueVazio());
  });

  it('joga fora o dia que já passou', () => {
    const texto = JSON.stringify({ algoritmo: ALGORITMO, niveis: {}, dia });
    expect(lerEstoque(texto, '2026-12-18').dia).toBeNull();
  });

  it('descarta só o puzzle estragado', () => {
    const estragado = { ...livre(2, 2), pistas: '.'.repeat(81) };
    const texto = JSON.stringify({ algoritmo: ALGORITMO, niveis: { 1: facil, 2: estragado, 3: dia }, dia: facil });
    expect(lerEstoque(texto, HOJE)).toEqual({ algoritmo: ALGORITMO, niveis: { 1: facil }, dia: null });
  });
});

/* ------------------------------------------------------------------ Gerador (Worker e plano B) */

/** Um Worker de mentira que roda o motor de verdade, no próximo tique. */
function workerFalso(jeito: 'bom' | 'mudo' | 'erro' = 'bom') {
  const recebidas: MensagemAoWorker[] = [];
  let encerrado = false;
  const w: CanalDoWorker = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage(m) {
      recebidas.push(m);
      if (jeito === 'mudo') return;
      setTimeout(() => {
        if (jeito === 'erro') return w.onerror?.(new Event('error'));
        let resposta: MensagemDoWorker;
        if (m === 'pronto?') resposta = 'pronto';
        else if ('data' in m) resposta = { id: m.id, ...puzzleDoDia(m.data), ms: 1 };
        else if (m.semente === 666) resposta = { id: m.id, erro: 'quebrou' };
        else resposta = { id: m.id, ...gerarPuzzle(m.nivel, m.semente), ms: 1 };
        w.onmessage?.({ data: resposta });
      }, 0);
    },
    terminate() {
      encerrado = true;
    },
  };
  return { w, recebidas, encerrado: () => encerrado };
}

describe('criarGerador', () => {
  it('pede ao Worker e devolve o puzzle com a semente', async () => {
    const falso = workerFalso();
    const gerador = criarGerador({ criarWorker: () => falso.w, espera: 50 });
    const [a, b] = await Promise.all([gerador.gerar({ nivel: 2, semente: 5 }), gerador.gerar({ data: HOJE })]);
    expect(a).toMatchObject({ ...livre(2, 5), ms: 1 });
    expect(b).toMatchObject({ ...doDia(HOJE), ms: 1 });
    expect(falso.recebidas[0]).toBe('pronto?');
    expect(falso.recebidas.slice(1)).toEqual([
      { id: 1, nivel: 2, semente: 5 },
      { id: 2, data: HOJE },
    ]);
    await new Promise((ok) => setTimeout(ok, 80));
    expect(gerador.onde).toBe('worker'); // respondeu ao "pronto?": não cai
    gerador.encerrar();
    expect(falso.encerrado()).toBe(true);
  });

  it('erro de um pedido recusa só ele', async () => {
    const gerador = criarGerador({ criarWorker: () => workerFalso().w });
    await expect(gerador.gerar({ nivel: 1, semente: 666 })).rejects.toThrow('quebrou');
    expect(gerador.onde).toBe('worker');
    gerador.encerrar();
  });

  it('Worker mudo: em "espera" ms, cai para a tela com o mesmo puzzle', async () => {
    const falso = workerFalso('mudo');
    let caiu = 0;
    const gerador = criarGerador({ criarWorker: () => falso.w, espera: 20, agendar: proximo, aoCairParaATela: () => caiu++ });
    const pendente = gerador.gerar({ nivel: 3, semente: 9 });
    expect(gerador.onde).toBe('worker');
    expect(await pendente).toMatchObject(livre(3, 9));
    expect(gerador.onde).toBe('tela');
    expect(falso.encerrado()).toBe(true);
    expect(caiu).toBe(1);
    expect(await gerador.gerar({ data: HOJE })).toMatchObject(doDia(HOJE));
  });

  it('Worker com erro cai para a tela', async () => {
    const falso = workerFalso('erro');
    const gerador = criarGerador({ criarWorker: () => falso.w, agendar: proximo });
    expect(await gerador.gerar({ nivel: 1, semente: 3 })).toMatchObject(livre(1, 3));
    expect(gerador.onde).toBe('tela');
  });

  it('sem Worker no navegador, já nasce na tela', async () => {
    const gerador = criarGerador({
      criarWorker: () => {
        throw new Error('Worker não existe');
      },
      agendar: proximo,
    });
    expect(gerador.onde).toBe('tela');
    expect(await gerador.gerar({ nivel: 2, semente: 4 })).toMatchObject(livre(2, 4));
  });

  it('encerrar recusa o pendente e para a busca na tela', async () => {
    const noWorker = criarGerador({ criarWorker: () => workerFalso('mudo').w });
    const p1 = noWorker.gerar({ nivel: 1, semente: 1 });
    noWorker.encerrar();
    await expect(p1).rejects.toThrow('encerrado');
    await expect(noWorker.gerar({ nivel: 1, semente: 1 })).rejects.toThrow('encerrado');

    const naTela = criarGerador({ criarWorker: () => workerFalso('erro').w, agendar: proximo });
    await naTela.gerar({ nivel: 1, semente: 1 });
    const p2 = naTela.gerar({ nivel: 5, semente: 1 });
    naTela.encerrar();
    await expect(p2).rejects.toThrow('cancelada');
  });
});

describe('rodarNaTela', () => {
  it('dá o mesmo resultado que a busca de uma vez', async () => {
    expect(await rodarNaTela(criarBusca(4, 11), proximo)).toEqual(terminarBusca(criarBusca(4, 11)));
  });

  it('repassa o erro do motor', async () => {
    const busca = {
      tentar(): never {
        throw new Error('motor');
      },
    };
    await expect(rodarNaTela(busca, proximo)).rejects.toThrow('motor');
  });
});

/* ------------------------------------------------------------------ Fábrica */

/** Um gerador que conta pedidos e só responde quando o teste manda. */
function geradorControlado() {
  const fila: { pedido: Pedido; ok: (g: Gerado) => void; falha: (e: unknown) => void }[] = [];
  let maximoNaFila = 0;
  const gerador: Gerador = {
    onde: 'worker',
    gerar(pedido) {
      return new Promise((ok, falha) => {
        fila.push({ pedido, ok, falha });
        maximoNaFila = Math.max(maximoNaFila, fila.length);
      });
    },
    encerrar() {},
  };
  /** Responde o primeiro da fila e espera as promessas andarem. */
  async function responder(erro = false) {
    const item = fila.shift()!;
    if (erro) item.falha(new Error('falhou'));
    else {
      const p = 'data' in item.pedido ? doDia(item.pedido.data) : livre(item.pedido.nivel, item.pedido.semente);
      item.ok({ ...p, metricas: gerarPuzzle(p.nivel, 1).metricas, ms: 1 });
    }
    await new Promise((ok) => setTimeout(ok, 0));
    return item.pedido;
  }
  return { gerador, fila, responder, maximoNaFila: () => maximoNaFila };
}

describe('criarFabrica', () => {
  function montar(inicial?: string) {
    const controle = geradorControlado();
    const armazenamento = memoria(inicial);
    let semente = 100;
    const fabrica = criarFabrica({ gerador: controle.gerador, armazenamento, hoje: () => HOJE, sementeLivre: () => semente++ });
    return { ...controle, armazenamento, fabrica };
  }

  it('repõe um por vez, começando pelo nível pedido, e guarda tudo', async () => {
    const { fabrica, fila, responder, armazenamento, maximoNaFila } = montar();
    let avisos = 0;
    fabrica.assinar(() => avisos++);
    fabrica.repor(3);
    const ordem: (Nivel | 'dia')[] = [];
    while (fila.length) {
      const pedido = await responder();
      ordem.push('data' in pedido ? 'dia' : pedido.nivel);
    }
    expect(ordem).toEqual([3, 'dia', 1, 2, 4, 5]);
    expect(maximoNaFila()).toBe(1);
    expect(avisos).toBe(6);
    const guardado = lerEstoque(armazenamento.dados.get(CHAVE_DO_ESTOQUE) ?? null, HOJE);
    expect(guardado).toEqual(fabrica.estoque);
    expect(Object.keys(guardado.niveis)).toHaveLength(5);
    expect(guardado.dia?.data).toBe(HOJE);
  });

  it('entrega da reserva na hora e repõe o mesmo nível', async () => {
    const reserva = livre(2, 42);
    const { fabrica, fila } = montar(JSON.stringify({ ...estoqueVazio(), niveis: { 2: reserva } }));
    expect(await fabrica.pedir(2)).toEqual(reserva);
    expect(fabrica.estoque.niveis[2]).toBeUndefined();
    expect(fila).toHaveLength(1);
    expect(fila[0].pedido).toEqual({ nivel: 2, semente: 100 });
  });

  it('sem reserva, gera na hora e só depois repõe', async () => {
    const { fabrica, fila, responder } = montar();
    const pedido = fabrica.pedir(4);
    expect(fila.map((f) => f.pedido)).toEqual([{ nivel: 4, semente: 100 }]);
    await responder();
    expect(await pedido).toEqual(livre(4, 100));
    expect(fabrica.estoque.niveis[4]).toBeUndefined(); // foi para o jogador
    expect(fila.map((f) => f.pedido)).toEqual([{ nivel: 4, semente: 101 }]);
  });

  it('pedir o nível que está sendo reposto aproveita a mesma busca', async () => {
    const { fabrica, fila, responder } = montar();
    fabrica.repor(5);
    const pedido = fabrica.pedir(5);
    expect(fila).toHaveLength(1);
    await responder();
    expect(await pedido).toEqual(livre(5, 100));
    expect(fabrica.estoque.niveis[5]).toBeUndefined();
    expect(fila[0].pedido).toEqual({ nivel: 5, semente: 101 }); // e repõe de novo
  });

  it('dois pedidos do nível em reposição não recebem o mesmo puzzle', async () => {
    const { fabrica, fila, responder } = montar();
    fabrica.repor(5);
    const a = fabrica.pedir(5);
    const b = fabrica.pedir(5);
    expect(fila.map((f) => f.pedido)).toEqual([
      { nivel: 5, semente: 100 },
      { nivel: 5, semente: 101 },
    ]);
    await responder();
    await responder();
    expect(await a).toEqual(livre(5, 100));
    expect(await b).toEqual(livre(5, 101));
  });

  it('o puzzle do dia fica na reserva até o dia virar', async () => {
    const { fabrica, fila, responder } = montar();
    const primeiro = fabrica.pedirDoDia();
    await responder();
    expect(await primeiro).toEqual(doDia(HOJE));
    expect(fabrica.estoque.dia).toEqual(doDia(HOJE));
    expect(await fabrica.pedirDoDia(HOJE)).toEqual(doDia(HOJE));
    expect(fila.every((f) => !('data' in f.pedido))).toBe(true); // a reposição não pede o dia de novo
  });

  it('pedir o dia enquanto ele é reposto aproveita a mesma busca', async () => {
    const { fabrica, fila, responder } = montar(JSON.stringify({ ...estoqueVazio(), niveis: { 1: livre(1, 1) } }));
    fabrica.repor(1);
    expect(fila[0].pedido).toEqual({ data: HOJE });
    const pedido = fabrica.pedirDoDia();
    expect(fila).toHaveLength(1);
    await responder();
    expect(await pedido).toEqual(doDia(HOJE));
    expect(fabrica.estoque.dia).toEqual(doDia(HOJE));
  });

  it('o dia de ontem sai da reserva', async () => {
    let hoje = HOJE;
    const controle = geradorControlado();
    const todos = { 1: livre(1, 1), 2: livre(2, 1), 3: livre(3, 1), 4: livre(4, 1), 5: livre(5, 1) };
    const armazenamento = memoria(JSON.stringify({ ...estoqueVazio(), niveis: todos, dia: doDia(HOJE) }));
    const fabrica = criarFabrica({ gerador: controle.gerador, armazenamento, hoje: () => hoje });
    expect(fabrica.estoque.dia?.data).toBe(HOJE);
    hoje = '2026-12-18';
    fabrica.repor();
    expect(fabrica.estoque.dia).toBeNull();
    expect(controle.fila[0].pedido).toEqual({ data: '2026-12-18' });
  });

  it('erro na reposição para a fila; o próximo pedido tenta de novo', async () => {
    const { fabrica, fila, responder } = montar();
    fabrica.repor(1);
    await responder(true);
    expect(fila).toHaveLength(0);
    fabrica.repor();
    expect(fila).toHaveLength(1);
  });

  it('armazenamento que falha não quebra a fábrica', async () => {
    const controle = geradorControlado();
    const quebrado = {
      getItem(): string {
        throw new Error('bloqueado');
      },
      setItem() {
        throw new Error('cheio');
      },
    };
    const fabrica = criarFabrica({ gerador: controle.gerador, armazenamento: quebrado, hoje: () => HOJE, sementeLivre: () => 1 });
    fabrica.repor(1);
    await controle.responder();
    expect(fabrica.estoque.niveis[1]).toEqual(livre(1, 1));
  });

  it('encerrar para a reposição e o gerador', () => {
    const { fabrica, fila } = montar();
    fabrica.encerrar();
    fabrica.repor();
    expect(fila).toHaveLength(0);
  });
});
