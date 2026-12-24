import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CHAVE_DA_RESERVA, criarFabrica, criarGerador, type CanalDoWorker, type Gerador, type OpcoesDaFabrica } from './fabrica';
import type { MensagemAoWorker, MensagemDoWorker } from './gerador.worker';
import { mulberry32 } from './motor/aleatorio';
import { criarBuscaDoDia, sementeDoDia, sorteioDoDia, versaoDe } from './motor/desafio';
import { formacaoPorId } from './motor/formacoes';
import { TAMANHOS, type Tamanho } from './motor/geometria';
import { criarBusca, terminarBusca } from './motor/gerador';
import { ALGORITMO, NIVEIS, VERSOES, type Nivel } from './motor/niveis';
import type { Pedido } from './pedido';
import type { MesaPronta } from './regras';

const HOJE = '2026-12-25';
const AMANHA = '2026-12-26';
const tique = (f: () => void) => void setTimeout(f, 0);
const respirar = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));

/** O que o motor faz com o pedido, direto: a resposta certa. */
function direto(pedido: Pedido): MesaPronta {
  if ('data' in pedido) {
    const { data } = pedido;
    return { ...terminarBusca(criarBuscaDoDia(data)), nivel: sorteioDoDia(data).nivel, semente: sementeDoDia(data), algoritmo: versaoDe(data), data };
  }
  const { formacao, nivel, semente } = pedido;
  return { ...terminarBusca(criarBusca(formacaoPorId(formacao)!, nivel, mulberry32(semente), ALGORITMO)), nivel, semente, algoritmo: ALGORITMO };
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

afterEach(() => vi.unstubAllGlobals());

/** 'morre': diz que está pronto, faz a primeira mesa e nunca mais fala. */
function canalDoWorker(jeito: 'bom' | 'mudo' | 'erro' | 'morre' = 'bom') {
  const situacao = { encerrado: false, recebidas: 0 };
  const canal: CanalDoWorker = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage(mensagem) {
      situacao.recebidas++;
      if (jeito === 'mudo' || (jeito === 'morre' && situacao.recebidas > 2)) return;
      tique(() => {
        if (jeito === 'erro') return canal.onerror?.(new Event('error'));
        // Como no navegador: o que vai e o que volta é cópia.
        escopo.postMessage = (resposta) => canal.onmessage?.({ data: structuredClone(resposta) });
        escopo.onmessage?.({ data: structuredClone(mensagem) });
      });
    },
    terminate() {
      situacao.encerrado = true;
    },
  };
  return { canal, situacao };
}

const semWorker = () => {
  throw new Error('Worker não existe');
};

describe('criarGerador', () => {
  /** As 8 formações, passando pelos 3 níveis, e 6 dias. */
  const PEDIDOS: Pedido[] = [
    ...TAMANHOS.flatMap((t) => VERSOES[0].formacoes[t]).map((f, i) => ({ formacao: f.id, nivel: NIVEIS[i % 3], semente: i * 500_000_003 })),
    ...['2026-12-23', HOJE, AMANHA, '2027-02-28', '2028-02-29', '2020-01-01'].map((data) => ({ data })),
  ];
  let esperadas: MesaPronta[];
  beforeAll(() => {
    esperadas = PEDIDOS.map(direto);
  });

  it('o Worker faz a mesa da semente, e o "pronto" evita o plano B', { timeout: 20_000 }, async () => {
    const { canal, situacao } = canalDoWorker();
    const gerador = criarGerador({ criarWorker: () => canal, espera: 5000 });
    expect(await Promise.all(PEDIDOS.map((p) => gerador.gerar(p)))).toEqual(esperadas);
    expect(situacao).toEqual({ encerrado: false, recebidas: PEDIDOS.length + 1 });
    gerador.encerrar();
    expect(situacao.encerrado).toBe(true);
  });

  it.each([
    ['não existe', semWorker],
    ['falha ao carregar', () => canalDoWorker('erro').canal],
    ['não responde', () => canalDoWorker('mudo').canal],
    ['morre depois da primeira mesa', () => canalDoWorker('morre').canal],
  ])('o plano B dá as mesmas mesas: Worker que %s', { timeout: 20_000 }, async (_, criarWorker) => {
    const gerador = criarGerador({ criarWorker, espera: 10, silencio: 20 });
    expect(await Promise.all(PEDIDOS.map((p) => gerador.gerar(p)))).toEqual(esperadas);
    expect(await gerador.gerar(PEDIDOS[1])).toEqual(esperadas[1]);
    gerador.encerrar();
  });

  it('sem nada pedido, o silêncio do Worker não o derruba; o tempo conta do pedido', async () => {
    const { canal, situacao } = canalDoWorker('morre');
    const gerador = criarGerador({ criarWorker: () => canal, silencio: 100, agendar: tique });
    await gerador.gerar(PEDIDOS[0]);
    await respirar(200);
    expect(situacao.encerrado).toBe(false);
    const segunda = gerador.gerar(PEDIDOS[1]);
    expect(situacao.encerrado).toBe(false);
    expect(await segunda).toEqual(esperadas[1]);
    expect(situacao.encerrado).toBe(true);
    gerador.encerrar();
  });

  it('na tela, faz um sorteio por tique: o toque entra no meio da busca', async () => {
    let tiques = 0;
    const agendar = (f: () => void) => {
      tiques++;
      tique(f);
    };
    const gerador = criarGerador({ criarWorker: semWorker, agendar });
    // Uma semente que precisa de vários sorteios.
    const semente = Array.from({ length: 50 }, (_, i) => i).find((s) => {
      const busca = criarBusca(formacaoPorId('curta-pipa')!, 'dificil', mulberry32(s), ALGORITMO);
      return !busca.tentar() && !busca.tentar() && !busca.tentar();
    })!;
    const pedido = { formacao: 'curta-pipa', nivel: 'dificil', semente } as const;
    expect(await gerador.gerar(pedido)).toEqual(direto(pedido));
    expect(tiques).toBeGreaterThan(3);
    gerador.encerrar();
  });

  it('um pedido impossível é recusado sozinho, no Worker e na tela', async () => {
    for (const jeito of ['bom', 'erro'] as const) {
      const gerador = criarGerador({ criarWorker: () => canalDoWorker(jeito).canal, agendar: tique });
      const boa = gerador.gerar(PEDIDOS[0]);
      await expect(gerador.gerar({ data: '2026-02-30' })).rejects.toThrow('2026-02-30');
      await expect(gerador.gerar({ formacao: 'tartaruga', nivel: 'facil', semente: 1 })).rejects.toThrow('tartaruga');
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

    const naTela = criarGerador({ criarWorker: semWorker, agendar: tique });
    const outra = naTela.gerar(PEDIDOS[2]);
    naTela.encerrar();
    await expect(outra).rejects.toThrow('encerrado');
  });

  it('o Worker de verdade só nasce ao criar o gerador, e aqui nos testes ele nem existe', async () => {
    expect(typeof Worker).toBe('undefined');
    const criados: [string, unknown][] = [];
    vi.stubGlobal(
      'Worker',
      class {
        constructor(url: URL, opcoes: unknown) {
          criados.push([url.pathname.split('/').pop()!, opcoes]);
        }
        postMessage() {}
        terminate() {}
      },
    );
    const { gerador } = geradorControlado();
    criarFabrica({ gerador, armazenamento: null }).encerrar();
    expect(criados).toEqual([]);
    criarFabrica({ armazenamento: null }).encerrar();
    expect(criados).toEqual([['gerador.worker.ts', { type: 'module' }]]);
  });
});

/* ------------------------------------------------------------------ Fábrica */

/** Um gerador que só responde quando o teste manda. */
function geradorControlado() {
  const fila: { pedido: Pedido; ok(m: MesaPronta): void; falha(e: unknown): void }[] = [];
  const gerador: Gerador = {
    gerar: (pedido) => new Promise((ok, falha) => void fila.push({ pedido, ok, falha })),
    encerrar() {
      for (const { falha } of fila.splice(0)) falha(new Error('encerrado'));
    },
  };
  /** Responde o primeiro da fila e espera as promessas andarem. */
  async function responder(erro?: Error) {
    const item = fila.shift()!;
    if (erro) item.falha(erro);
    else item.ok(direto(item.pedido));
    await respirar();
    return item.pedido;
  }
  return { gerador, fila, responder };
}

interface Guardada {
  mesas: Record<string, MesaPronta>;
  dia: MesaPronta | null;
  ultimas: Partial<Record<Tamanho, string>>;
}

function memoria(inicial?: unknown) {
  const dados = new Map<string, string>();
  if (inicial !== undefined) dados.set(CHAVE_DA_RESERVA, typeof inicial === 'string' ? inicial : JSON.stringify(inicial));
  return {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    /** O que está gravado, já lido. */
    reserva: () => JSON.parse(dados.get(CHAVE_DA_RESERVA) ?? 'null') as Guardada,
  };
}

const livre = (formacao: string, nivel: Nivel, semente = 1) => direto({ formacao, nivel, semente });
const tamanhoDe = (id: string) => formacaoPorId(id)!.tamanho;
/** 'curta-medio' no pedido livre; a data no do dia. */
const nomeDo = (p: Pedido) => ('data' in p ? p.data : `${tamanhoDe(p.formacao)}-${p.nivel}`);
const formaDo = (p: Pedido) => ('data' in p ? '' : p.formacao);
const TODAS = TAMANHOS.flatMap((t) => NIVEIS.map((nivel) => `${t}-${nivel}`));

function montar(inicial?: unknown, opcoes: OpcoesDaFabrica = {}) {
  const controle = geradorControlado();
  const armazenamento = memoria(inicial);
  const sorteio = mulberry32(7);
  const fabrica = criarFabrica({ gerador: controle.gerador, armazenamento, hoje: () => HOJE, acaso: () => sorteio() * 2 ** 32, ...opcoes });
  return { ...controle, armazenamento, fabrica };
}

describe('a reserva', () => {
  it('repõe uma por vez: a última pedida, o dia, e o resto das 6; ao reabrir, entrega sem fazer', async () => {
    const { fabrica, fila, responder, armazenamento } = montar();
    fabrica.repor('media', 'medio');
    const ordem: string[] = [];
    while (fila.length) {
      expect(fila).toHaveLength(1);
      ordem.push(nomeDo(await responder()));
    }
    expect(TODAS).toHaveLength(6);
    expect(ordem).toEqual(['media-medio', HOJE, ...TODAS.filter((c) => c !== 'media-medio')]);
    const guardada = armazenamento.reserva();
    expect(Object.keys(guardada.mesas).sort()).toEqual([...TODAS].sort());
    expect(guardada.dia).toEqual(direto({ data: HOJE }));

    const reaberta = montar(guardada);
    reaberta.fabrica.repor();
    expect(reaberta.fila).toHaveLength(0);
    expect(await reaberta.fabrica.pedir('curta', 'dificil')).toEqual(guardada.mesas['curta-dificil']);
    expect(await reaberta.fabrica.pedirDoDia(HOJE)).toEqual(guardada.dia);
    expect(reaberta.fila.map((f) => nomeDo(f.pedido))).toEqual(['curta-dificil']);
  });

  it('a mesma mesa não sai duas vezes, nem com dois pedidos durante a reposição', async () => {
    const guardada = livre('curta-pipa', 'facil');
    const { fabrica, fila, responder } = montar({ mesas: { 'curta-facil': guardada } });
    expect(await fabrica.pedir('curta', 'facil')).toEqual(guardada);
    const a = fabrica.pedir('curta', 'facil');
    expect(fila).toHaveLength(1); // aproveita a reposição que já começou
    const b = fabrica.pedir('curta', 'facil');
    expect(fila).toHaveLength(2);
    await responder();
    await responder();
    expect((await a).semente).not.toBe((await b).semente);
  });

  it('descarta a de outra versão, a estragada e a que está na vaga errada', async () => {
    const boa = livre('curta-pipa', 'facil');
    const media = livre('media-ilha', 'dificil');
    const dia = direto({ data: HOJE });
    const com = (faces: (f: number[]) => unknown[]) => ({ ...boa, faces: faces([...boa.faces]) });
    const ruins: unknown[] = [
      { ...boa, algoritmo: ALGORITMO + 1 },
      { ...boa, algoritmo: undefined },
      { ...boa, formacao: 'tartaruga' },
      { ...boa, formacao: 'curta-laco' }, // 50 peças, e a mesa tem 48
      { ...boa, nivel: 'medio' },
      { ...boa, nivel: 'impossivel' },
      { ...boa, semente: -1 },
      { ...boa, semente: 1.5 },
      { ...boa, faces: 'x' },
      com((f) => f.slice(2)),
      com(([, ...resto]) => [36, ...resto]),
      com(([, ...resto]) => [null, ...resto]),
      com((f) => f.map((d) => (d === f[0] ? 36 : d))),
      com((f) => f.map((d) => (d === f[0] ? -1 : d))),
      com((f) => f.map((d) => (d === f[0] ? String(d) : d))),
      com(([, b, ...resto]) => [b, b, ...resto]), // três de um, um de outro
      media,
      dia,
      null,
      7,
    ];
    for (const ruim of ruins) {
      const { fabrica, fila } = montar({ mesas: { 'curta-facil': ruim }, dia: null, ultimas: {} });
      void fabrica.pedir('curta', 'facil');
      expect(fila, JSON.stringify(ruim)?.slice(0, 80)).toHaveLength(1);
    }
    const { fabrica, fila } = montar({ mesas: { 'curta-facil': boa } });
    expect(await fabrica.pedir('curta', 'facil')).toEqual(boa);
    expect(fila).toHaveLength(1); // só a reposição

    const outroNivel = NIVEIS.find((n) => n !== dia.nivel)!;
    const outraFormacao = { ...livre('curta-janela', dia.nivel), semente: dia.semente, data: HOJE };
    expect(dia.formacao).not.toBe(outraFormacao.formacao);
    const diasRuins = [{ ...dia, algoritmo: 2 }, { ...dia, semente: 1 }, { ...dia, data: AMANHA }, { ...dia, data: '2026-02-30' }];
    for (const ruim of [...diasRuins, { ...dia, nivel: outroNivel }, outraFormacao, boa, 4]) {
      const outra = montar({ mesas: {}, dia: ruim, ultimas: {} });
      void outra.fabrica.pedirDoDia(HOJE);
      expect(outra.fila).toHaveLength(1);
    }
  });

  it('com versão nova publicada para mais tarde, a livre velha sai e a do dia, na versão da data dela, fica', async () => {
    const guardada = { mesas: { 'curta-facil': livre('curta-pipa', 'facil') }, dia: direto({ data: HOJE }), ultimas: {} };
    vi.resetModules();
    vi.doMock('./motor/niveis', async (original) => {
      const niveis = await original<typeof import('./motor/niveis')>();
      return { ...niveis, ALGORITMO: 2, regrasDaVersao: () => niveis.VERSOES[0] };
    });
    try {
      const { criarFabrica: criarComVersaoNova } = await import('./fabrica');
      const { gerador, fila } = geradorControlado();
      const fabrica = criarComVersaoNova({ gerador, armazenamento: memoria(guardada), hoje: () => HOJE });
      expect(await fabrica.pedirDoDia(HOJE)).toEqual(guardada.dia);
      expect(fila).toHaveLength(0);
      void fabrica.pedir('curta', 'facil');
      expect(fila).toHaveLength(1);
    } finally {
      vi.doUnmock('./motor/niveis');
      vi.resetModules();
    }
  });

  it('texto que não é uma reserva começa do zero', () => {
    for (const texto of ['{quebrado', '3', '"x"', 'null', '[]', JSON.stringify({ mesas: null, dia: 4, ultimas: 'x' })]) {
      const { fabrica, fila } = montar(texto);
      fabrica.repor();
      expect(fila.map((f) => nomeDo(f.pedido))).toEqual(['curta-facil']);
    }
  });

  it('armazenamento bloqueado: a reserva vive só enquanto o jogo está aberto', async () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    const { fabrica, fila, responder } = montar(undefined, { armazenamento: { getItem: bloqueado, setItem: bloqueado } });
    fabrica.repor('curta', 'medio');
    const feita = await responder();
    fila.length = 0;
    expect(await fabrica.pedir('curta', 'medio')).toEqual(direto(feita));
  });
});

describe('duas abas', () => {
  /** Duas fábricas sobre o mesmo armazenamento, com a reserva de Curta e Fácil e a do dia já prontas. */
  function duas() {
    const armazenamento = memoria({ mesas: { 'curta-facil': livre('curta-pipa', 'facil') }, dia: direto({ data: HOJE }) });
    const aba = (semente: number) => {
      const sorteio = mulberry32(semente);
      return montar(undefined, { armazenamento, acaso: () => sorteio() * 2 ** 32 });
    };
    return { a: aba(1), b: aba(2), armazenamento };
  }

  it('a mesa que uma já entregou não sai na outra, nem a mesma formação em seguida', async () => {
    const { a, b } = duas();
    const primeira = await a.fabrica.pedir('curta', 'facil');
    const pedido = b.fabrica.pedir('curta', 'facil');
    expect(b.fila).toHaveLength(1);
    await b.responder();
    expect((await pedido).formacao).not.toBe(primeira.formacao);
  });

  it('gravar numa aba não traz de volta a mesa entregue na outra, nem apaga a que ela repôs', async () => {
    const { a, b, armazenamento } = duas();
    const entregue = await a.fabrica.pedir('curta', 'facil');
    void b.fabrica.pedir('media', 'medio');
    await b.responder();
    expect(armazenamento.reserva().mesas['curta-facil']).toBeUndefined();
    const reposta = direto(await a.responder());
    await b.responder();
    expect(armazenamento.reserva().mesas['curta-facil']).toEqual(reposta);
    expect(reposta.semente).not.toBe(entregue.semente);
    expect(armazenamento.reserva().ultimas).toMatchObject({ curta: entregue.formacao });
  });

  it('sem espaço para gravar, o guardado velho não volta a valer', async () => {
    const guardada = memoria({ mesas: { 'curta-facil': livre('curta-pipa', 'facil') } });
    const cheio = () => {
      throw new Error('cheio');
    };
    const { fabrica, responder } = montar(undefined, { armazenamento: { getItem: guardada.getItem, setItem: cheio } });
    const primeira = await fabrica.pedir('curta', 'facil');
    const reposta = direto(await responder());
    expect(await fabrica.pedir('curta', 'facil')).toEqual(reposta);
    expect(reposta.semente).not.toBe(primeira.semente);
  });
});

describe('sem repetir a formação', () => {
  it('300 mesas seguidas, trocando de nível e de tamanho, nunca repetem a última do tamanho', async () => {
    const acaso = mulberry32(99);
    // O gerador responde na hora e não faz a mesa: aqui só importa a formação.
    const feitas = new Map<string, readonly number[]>();
    const gerador: Gerador = {
      async gerar(p) {
        if ('data' in p) return direto(p);
        const faces = feitas.get(p.formacao) ?? livre(p.formacao, 'facil').faces;
        feitas.set(p.formacao, faces);
        return { ...p, faces, algoritmo: ALGORITMO };
      },
      encerrar: () => undefined,
    };
    let armazenamento = memoria();
    let fabrica = criarFabrica({ gerador, armazenamento, hoje: () => HOJE, acaso: () => acaso() * 2 ** 32 });
    const ultima: Partial<Record<Tamanho, string>> = {};
    const vistas = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const tamanho = TAMANHOS[Math.floor(acaso() * 2)];
      const { formacao } = await fabrica.pedir(tamanho, NIVEIS[Math.floor(acaso() * 3)]);
      expect(tamanhoDe(formacao)).toBe(tamanho);
      expect(formacao).not.toBe(ultima[tamanho]);
      ultima[tamanho] = formacao;
      vistas.add(formacao);
      if (i % 10 === 0) await respirar();
      // Fechar e abrir não faz esquecer.
      if (i % 50 === 0) {
        armazenamento = memoria(armazenamento.reserva());
        fabrica = criarFabrica({ gerador, armazenamento, hoje: () => HOJE, acaso: () => acaso() * 2 ** 32 });
      }
    }
    expect(vistas.size).toBe(8);
  });

  it('a guardada igual à última fica para depois, e outra é feita na hora', async () => {
    const pipa = livre('curta-pipa', 'facil');
    const { fabrica, responder, armazenamento } = montar({ mesas: { 'curta-facil': pipa }, ultimas: { curta: 'curta-pipa' } });
    const pedido = fabrica.pedir('curta', 'facil');
    await responder();
    expect((await pedido).formacao).not.toBe('curta-pipa');
    expect(armazenamento.reserva().mesas['curta-facil']).toEqual(pipa);
    expect(await fabrica.pedir('curta', 'facil')).toEqual(pipa);
  });

  it('o desafio também conta: a reposição e a mesa livre seguintes vêm com outra', async () => {
    const dias = Array.from({ length: 31 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`);
    // O primeiro dia de cada formação.
    const datas = dias.filter((d, i) => dias.findIndex((x) => sorteioDoDia(x).formacao === sorteioDoDia(d).formacao) === i);
    expect(datas).toHaveLength(8);
    for (const data of datas) {
      const { formacao, nivel } = sorteioDoDia(data);
      const { fabrica, fila, responder } = montar(undefined, { hoje: () => data });
      const { tamanho } = formacao;
      const dia = fabrica.pedirDoDia(data);
      // Prepara a última pedida antes de a mesa do dia sair.
      fabrica.repor(tamanho, nivel);
      await responder();
      expect((await dia).formacao).toBe(formacao.id);
      expect(nomeDo(fila[0].pedido)).toBe(`${tamanho}-${nivel}`);
      expect(formaDo(fila[0].pedido)).not.toBe(formacao.id);
    }
  });
});

describe('o desafio do dia', () => {
  const cheia = () => ({ mesas: { 'curta-facil': livre('curta-pipa', 'facil') } });

  it('um dia passado é feito na hora e não mexe na reserva de hoje', async () => {
    const dia = direto({ data: HOJE });
    const { fabrica, fila, responder, armazenamento } = montar({ ...cheia(), dia });
    const passado = fabrica.pedirDoDia('2026-12-24');
    await responder();
    expect(await passado).toEqual(direto({ data: '2026-12-24' }));
    expect(nomeDo(fila[0].pedido)).toBe('curta-medio'); // a reposição segue sem pedir hoje de novo
    await responder();
    expect(armazenamento.reserva().dia).toEqual(dia);
    expect(await fabrica.pedirDoDia(HOJE)).toEqual(dia);
  });

  it('pedidos da mesma data esperam a mesma busca, inclusive a da reposição', async () => {
    const { fabrica, fila, responder } = montar(cheia());
    fabrica.repor();
    const pedidos = [fabrica.pedirDoDia(HOJE), fabrica.pedirDoDia(HOJE)];
    expect(fila).toHaveLength(1);
    await responder();
    expect(await Promise.all(pedidos)).toEqual([direto({ data: HOJE }), direto({ data: HOJE })]);
  });

  it('a virada do dia: repor() troca a mesa de ontem, e a que virou no meio não fica no lugar da de hoje', async () => {
    let hoje = HOJE;
    const { fabrica, responder, fila, armazenamento } = montar(cheia(), { hoje: () => hoje });
    fabrica.repor();
    hoje = AMANHA;
    await responder();
    expect(armazenamento.reserva()?.dia?.data).not.toBe(HOJE);
    expect(nomeDo(fila[0].pedido)).toBe(AMANHA);
    while (fila.length) await responder();
    expect(armazenamento.reserva().dia?.data).toBe(AMANHA);

    hoje = '2026-12-27';
    fabrica.repor();
    expect(fila.map((f) => nomeDo(f.pedido))).toEqual(['2026-12-27']);
  });

  it('data que não existe é recusada', async () => {
    const { fabrica, fila } = montar();
    await expect(fabrica.pedirDoDia('2026-02-30')).rejects.toThrow('Data inválida.');
    expect(fila).toHaveLength(0);
  });
});

describe('erros e cancelamento', () => {
  const vazadas: unknown[] = [];
  const processo = (globalThis as unknown as { process: { on(e: string, f: (x: unknown) => void): void; off(e: string, f: (x: unknown) => void): void } }).process;
  const anotar = (erro: unknown) => void vazadas.push(erro);
  afterEach(() => processo.off('unhandledRejection', anotar));

  it('a mesa cancelada vai para a reserva, sem contar como entregue', async () => {
    const { fabrica, fila, responder, armazenamento } = montar();
    const desistencia = new AbortController();
    const pedido = fabrica.pedir('media', 'facil', desistencia.signal);
    desistencia.abort();
    const feita = direto(await responder());
    await expect(pedido).rejects.toThrow('cancelado');
    expect(armazenamento.reserva().mesas['media-facil']).toEqual(feita);
    expect(armazenamento.reserva().ultimas).toEqual({});
    expect(nomeDo(fila[0].pedido)).toBe(HOJE); // a reposição segue
    expect(await fabrica.pedir('media', 'facil')).toEqual(feita);
  });

  it('pedir, cancelar e pedir de novo, muitas vezes, espera sempre a mesma busca', async () => {
    const { fabrica, fila, responder } = montar();
    for (let i = 0; i < 10; i++) {
      const desistencia = new AbortController();
      void fabrica.pedir('media', 'dificil', desistencia.signal);
      desistencia.abort();
    }
    const valendo = fabrica.pedir('media', 'dificil', new AbortController().signal);
    expect(fila).toHaveLength(1);
    const feita = direto(await responder());
    expect(await valendo).toEqual(feita);
  });

  it('desafio cancelado: quem pede depois recebe a mesma mesa', async () => {
    const { fabrica, fila, responder } = montar();
    const desistencia = new AbortController();
    const cancelado = fabrica.pedirDoDia('2026-12-23', desistencia.signal);
    desistencia.abort();
    const outro = fabrica.pedirDoDia('2026-12-23');
    expect(fila).toHaveLength(1);
    await responder();
    await expect(cancelado).rejects.toThrow('cancelado');
    expect((await outro).data).toBe('2026-12-23');
  });

  it('sair com pedidos que ninguém mais espera não deixa erro solto', async () => {
    processo.on('unhandledRejection', anotar);
    const { fabrica, fila } = montar();
    fabrica.repor('curta', 'facil');
    void fabrica.pedir('curta', 'facil');
    void fabrica.pedir('media', 'facil');
    void fabrica.pedirDoDia(HOJE);
    void fabrica.pedirDoDia('nada');
    expect(fila).toHaveLength(3);
    fabrica.encerrar();
    await respirar(20);
    expect(vazadas).toEqual([]);
    fabrica.repor();
    expect(fila).toHaveLength(0);
  });

  it('quem espera recebe o erro, e o próximo pedido tenta de novo', async () => {
    const { fabrica, fila, responder } = montar();
    const pedido = fabrica.pedir('curta', 'facil');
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
});
