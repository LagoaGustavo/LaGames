import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  CHAVE_DO_ESTOQUE,
  FASES_LEMBRADAS,
  NOVOS_SORTEIOS,
  assinaturaDaFase,
  criarFabrica,
  criarGerador,
  type CanalDoWorker,
  type Gerador,
  type OpcoesDaFabrica,
  type Pedido,
} from './fabrica';
import type { MensagemAoWorker, MensagemDoWorker } from './gerador.worker';
import { criarBuscaDoDia, sementeDoDia } from './motor/desafio';
import { TAMANHOS, codificar, decodificar, type Tamanho } from './motor/geometria';
import { criarBusca, terminarBusca } from './motor/gerador';
import { ALGORITMO, niveisDe, type Nivel } from './motor/niveis';
import type { FasePronta } from './regras';

const HOJE = '2026-12-25';
const AMANHA = '2026-12-26';
const tique = (f: () => void) => void setTimeout(f, 0);
const respirar = () => new Promise((ok) => setTimeout(ok, 0));

/** O que o motor faz com o pedido, direto: a resposta certa. */
function direto(pedido: Pedido): FasePronta {
  const doDia = 'data' in pedido;
  const { n, nivel, solucao } = terminarBusca(doDia ? criarBuscaDoDia(pedido.data) : criarBusca(pedido.n, pedido.nivel, pedido.semente));
  const pronta = { fase: codificar(n, solucao), n, nivel, algoritmo: ALGORITMO };
  return doDia ? { ...pronta, semente: sementeDoDia(pedido.data), data: pedido.data } : { ...pronta, semente: pedido.semente };
}

/* ------------------------------------------------------------------ O Worker de verdade e o plano B */

/** O escopo de um Worker, no lugar do `self` do navegador: o arquivo de verdade roda nele. */
const escopo: { onmessage: ((e: { data: MensagemAoWorker }) => void) | null; postMessage(m: MensagemDoWorker): void } = {
  onmessage: null,
  postMessage: () => undefined,
};

beforeAll(async () => {
  vi.stubGlobal('self', escopo);
  await import('./gerador.worker');
  vi.unstubAllGlobals();
});

function canalDoWorker(jeito: 'bom' | 'mudo' | 'erro' = 'bom') {
  const situacao = { encerrado: false, pedidos: 0 };
  const canal: CanalDoWorker = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage(mensagem) {
      situacao.pedidos++;
      if (jeito === 'mudo') return;
      tique(() => {
        if (jeito === 'erro') return canal.onerror?.(new Event('error'));
        escopo.postMessage = (resposta) => canal.onmessage?.({ data: resposta });
        escopo.onmessage?.({ data: mensagem });
      });
    },
    terminate() {
      situacao.encerrado = true;
    },
  };
  return { canal, situacao };
}

describe('criarGerador', () => {
  const PEDIDOS: Pedido[] = [{ n: 5, nivel: 2, semente: 9 }, { n: 7, nivel: 3, semente: 4_000_000_000 }, { n: 8, nivel: 1, semente: 0 }, { data: HOJE }, { data: AMANHA }];
  const esperadas = PEDIDOS.map(direto);

  it('o Worker faz a fase da semente, e o "pronto" evita o plano B', async () => {
    const { canal, situacao } = canalDoWorker();
    const gerador = criarGerador({ criarWorker: () => canal, espera: 30 });
    expect(await Promise.all(PEDIDOS.map((p) => gerador.gerar(p)))).toEqual(esperadas);
    await new Promise((ok) => setTimeout(ok, 50));
    expect(situacao.encerrado).toBe(false);
    gerador.encerrar();
    expect(situacao.encerrado).toBe(true);
  });

  it('o plano B dá as mesmas fases: Worker que não existe, que falha e que não responde', { timeout: 60_000 }, async () => {
    const semWorker = () => {
      throw new Error('Worker não existe');
    };
    for (const criarWorker of [semWorker, () => canalDoWorker('erro').canal, () => canalDoWorker('mudo').canal]) {
      const gerador = criarGerador({ criarWorker, espera: 10, agendar: tique });
      expect(await Promise.all(PEDIDOS.map((p) => gerador.gerar(p)))).toEqual(esperadas);
    }
  });

  it('um pedido impossível é recusado sozinho, no Worker e na tela', async () => {
    const ruim = { data: '2026-02-30' };
    for (const jeito of ['bom', 'erro'] as const) {
      const gerador = criarGerador({ criarWorker: () => canalDoWorker(jeito).canal, agendar: tique });
      const boa = gerador.gerar(PEDIDOS[0]);
      await expect(gerador.gerar(ruim)).rejects.toThrow('2026-02-30');
      expect(await boa).toEqual(esperadas[0]);
      gerador.encerrar();
    }
  });

  it('encerrar recusa o que estava pendente, no Worker e na tela', async () => {
    const noWorker = criarGerador({ criarWorker: () => canalDoWorker('mudo').canal });
    const pendente = noWorker.gerar(PEDIDOS[0]);
    noWorker.encerrar();
    await expect(pendente).rejects.toThrow('encerrado');
    await expect(noWorker.gerar(PEDIDOS[0])).rejects.toThrow('encerrado');

    const naTela = criarGerador({ criarWorker: () => canalDoWorker('mudo').canal, espera: 0, agendar: tique });
    const outra = naTela.gerar({ n: 9, nivel: 4, semente: 1 });
    await new Promise((ok) => setTimeout(ok, 5));
    naTela.encerrar();
    await expect(outra).rejects.toThrow();
  });
});

/* ------------------------------------------------------------------ Assinatura */

describe('assinaturaDaFase', () => {
  const { solucao } = decodificar(direto({ n: 6, nivel: 2, semente: 3 }).fase)!;
  const virar = (f: (x: number, y: number) => number) =>
    codificar(
      6,
      solucao.map((c) => c.map((i) => f(i % 6, Math.floor(i / 6)))),
    );

  it('é a mesma para a fase girada, espelhada, com cores trocadas ou caminhos ao contrário', () => {
    const original = assinaturaDaFase(codificar(6, solucao));
    const iguais = [
      virar((x, y) => y * 6 + 5 - x),
      virar((x, y) => x * 6 + 5 - y),
      virar((x, y) => (5 - y) * 6 + 5 - x),
      virar((x, y) => x * 6 + y),
      codificar(6, [...solucao].reverse()),
      codificar(
        6,
        solucao.map((c) => [...c].reverse()),
      ),
    ];
    for (const texto of iguais) expect(assinaturaDaFase(texto)).toBe(original);
  });

  it('separa fases diferentes', () => {
    const assinaturas = Array.from({ length: 40 }, (_, semente) => assinaturaDaFase(direto({ n: 7, nivel: 1, semente }).fase));
    expect(new Set(assinaturas).size).toBe(40);
  });
});

/* ------------------------------------------------------------------ Fábrica */

/** Um gerador que só responde quando o teste manda. */
function geradorControlado() {
  const fila: { pedido: Pedido; ok(f: FasePronta): void; falha(e: unknown): void }[] = [];
  const gerador: Gerador = {
    gerar: (pedido) => new Promise((ok, falha) => void fila.push({ pedido, ok, falha })),
    encerrar() {
      for (const { falha } of fila.splice(0)) falha(new Error('encerrado'));
    },
  };
  /** Responde o primeiro da fila (com a fase dada, ou a certa) e espera as promessas andarem. */
  async function responder(resposta?: FasePronta | Error) {
    const item = fila.shift()!;
    if (resposta instanceof Error) item.falha(resposta);
    else item.ok(resposta ?? direto(item.pedido));
    await respirar();
    return item.pedido;
  }
  return { gerador, fila, responder };
}

function memoria(inicial?: unknown) {
  const dados = new Map<string, string>();
  if (inicial !== undefined) dados.set(CHAVE_DO_ESTOQUE, typeof inicial === 'string' ? inicial : JSON.stringify(inicial));
  return {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    /** O que está gravado, já lido. */
    estoque: () => JSON.parse(dados.get(CHAVE_DO_ESTOQUE) ?? 'null') as { fases: Record<string, FasePronta>; dia: FasePronta | null; recentes: string[] },
  };
}

const livre = (n: Tamanho, nivel: Nivel, semente: number) => direto({ n, nivel, semente });
const nomeDo = (p: Pedido) => ('data' in p ? p.data : `${p.n}-${p.nivel}`);

function montar(inicial?: unknown, opcoes: OpcoesDaFabrica = {}) {
  const controle = geradorControlado();
  const armazenamento = memoria(inicial);
  let semente = 100;
  const fabrica = criarFabrica({ gerador: controle.gerador, armazenamento, hoje: () => HOJE, sementeLivre: () => semente++, ...opcoes });
  return { ...controle, armazenamento, fabrica };
}

describe('a reserva', () => {
  it('repõe uma por vez: a última pedida, o dia, e o resto das 18', async () => {
    const { fabrica, fila, responder, armazenamento } = montar();
    fabrica.repor(6, 2);
    const ordem: string[] = [];
    while (fila.length) {
      expect(fila).toHaveLength(1);
      ordem.push(nomeDo(await responder()));
    }
    const todas = TAMANHOS.flatMap((n) => niveisDe(n).map((nivel) => `${n}-${nivel}`));
    expect(todas).toHaveLength(18);
    expect(ordem).toEqual(['6-2', HOJE, ...todas.filter((c) => c !== '6-2')]);
    expect(Object.keys(armazenamento.estoque().fases).sort()).toEqual([...todas].sort());
    expect(armazenamento.estoque().dia).toEqual(direto({ data: HOJE }));

    // Ao abrir de novo, está tudo lá: entrega sem gerar.
    const reaberta = montar(armazenamento.estoque());
    reaberta.fabrica.repor();
    expect(reaberta.fila).toHaveLength(0);
    expect(await reaberta.fabrica.pedir(9, 4)).toEqual(armazenamento.estoque().fases['9-4']);
    expect(await reaberta.fabrica.pedirDoDia(HOJE)).toEqual(direto({ data: HOJE }));
    expect(reaberta.fila.map((f) => nomeDo(f.pedido))).toEqual(['9-4']);
  }, 30_000); // gera 20 fases; com a cobertura ligada passa dos 5 s

  it('a mesma reserva não sai duas vezes', async () => {
    const guardada = livre(6, 1, 1);
    const { fabrica, fila, responder } = montar({ algoritmo: ALGORITMO, fases: { '6-1': guardada }, dia: null, recentes: [] });
    expect(await fabrica.pedir(6, 1)).toEqual(guardada);
    const segunda = fabrica.pedir(6, 1);
    expect(fila).toHaveLength(1); // aproveita a reposição que já começou
    await responder();
    expect(await segunda).toEqual(livre(6, 1, 100));
  });

  it('dois pedidos durante a reposição recebem fases diferentes', async () => {
    const { fabrica, fila, responder, armazenamento } = montar();
    fabrica.repor(6, 1);
    const a = fabrica.pedir(6, 1);
    const b = fabrica.pedir(6, 1);
    expect(fila).toHaveLength(2);
    await responder();
    await responder();
    expect(await a).toEqual(livre(6, 1, 100));
    expect(await b).toEqual(livre(6, 1, 101));
    expect(armazenamento.estoque().fases['6-1']).toBeUndefined();
  });

  it('descarta a de outro ALGORITMO, a estragada e a que está na vaga errada', async () => {
    const boa = livre(6, 1, 1);
    const dia = direto({ data: HOJE });
    const outra = montar({ algoritmo: ALGORITMO + 1, fases: { '6-1': boa }, dia, recentes: [] });
    outra.fabrica.pedir(6, 1);
    outra.fabrica.pedirDoDia(HOJE);
    expect(outra.fila).toHaveLength(2);

    const fases = {
      '6-1': boa,
      '6-2': { ...boa, nivel: 2, fase: '6:0L' },
      '7-1': boa,
      '6-3': { ...boa, nivel: 4 },
      '6-4': { ...boa, nivel: 4, semente: -1 },
      '8-1': dia,
      '8-2': null,
    };
    const { fabrica, fila } = montar({ algoritmo: ALGORITMO, fases, dia: { ...dia, semente: 1 }, recentes: [] });
    expect(await fabrica.pedir(6, 1)).toEqual(boa);
    fila.length = 0;
    for (const [n, nivel] of [[6, 2], [7, 1], [6, 3], [6, 4], [8, 1], [8, 2]] as const) fabrica.pedir(n, nivel);
    fabrica.pedirDoDia(HOJE);
    expect(fila).toHaveLength(7);
  });

  it('texto que não é uma reserva começa do zero', () => {
    for (const texto of ['{quebrado', '3', 'null', JSON.stringify({ algoritmo: ALGORITMO, fases: null, dia: 4, recentes: 'x' })]) {
      const { fabrica, fila } = montar(texto);
      fabrica.repor();
      expect(fila.map((f) => nomeDo(f.pedido))).toEqual(['5-1']);
    }
  });

  it('armazenamento bloqueado: a reserva vive só enquanto o jogo está aberto', async () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    const { fabrica, fila, responder } = montar(undefined, { armazenamento: { getItem: bloqueado, setItem: bloqueado } });
    fabrica.repor(6, 1);
    await responder();
    fila.length = 0;
    expect(await fabrica.pedir(6, 1)).toEqual(livre(6, 1, 100));
  });
});

describe('o desafio do dia', () => {
  it('um dia passado é gerado na hora e não mexe na reserva de hoje', async () => {
    const dia = direto({ data: HOJE });
    const { fabrica, fila, responder, armazenamento } = montar({ algoritmo: ALGORITMO, fases: { '5-1': livre(5, 1, 1) }, dia, recentes: [] });
    const passado = fabrica.pedirDoDia('2026-12-22');
    await responder();
    expect(await passado).toEqual(direto({ data: '2026-12-22' }));
    expect(nomeDo(fila[0].pedido)).toBe('5-2'); // a reposição segue sem pedir hoje de novo
    await responder();
    expect(armazenamento.estoque().dia).toEqual(dia);
    expect(await fabrica.pedirDoDia(HOJE)).toEqual(dia);
  });

  it('pedidos da mesma data esperam a mesma busca, inclusive a da reposição', async () => {
    const { fabrica, fila, responder } = montar({ algoritmo: ALGORITMO, fases: { '5-1': livre(5, 1, 1) }, dia: null, recentes: [] });
    fabrica.repor();
    const pedidos = [fabrica.pedirDoDia(HOJE), fabrica.pedirDoDia(HOJE)];
    expect(fila).toHaveLength(1);
    await responder();
    expect(await Promise.all(pedidos)).toEqual([direto({ data: HOJE }), direto({ data: HOJE })]);
  });

  it('o dia que vira durante a geração, e o relógio que volta, não deixam o dia errado na reserva', async () => {
    let hoje = HOJE;
    const { fabrica, responder, fila, armazenamento } = montar({ algoritmo: ALGORITMO, fases: { '5-1': livre(5, 1, 1) }, dia: null, recentes: [] }, { hoje: () => hoje });
    fabrica.repor();
    hoje = AMANHA;
    await responder();
    expect(nomeDo(fila[0].pedido)).toBe(AMANHA);
    await responder();
    expect(armazenamento.estoque().dia?.data).toBe(AMANHA);
    hoje = HOJE;
    await responder(); // a vaga que estava andando
    expect(nomeDo(fila[0].pedido)).toBe(HOJE);
  });

  it('data que não existe é recusada', async () => {
    const { fabrica, fila } = montar();
    await expect(fabrica.pedirDoDia('2026-02-30')).rejects.toThrow('Data inválida.');
    expect(fila).toHaveLength(0);
  });
});

describe('sem repetir as recentes', () => {
  it('sorteia de novo quando a fase é uma das últimas, até o limite', async () => {
    const repetida = livre(5, 1, 1);
    const { fabrica, fila, responder } = montar({ algoritmo: ALGORITMO, fases: { '5-1': repetida }, dia: direto({ data: HOJE }), recentes: [] });
    await fabrica.pedir(5, 1);
    const pedido = fabrica.pedir(5, 1);
    await responder(repetida);
    expect(nomeDo(fila[0].pedido)).toBe('5-1');
    const nova = livre(5, 1, 50);
    await responder(nova);
    expect(await pedido).toEqual(nova);

    // Só sai repetida: depois do último sorteio, entrega assim mesmo em vez de travar.
    const teimoso = fabrica.pedir(5, 1);
    for (let i = 0; i <= NOVOS_SORTEIOS; i++) await responder(repetida);
    expect(await teimoso).toEqual(repetida);
  });

  it(`lembra as ${FASES_LEMBRADAS} últimas, também depois de fechar e de trocar de ALGORITMO`, async () => {
    const recentes = Array.from({ length: FASES_LEMBRADAS }, (_, i) => `r${i}`);
    const entregue = livre(5, 1, 1);
    const { fabrica, armazenamento } = montar({ algoritmo: ALGORITMO, fases: { '5-1': entregue }, dia: null, recentes });
    await fabrica.pedir(5, 1);
    const gravadas = armazenamento.estoque().recentes;
    expect(gravadas).toEqual([...recentes.slice(1), assinaturaDaFase(entregue.fase)]);

    const depois = montar({ algoritmo: ALGORITMO - 1, fases: {}, dia: null, recentes: gravadas });
    void depois.fabrica.pedir(5, 1);
    await depois.responder(entregue);
    expect(depois.fila.map((f) => nomeDo(f.pedido))).toEqual(['5-1']); // recusou a repetida e pediu outra
  });

  it('a reposição também não guarda uma repetida', async () => {
    const repetida = livre(5, 1, 1);
    const { fabrica, responder, armazenamento } = montar({ algoritmo: ALGORITMO, fases: { '5-1': repetida }, dia: direto({ data: HOJE }), recentes: [] });
    await fabrica.pedir(5, 1);
    await responder(repetida);
    expect(armazenamento.estoque().fases['5-1']).toBeUndefined();
    await responder();
    expect(armazenamento.estoque().fases['5-1']).toBeDefined();
  });
});

describe('erros e cancelamento', () => {
  const vazadas: unknown[] = [];
  const processo = (globalThis as unknown as { process: { on(e: string, f: (x: unknown) => void): void; off(e: string, f: (x: unknown) => void): void } }).process;
  const anotar = (erro: unknown) => void vazadas.push(erro);
  afterEach(() => processo.off('unhandledRejection', anotar));

  it('sair com pedidos que ninguém mais espera não deixa erro solto', async () => {
    processo.on('unhandledRejection', anotar);
    const { fabrica, fila } = montar();
    fabrica.repor(6, 1);
    void fabrica.pedir(6, 1);
    void fabrica.pedir(7, 1);
    void fabrica.pedirDoDia(HOJE);
    void fabrica.pedirDoDia('nada');
    expect(fila).toHaveLength(3);
    fabrica.encerrar();
    await new Promise((ok) => setTimeout(ok, 20));
    expect(vazadas).toEqual([]);
    fabrica.repor();
    expect(fila).toHaveLength(0);
  });

  it('quem espera recebe o erro, e o próximo pedido tenta de novo', async () => {
    const { fabrica, fila, responder } = montar();
    const pedido = fabrica.pedir(6, 1);
    const dia = fabrica.pedirDoDia(HOJE);
    await responder(new Error('quebrou'));
    await responder(new Error('quebrou'));
    await expect(pedido).rejects.toThrow('quebrou');
    await expect(dia).rejects.toThrow('quebrou');
    expect(fila).toHaveLength(0);
    const outro = fabrica.pedirDoDia(HOJE);
    await responder();
    expect((await outro).data).toBe(HOJE);
  });

  it('reposição que falha para, e volta no próximo repor', async () => {
    const { fabrica, fila, responder } = montar();
    fabrica.repor(6, 1);
    await responder(new Error('quebrou'));
    expect(fila).toHaveLength(0);
    fabrica.repor();
    expect(fila.map((f) => nomeDo(f.pedido))).toEqual(['6-1']);
  });
});
