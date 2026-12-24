import { afterEach, describe, expect, it, vi } from 'vitest';
import { dataLocal } from '../../core/data';
import { DESENHOS } from './desenhos';
import { mulberry32 } from './motor/aleatorio';
import {
  CHAVE_DA_HISTORIA, FOLHETOS_LIVRES, IDS_GUARDADOS, folhetoDe, historiaVazia, interpretarHistoria, lerHistoria, registrarFim, somar,
  type Folheto, type Historia,
} from './historia';
import { LONGO, PESADO } from './provas/longo';
import { T0, agir, copia, jogarPelaSaida, mesaPronta, travada } from './provas/partida';
import { carimbosDe, novaPartida, type EstadoDoMahjong } from './regras';

const MESA = mesaPronta('curta-pipa', 'medio', 7);
let conta = 0;

/** Uma mesa limpa em `tempo` ms. */
function limpa(tempo: number, { data, dica = false }: { data?: string; dica?: boolean } = {}): EstadoDoMahjong & { fim: { em: number; tempo: number } } {
  const inicio = T0 + ++conta;
  let e = novaPartida({ ...MESA, data }, data ? 'diario' : 'livre', inicio);
  if (dica) e = agir(e, { tipo: 'dica' }, inicio);
  e = jogarPelaSaida(e, Infinity, inicio + tempo);
  return { ...e, fim: e.fim! };
}
const juntar = (h: Historia, ...partidas: ReturnType<typeof limpa>[]) => partidas.reduce((x, e) => somar(x, folhetoDe(e), e.ajudada), h);

/** Um aparelho de mentira. `cheio`: a gravação falha. */
function aparelho() {
  const dados = new Map<string, string>();
  const estado = { dados, cheio: false };
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (estado.cheio) throw new Error('cheio');
      dados.set(k, v);
    },
  });
  return estado;
}

afterEach(() => vi.unstubAllGlobals());

describe('o folheto', () => {
  it('guarda os desenhos na ordem em que saíram, pelo id', () => {
    const e = limpa(50_000);
    const f = folhetoDe(e);
    expect(f).toMatchObject({ id: e.id, origem: 'livre', data: null, em: e.fim.em, formacao: 'curta-pipa', tamanho: 'curta', nivel: 'medio', tempo: 50_000, dicas: 0, rearranjos: 0 });
    expect(f.desenhos).toEqual(carimbosDe(e).map((d) => DESENHOS[d].id));
    expect(f.desenhos).toHaveLength(24);
  });

  it('junta os desenhos de antes e de depois do rearranjo', () => {
    const presa = travada();
    const e = jogarPelaSaida(agir(presa, { tipo: 'rearranjar', semente: 1 }));
    const f = folhetoDe({ ...e, fim: e.fim! });
    expect(f.rearranjos).toBe(1);
    expect(f.desenhos.slice(0, carimbosDe(presa).length)).toEqual(carimbosDe(presa).map((d) => DESENHOS[d].id));
    expect(f.desenhos).toHaveLength(presa.trechos[0].faces.length / 2);
  });
});

describe('somar', () => {
  it('conta as limpas; o melhor tempo é só sem ajuda', () => {
    const h = juntar(historiaVazia(), limpa(50_000), limpa(10_000, { dica: true }), limpa(40_000), limpa(60_000));
    expect(h.marcas.curta.medio).toEqual({ limpas: 4, melhor: 40_000 });
    expect(h.marcas.media.medio).toEqual({ limpas: 0, melhor: null });
  });

  it('a ajuda de antes de recomeçar também tira o melhor tempo', () => {
    const comeco = agir(jogarPelaSaida(novaPartida(MESA, 'livre', T0), 1), { tipo: 'dica' });
    const e = jogarPelaSaida(agir(comeco, { tipo: 'recomecar' }), Infinity, T0 + 1000);
    expect(e.dicas).toBe(0);
    expect(juntar(historiaVazia(), { ...e, fim: e.fim! }).marcas.curta.medio).toEqual({ limpas: 1, melhor: null });
  });

  it('a mesma partida nunca conta duas vezes', () => {
    for (const e of [limpa(1000), limpa(1000, { data: '2026-12-25' })]) {
      const h = juntar(historiaVazia(), e);
      expect(juntar(h, e)).toBe(h);
    }
  });

  it('o primeiro folheto de um dia fica, mesmo depois de o id sair da lista', () => {
    const primeira = limpa(50_000, { data: '2026-12-25', dica: true });
    let h = juntar(historiaVazia(), primeira);
    for (let i = 0; i < IDS_GUARDADOS + 5; i++) h = juntar(h, limpa(60_000));
    expect(h.contadas).toHaveLength(IDS_GUARDADOS);
    expect(juntar(h, limpa(1000, { data: '2026-12-25' }))).toBe(h);
    expect(h.dias['2026-12-25']).toEqual(folhetoDe(primeira));
  });

  it('folheto do dia que se estragou pode ser refeito, sem contar de novo', () => {
    const h = juntar(historiaVazia(), limpa(50_000, { data: '2026-12-25' }));
    const refeita = juntar({ ...h, dias: {} }, limpa(40_000, { data: '2026-12-25' }));
    expect(refeita.dias['2026-12-25'].tempo).toBe(40_000);
    expect(refeita.marcas).toEqual(h.marcas);
  });

  it(`do jogo livre ficam os ${FOLHETOS_LIVRES} últimos, do mais novo para o mais antigo`, () => {
    const todas = Array.from({ length: FOLHETOS_LIVRES + 3 }, () => limpa(1000));
    const h = juntar(historiaVazia(), ...todas);
    expect(h.livres.map((f) => f.id)).toEqual(todas.reverse().slice(0, FOLHETOS_LIVRES).map((e) => e.id));
    expect(h.dias).toEqual({});
  });
});

describe('guardar', () => {
  it('grava numa chave só e lê igual; partida em andamento não mexe em nada', () => {
    const { dados } = aparelho();
    expect(registrarFim(novaPartida(MESA, 'livre', T0))).toEqual({ historia: historiaVazia(), guardou: true });
    expect(dados.size).toBe(0);
    const { historia, guardou } = registrarFim(limpa(1000));
    expect(guardou).toBe(true);
    expect([...dados.keys()]).toEqual([CHAVE_DA_HISTORIA]);
    expect(lerHistoria()).toEqual(historia);
    expect(historia.livres).toHaveLength(1);
  });

  it('duas abas: a mesma partida conta uma vez, e partidas diferentes não se apagam', async () => {
    aparelho();
    vi.resetModules();
    const outraAba = await import('./historia'); // memória própria, mesmo aparelho
    const mesma = limpa(5000);
    const minha = limpa(4000);
    const dela = limpa(3000, { data: '2026-12-25' });
    lerHistoria();
    outraAba.lerHistoria();
    for (const [aba, e] of [[registrarFim, mesma], [outraAba.registrarFim, mesma], [outraAba.registrarFim, dela], [registrarFim, minha], [registrarFim, dela]] as const) aba(e);
    for (const h of [lerHistoria(), outraAba.lerHistoria()]) {
      expect(h.marcas.curta.medio).toEqual({ limpas: 3, melhor: 3000 });
      expect(h.livres.map((f) => f.id)).toEqual([minha.id, mesma.id]);
      expect(Object.keys(h.dias)).toEqual(['2026-12-25']);
    }
  });

  it('aparelho cheio: avisa, mostra o folheto assim mesmo e guarda na próxima vez', () => {
    const a = aparelho();
    a.cheio = true;
    const [uma, outra, ultima] = [limpa(3000), limpa(2000), limpa(4000)];
    expect(registrarFim(uma).guardou).toBe(false);
    expect(registrarFim(uma).historia.livres).toHaveLength(1);
    expect(registrarFim(outra).historia.marcas.curta.medio).toEqual({ limpas: 2, melhor: 2000 });
    expect(lerHistoria().livres).toHaveLength(2);
    expect(a.dados.size).toBe(0);
    a.cheio = false;
    expect(registrarFim(ultima).guardou).toBe(true);
    expect(interpretarHistoria(a.dados.get(CHAVE_DA_HISTORIA)!).marcas.curta.medio).toEqual({ limpas: 3, melhor: 2000 });
  });

  it('história de um app mais novo não é trocada por uma desta versão', () => {
    const { dados } = aparelho();
    const nova = JSON.stringify({ ...historiaVazia(), v: 2, novidade: 1 });
    dados.set(CHAVE_DA_HISTORIA, nova);
    const { historia, guardou } = registrarFim(limpa(1000));
    expect(guardou).toBe(false);
    expect(historia.livres).toHaveLength(1);
    expect(dados.get(CHAVE_DA_HISTORIA)).toBe(nova);
    dados.clear();
    registrarFim(novaPartida(MESA, 'livre', T0)); // leva o que ficou por guardar
  });

  it('armazenamento bloqueado não quebra', () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    vi.stubGlobal('localStorage', { getItem: bloqueado, setItem: bloqueado });
    expect(registrarFim(limpa(1000))).toMatchObject({ guardou: false, historia: { marcas: { curta: { medio: { limpas: 1 } } } } });
    aparelho();
    registrarFim(novaPartida(MESA, 'livre', T0)); // leva o que ficou por guardar
  });
});

describe('ler', () => {
  const cheia = () => juntar(historiaVazia(), limpa(50_000), limpa(30_000, { data: '2026-12-25' }), limpa(20_000, { data: '2026-12-26', dica: true }));

  it('texto estragado ou de outra versão começa do zero', () => {
    for (const texto of [null, '', '{', '3', '[]', '{"v":2}', '{"v":1,"marcas":3,"dias":[1],"livres":{},"contadas":"x"}']) {
      expect(interpretarHistoria(texto)).toEqual(historiaVazia());
    }
  });

  it('joga fora só o que está estragado', () => {
    const h = cheia();
    const bom = h.dias['2026-12-25'];
    const ruins: Partial<Record<keyof Folheto, unknown>>[] = [
      { data: '2026-12-26' }, { origem: 'livre' }, { id: '' }, { formacao: 3 }, { tamanho: 'longa' }, { nivel: 1 }, { desenhos: [] },
      { desenhos: ['galo', 3] }, { desenhos: 'galo' }, { em: 1e300 }, { tempo: null }, { tempo: -1 }, { dicas: 1.5 }, { rearranjos: undefined },
    ];
    for (const ruim of ruins) {
      const texto = JSON.stringify({ ...h, dias: { ...h.dias, '2026-12-25': { ...bom, ...ruim } } });
      expect(interpretarHistoria(texto), JSON.stringify(ruim)).toEqual({ ...h, dias: { '2026-12-26': h.dias['2026-12-26'] } });
    }
    const texto = JSON.stringify({ ...h, dias: { ...h.dias, '2026-02-30': { ...bom, data: '2026-02-30' } }, livres: [null, ...h.livres, bom], contadas: [...h.contadas, 7] });
    expect(interpretarHistoria(texto)).toEqual(h);
    expect(interpretarHistoria(JSON.stringify({ ...h, marcas: { curta: { medio: { limpas: 2, melhor: 'x' } } } })).marcas.curta.medio).toEqual({ limpas: 2, melhor: null });
  });

  it('data no futuro, desenho e formação desconhecidos continuam guardados', () => {
    const h = cheia();
    const estranho = { ...h.dias['2026-12-25'], id: 'd:2099-01-01', data: '2099-01-01', formacao: 'longa-serra', desenhos: ['galo', 'desenho-novo'] };
    const lida = interpretarHistoria(JSON.stringify({ ...h, dias: { ...h.dias, '2099-01-01': estranho } }));
    expect(lida.dias['2099-01-01']).toEqual(estranho);
    expect(juntar(lida, limpa(1)).dias['2099-01-01']).toEqual(estranho);
  });

  it('cabem anos de desafios', () => {
    const modelo = cheia().dias['2026-12-25'];
    const dias: Record<string, Folheto> = {};
    for (let i = 0; i < 2000; i++) {
      const data = dataLocal(new Date(2026, 11, 23 + i));
      dias[data] = { ...modelo, id: `d:${data}`, data };
    }
    const texto = JSON.stringify({ ...historiaVazia(), dias });
    expect(Object.keys(interpretarHistoria(texto).dias)).toHaveLength(2000);
    expect(texto.length).toBeLessThan(1_000_000); // o aparelho guarda uns 5 milhões de letras
  });

  it('estragada ao acaso: nunca lança erro, e o que sobra continua funcionando', PESADO, () => {
    const s = mulberry32(5);
    const base = cheia();
    const lixo = [null, true, -1, 1.5, 1e300, '', 'x', [], {}, [null], { curta: null }];
    const nova = limpa(1);
    for (let k = 0; k < (LONGO ? 100_000 : 3000); k++) {
      const h = copia(base);
      let dono = h as unknown as Record<string, unknown>;
      let chave = '';
      do {
        if (chave) dono = dono[chave] as Record<string, unknown>;
        chave = Object.keys(dono)[Math.floor(s() * Object.keys(dono).length)];
      } while (typeof dono[chave] === 'object' && dono[chave] !== null && Object.keys(dono[chave] as object).length && s() < 0.8);
      dono[chave] = lixo[Math.floor(s() * lixo.length)];
      const lida = interpretarHistoria(JSON.stringify(h));
      expect(interpretarHistoria(JSON.stringify(lida))).toEqual(lida);
      const depois = juntar(lida, nova);
      expect(depois.livres[0]).toEqual(folhetoDe(nova));
      expect(Number.isInteger(depois.marcas.curta.medio.limpas)).toBe(true);
    }
  });
});
