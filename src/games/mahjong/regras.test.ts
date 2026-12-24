import { describe, expect, it } from 'vitest';
import { criarPartidaLocal } from '../../core/partida-local';
import { mulberry32, type Sorteio } from './motor/aleatorio';
import { ateOndeDava, rearranjar } from './motor/saida';
import { LONGO, PESADO } from './provas/longo';
import { livrePelaRegra, reproduzir } from './provas/mesa';
import { T0, agir, copia, jogarAoAcaso, jogarPelaSaida, mesaPronta, paresDe, partidaAoAcaso, travada } from './provas/partida';
import {
  antesDeComecar, carimbosDe, compararComFora, deVersaoNova, formatarTempo, guardarPartida, lerSave, mesaDe, novaPartida, parDaDica, paresQueFaltam, pausarAoAbrir,
  podeDesfazer, regrasDoMahjong, resumoDoSave, saidaDe, tempoDe, tirarPartida, type EstadoDoMahjong, type SaveDoMahjong,
} from './regras';

const MESA = mesaPronta('curta-janela', 'medio', 7);
const nova = (agora = T0) => novaPartida(MESA, 'livre', agora);
const diaria = (data = '2026-12-25') => novaPartida({ ...MESA, data }, 'diario', T0);
const lido = (e: EstadoDoMahjong) => lerSave(copia(guardarPartida(null, e, T0))).save?.[e.origem];
/** O que se vê na mesa, sem o relógio. */
const vista = (e: EstadoDoMahjong) => ({ faces: [...mesaDe(e).faces], resta: [...mesaDe(e).resta], carimbos: carimbosDe(e) });

describe('novaPartida', () => {
  it('começa com a mesa cheia e o relógio correndo', () => {
    const e = nova();
    expect(paresQueFaltam(e)).toBe(24);
    expect(mesaDe(e).formacao.nome).toBe('Janela');
    expect(tempoDe(e, T0 + 5000)).toBe(5000);
    expect(e).toMatchObject({ origem: 'livre', data: null, recomeco: null, dicas: 0, rearranjos: 0, ajudada: false, fim: null });
  });

  it('a do dia tem id pela data; duas livres da mesma semente têm ids diferentes', () => {
    expect(diaria()).toMatchObject({ id: 'd:2026-12-25', data: '2026-12-25' });
    expect(nova(T0).id).not.toBe(nova(T0 + 1).id);
  });

  it('recusa mesa estragada e dia sem data', () => {
    const { faces } = MESA;
    const ruins = [{ formacao: 'x' }, { faces: faces.slice(1) }, { faces: faces.map((d, i) => (i ? d : 36)) }, { faces: faces.map((d, i) => (i ? d : (d + 1) % 36)) }];
    for (const ruim of ruins) expect(() => novaPartida({ ...MESA, ...ruim }, 'livre', T0)).toThrow('Mesa inválida.');
    for (const data of [undefined, '2026-02-30']) expect(() => novaPartida({ ...MESA, data }, 'diario', T0)).toThrow();
  });
});

describe('tirar', () => {
  it('só um par igual, com as duas livres', () => {
    const e = nova();
    const { formacao, faces, resta } = mesaDe(e);
    let aceitos = 0;
    for (let a = 0; a < formacao.n; a++) {
      for (let b = 0; b < formacao.n; b++) {
        const vale = a !== b && faces[a] === faces[b] && livrePelaRegra(formacao, resta, a) && livrePelaRegra(formacao, resta, b);
        if (vale) {
          aceitos++;
          expect(paresQueFaltam(agir(e, { tipo: 'tirar', a, b }))).toBe(23);
        } else expect(() => agir(e, { tipo: 'tirar', a, b })).toThrow('Esse par não dá.');
      }
    }
    expect(aceitos).toBeGreaterThan(0);
    expect(() => agir(e, { tipo: 'tirar', a: 500, b: 501 })).toThrow('Esse par não dá.');
  });

  it('o último par termina a partida, para o relógio e nada mais muda', () => {
    const e = jogarPelaSaida(nova(), Infinity, T0 + 30_000);
    expect(e.fim).toEqual({ em: T0 + 30_000, tempo: 30_000 });
    expect(tempoDe(e, T0 + 999_000)).toBe(30_000);
    expect(carimbosDe(e)).toHaveLength(24);
    for (const acao of [{ tipo: 'tirar', a: 0, b: 1 }, { tipo: 'desfazer' }, { tipo: 'rearranjar', semente: 1 }, { tipo: 'recomecar' }, { tipo: 'dica' }, { tipo: 'continuar' }] as const) {
      expect(() => agir(e, acao), acao.tipo).toThrow('A partida acabou.');
    }
    expect(agir(e, { tipo: 'pausar' })).toBe(e);
  });
});

describe('desfazer', () => {
  it('uma por uma, ou várias de uma vez dentro do trecho', () => {
    const e = jogarPelaSaida(nova(), 6);
    expect(vista(agir(e, { tipo: 'desfazer', quantas: 4 }))).toEqual(vista(jogarPelaSaida(nova(), 2)));
    expect(vista(agir(e, { tipo: 'desfazer', quantas: 6 }))).toEqual(vista(nova()));
    expect(() => agir(e, { tipo: 'desfazer', quantas: 7 })).toThrow('Nada para desfazer.');
    expect(podeDesfazer(e)).toBe(true);
    expect(podeDesfazer(nova())).toBe(false);
    expect(() => agir(nova(), { tipo: 'desfazer' })).toThrow('Nada para desfazer.');
  });

  it('desfaz também um rearranjo, que continua contado; "voltar N" não o atravessa', () => {
    const presa = travada();
    const arrumada = agir(presa, { tipo: 'rearranjar', semente: 5 });
    expect(() => agir(arrumada, { tipo: 'desfazer', quantas: 2 })).toThrow('Nada para desfazer.');
    const volta = agir(arrumada, { tipo: 'desfazer' });
    expect(vista(volta)).toEqual(vista(presa));
    expect(volta).toMatchObject({ rearranjos: 1, ajudada: true });
    expect(saidaDe(volta).travou).toBe(true);
  });
});

describe('rearranjar', () => {
  it('só com a mesa travada', () => {
    expect(() => agir(nova(), { tipo: 'rearranjar', semente: 1 })).toThrow('Ainda há par livre.');
  });

  it('sempre dá uma mesa com saída, com os mesmos desenhos, e a mesma semente dá a mesma mesa', () => {
    for (let s = 1; s <= 30; s++) {
      const presa = travada(s);
      const e = agir(presa, { tipo: 'rearranjar', semente: s });
      expect(saidaDe(e)).toMatchObject({ tem: true, voltar: 0, travou: false });
      const naMesa = (x: EstadoDoMahjong) => mesaDe(x).faces.filter((_, i) => mesaDe(x).resta[i]).sort((a, b) => a - b);
      expect(naMesa(e)).toEqual(naMesa(presa));
      expect(agir(presa, { tipo: 'rearranjar', semente: s })).toEqual(e);
      const fim = jogarPelaSaida(e);
      expect(fim.fim).not.toBeNull();
      // O folheto junta os trechos: um carimbo por par da formação inteira.
      expect(carimbosDe(fim)).toHaveLength(mesaDe(fim).formacao.n / 2);
    }
  });
});

describe('recomeçar', () => {
  const comDica = () => agir(jogarPelaSaida(nova(), 5), { tipo: 'dica' });

  it('volta à mesma mesa, com tempo, dicas e rearranjos em zero; Desfazer devolve tudo', () => {
    const e = comDica();
    const limpa = agir(e, { tipo: 'recomecar' }, T0 + 20_000);
    expect(vista(limpa)).toEqual(vista(nova()));
    expect(limpa).toMatchObject({ dicas: 0, rearranjos: 0, ajudada: true });
    expect(tempoDe(limpa, T0 + 21_000)).toBe(1000);
    const volta = agir(limpa, { tipo: 'desfazer' }, T0 + 21_000);
    expect(vista(volta)).toEqual(vista(e));
    expect(volta).toMatchObject({ dicas: 1, recomeco: null });
    expect(tempoDe(volta, T0 + 22_000)).toBe(22_000);
  });

  it('depois de um rearranjo, volta à mesa do começo', () => {
    const presa = travada();
    const arrumada = agir(agir(presa, { tipo: 'rearranjar', semente: 3 }), { tipo: 'recomecar' });
    expect(arrumada.trechos).toHaveLength(1);
    expect(mesaDe(arrumada).faces).toEqual(presa.trechos[0].faces);
    expect(arrumada).toMatchObject({ rearranjos: 0, ajudada: true });
    expect(agir(arrumada, { tipo: 'desfazer' })).toMatchObject({ rearranjos: 1 });
  });

  it('sem nada jogado não faz nada, nem apaga a partida guardada', () => {
    expect(agir(nova(), { tipo: 'recomecar' }).recomeco).toBeNull();
    const limpa = agir(comDica(), { tipo: 'recomecar' });
    expect(agir(limpa, { tipo: 'recomecar' })).toBe(limpa);
  });

  it('a primeira jogada esquece a partida antiga; a dica, não, e ela soma ao desfazer', () => {
    const limpa = agir(comDica(), { tipo: 'recomecar' });
    expect(jogarPelaSaida(limpa, 1).recomeco).toBeNull();
    const pediu = agir(limpa, { tipo: 'dica' });
    expect(pediu.recomeco).not.toBeNull();
    expect(agir(pediu, { tipo: 'desfazer' }).dicas).toBe(2);
  });

  it('depois de jogar de novo, a ajuda de antes continua valendo contra o melhor tempo', () => {
    const e = jogarPelaSaida(agir(comDica(), { tipo: 'recomecar' }));
    expect(e).toMatchObject({ dicas: 0, ajudada: true });
    expect(e.fim).not.toBeNull();
  });
});

describe('a saída e a dica', () => {
  it('com saída, não há o que voltar, e a dica leva até o fim', () => {
    let e = nova();
    while (!e.fim) {
      const saida = saidaDe(e);
      expect(saida).toMatchObject({ tem: true, voltar: 0, travou: false });
      const [a, b] = parDaDica(e, saida)!;
      e = agir(agir(e, { tipo: 'dica' }), { tipo: 'tirar', a, b });
    }
    expect(e.dicas).toBe(24);
    expect(parDaDica(e, saidaDe(e))).toBeNull();
  });

  it('prefere o par da peça escolhida, se ele for bom', () => {
    const e = nova();
    const saida = saidaDe(e);
    const { formacao, resta } = mesaDe(e);
    const boas = saida.ordem.filter((par) => par.every((i) => livrePelaRegra(formacao, resta, i)));
    expect(boas.length).toBeGreaterThan(1);
    for (const par of boas) expect(parDaDica(e, saida, par[1])).toBe(par);
    expect(parDaDica(e, saida, 999)).toBe(boas[0]);
  });

  it('travou: diz quantas voltar, e depois disso há saída', () => {
    for (let s = 1; s <= 20; s++) {
      const e = travada(s);
      const saida = saidaDe(e);
      expect(saida.travou).toBe(true);
      expect(saida.voltar).toBeGreaterThan(0);
      expect(parDaDica(e, saida)).toBeNull();
      expect(() => agir(e, { tipo: 'dica' })).toThrow('Nenhum par livre.');
      const volta = agir(e, { tipo: 'desfazer', quantas: saida.voltar });
      expect(saidaDe(volta)).toMatchObject({ tem: true, voltar: 0 });
      // E não volta demais: uma a menos ainda não tinha saída.
      if (saida.voltar > 1) expect(saidaDe(agir(e, { tipo: 'desfazer', quantas: saida.voltar - 1 })).voltar).toBe(1);
      const { formacao, faces } = mesaDe(e);
      expect(ateOndeDava(formacao, faces, new Uint8Array(formacao.n).fill(1), e.trechos[0].jogadas)).toBe(e.trechos[0].jogadas.length - saida.voltar);
    }
  });

  it('sem saber se há saída, a dica é um par livre qualquer', () => {
    const e = nova();
    const [primeiro, segundo] = paresDe(e);
    expect(parDaDica(e, { tem: null, ordem: [] })).toEqual(primeiro);
    expect(parDaDica(e, { tem: null, ordem: [] }, segundo[1])).toContain(segundo[1]);
  });
});

describe('o relógio', () => {
  it('pausa e continua sem contar o tempo parado', () => {
    let e = agir(nova(), { tipo: 'pausar' }, T0 + 1000);
    expect(tempoDe(e, T0 + 99_000)).toBe(1000);
    expect(agir(e, { tipo: 'pausar' }, T0 + 5000)).toBe(e);
    e = agir(e, { tipo: 'continuar' }, T0 + 50_000);
    expect(agir(e, { tipo: 'continuar' }, T0 + 51_000)).toBe(e);
    expect(tempoDe(e, T0 + 52_000)).toBe(3000);
  });

  it('mexer na mesa com o relógio parado o liga', () => {
    const parada = agir(jogarPelaSaida(nova(), 2), { tipo: 'pausar' }, T0 + 1000);
    const [a, b] = paresDe(parada)[0];
    expect(tempoDe(agir(parada, { tipo: 'tirar', a, b }, T0 + 60_000), T0 + 62_000)).toBe(3000);
    expect(tempoDe(agir(parada, { tipo: 'desfazer' }, T0 + 60_000), T0 + 62_000)).toBe(3000);
    expect(tempoDe(agir(parada, { tipo: 'recomecar' }, T0 + 60_000), T0 + 62_000)).toBe(2000);
    const presa = agir(travada(), { tipo: 'pausar' }, T0 + 1000);
    expect(tempoDe(agir(presa, { tipo: 'rearranjar', semente: 1 }, T0 + 60_000), T0 + 62_000)).toBe(3000);
  });

  it('relógio do aparelho que voltou não tira tempo', () => {
    const e = agir(agir(nova(), { tipo: 'pausar' }, T0 + 4000), { tipo: 'continuar' }, T0 + 5000);
    expect(tempoDe(e, 0)).toBe(4000);
    expect(agir(e, { tipo: 'pausar' }, 0).tempo).toEqual({ acumulado: 4000, desde: null });
  });

  it('relógio que volta no meio da partida só perde o tempo desde a última ação: nada de melhor tempo de 0 s', () => {
    const minuto = 60_000;
    let e = nova();
    const { ordem } = saidaDe(e);
    ordem.forEach(([a, b], k) => (e = agir(e, { tipo: 'tirar', a, b }, T0 + (k + 1) * minuto - (k > 9 ? 60 * minuto : 0))));
    expect(e.fim!.tempo).toBe((ordem.length - 1) * minuto);
  });

  it('formata', () => {
    expect([187_999, 0, 3_727_000, -5].map(formatarTempo)).toEqual(['3:07', '0:00', '1:02:07', '0:00']);
  });
});

describe('em criarPartidaLocal', () => {
  it('joga, salva a cada ação e transforma recusa em aviso', () => {
    const salvos: EstadoDoMahjong[] = [];
    const partida = criarPartidaLocal(regrasDoMahjong, { retomar: nova(), agora: () => T0, aoMudar: (e) => salvos.push(e) });
    const [a, b] = paresDe(nova())[0];
    partida.enviar({ tipo: 'tirar', a, b });
    partida.enviar({ tipo: 'tirar', a, b });
    expect(paresQueFaltam(partida.atual.estado)).toBe(23);
    expect(partida.atual.aviso?.mensagem).toBe('Esse par não dá.');
    expect(salvos).toHaveLength(1);
  });

  it('sem partida aberta, e com ação que não existe, só avisa', () => {
    const partida = criarPartidaLocal(regrasDoMahjong, { agora: () => T0 });
    for (const acao of [{ tipo: 'desfazer' }, { tipo: 'tirar', a: 0, b: 1 }, { tipo: 'pausar' }]) {
      partida.enviar(acao);
      expect(partida.atual.aviso?.mensagem).toBe('Nenhuma partida aberta.');
    }
    const ruins = [
      null, 'dica', [], {}, { tipo: 'voar' }, { tipo: 'tirar', a: '0', b: 1 }, { tipo: 'tirar', a: 0 }, { tipo: 'desfazer', quantas: 0 },
      { tipo: 'desfazer', quantas: 1.5 }, { tipo: 'rearranjar' }, { tipo: 'rearranjar', semente: -1 },
    ];
    for (const acao of ruins) {
      partida.enviar(acao);
      expect(partida.atual.aviso?.mensagem).toMatch(/inválid/);
    }
  });
});

/* ------------------------------------------------------------------ Save */

describe('o save', () => {
  const livreJogada = () => jogarPelaSaida(nova(), 3);

  it('guarda as duas partidas, e só um relógio corre', () => {
    let s = guardarPartida(null, livreJogada(), T0);
    s = guardarPartida(s, diaria(), T0 + 3000);
    expect(s.ativa).toBe('diario');
    expect(s.livre?.tempo).toEqual({ acumulado: 3000, desde: null });
    expect(s.diario?.tempo.desde).toBe(T0);
    expect(resumoDoSave(s)).toBe('Mahjong · Desafio de 25 de dezembro');
    s = guardarPartida(s, livreJogada(), T0 + 4000);
    expect(s.ativa).toBe('livre');
    expect(s.diario?.tempo.desde).toBeNull();
    expect(resumoDoSave(s)).toBe('Mahjong · 24 pares · Médio');
  });

  it('tirar uma partida deixa a outra; a que outra aba começou no lugar dela não se perde', () => {
    const s = guardarPartida(guardarPartida(null, livreJogada(), T0), diaria(), T0);
    const resto = tirarPartida(s, diaria())!;
    expect(resto).toEqual({ v: 1, ativa: 'livre', livre: s.livre });
    expect(tirarPartida(resto, livreJogada())).toBeNull();
    expect(tirarPartida(s, nova(T0 + 9))).toBe(s);
    expect(tirarPartida(resto, diaria())).toBe(resto);
  });

  it('ao reabrir, o relógio para no instante do último save, mesmo com ele estragado', () => {
    const s = guardarPartida(null, nova(), T0);
    expect(pausarAoAbrir(s, T0 + 7000).livre?.tempo).toEqual({ acumulado: 7000, desde: null });
    for (const ruim of [NaN, undefined as unknown as number, T0 - 1]) expect(pausarAoAbrir(s, ruim).livre?.tempo).toEqual({ acumulado: 0, desde: null });
  });

  it('antes de começar outra: retoma o mesmo dia e só pergunta se há o que perder', () => {
    expect(antesDeComecar(null, null)).toBe('comecar');
    const s = guardarPartida(guardarPartida(null, nova(), T0), diaria(), T0);
    expect(antesDeComecar(s, null)).toBe('comecar');
    expect(antesDeComecar(s, '2026-12-25')).toBe('retomar');
    expect(antesDeComecar(s, '2026-12-26')).toBe('comecar');
    const jogadas = guardarPartida(guardarPartida(null, livreJogada(), T0), jogarPelaSaida(diaria(), 1), T0);
    expect(antesDeComecar(jogadas, null)).toBe('perguntar');
    expect(antesDeComecar(jogadas, '2026-12-25')).toBe('retomar');
    expect(antesDeComecar(jogadas, '2026-12-26')).toBe('perguntar');
    // Recém-recomeçada, a partida antiga ainda pode voltar.
    expect(antesDeComecar(guardarPartida(null, agir(livreJogada(), { tipo: 'recomecar' }), T0), null)).toBe('perguntar');
  });

  it('sem save não é o mesmo que save estragado', () => {
    for (const vazio of [null, undefined]) expect(lerSave(vazio)).toEqual({ save: null, descartou: false });
    for (const ruim of [3, 'x', [], {}, { v: 0 }]) expect(lerSave(ruim)).toEqual({ save: null, descartou: true });
  });

  it('save de um app mais novo não se lê, mas também não conta como estragado', () => {
    expect(lerSave({ v: 2, ativa: 'livre' })).toEqual({ save: null, descartou: false });
    expect(deVersaoNova({ v: 2 })).toBe(true);
    for (const outro of [null, undefined, 3, [], {}, { v: 1 }, { v: '2' }]) expect(deVersaoNova(outro)).toBe(false);
  });

  it('outra aba gravou: segue na mesma jogada, muda se jogaram nela, sai se acabou ou foi trocada', () => {
    const minha = livreJogada();
    const deFora = (e: EstadoDoMahjong | null, outra: EstadoDoMahjong | null = null) =>
      compararComFora([outra, e].reduce<SaveDoMahjong | null>((s, x) => (x ? copia(guardarPartida(s, x, T0 + 5000)) : s), null), minha);
    expect(deFora(minha)).toBe('segue');
    expect(deFora(diaria(), minha)).toBe('segue'); // pausada lá: só o relógio mudou
    expect(deFora(agir(minha, { tipo: 'pausar' }, T0 + 9000))).toBe('segue');
    for (const acao of [{ tipo: 'desfazer' }, { tipo: 'dica' }, { tipo: 'recomecar' }] as const) expect(deFora(agir(minha, acao))).toBe('mudou');
    expect(deFora(jogarPelaSaida(minha, 1))).toBe('mudou');
    expect(deFora(nova(T0 + 9))).toBe('saiu');
    expect(deFora(diaria())).toBe('saiu');
    expect(deFora(null)).toBe('saiu');
  });

  it('descarta só a partida estragada, e a que sobrou vira a ativa', () => {
    const s = copia(guardarPartida(guardarPartida(null, livreJogada(), T0), diaria(), T0)) as SaveDoMahjong & { diario: { nivel: string } };
    s.diario.nivel = 'x' as never;
    const { save, descartou } = lerSave(s);
    expect(descartou).toBe(true);
    expect(save).toEqual({ v: 1, ativa: 'livre', livre: s.livre });
  });

  it('mesa travada volta; mesa limpa, não; e outra versão do sorteio não atrapalha', () => {
    expect(lido(travada())).toEqual(travada());
    expect(lido(jogarPelaSaida(nova()))).toBeUndefined();
    expect(lido({ ...nova(), algoritmo: 99 })?.algoritmo).toBe(99);
  });

  it('recusa o que não fecha com a regra', () => {
    const presa = travada();
    const arrumada = agir(presa, { tipo: 'rearranjar', semente: 4 });
    const recomecada = agir(agir(arrumada, { tipo: 'dica' }), { tipo: 'recomecar' });
    for (const boa of [presa, arrumada, recomecada]) expect(lido(boa)).toEqual(boa);

    type Livre = { -readonly [K in keyof EstadoDoMahjong]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const [t0, t1] = arrumada.trechos;
    const sozinha = t0.jogadas[0][0];
    const meio = jogarPelaSaida(nova(), 5);
    const { formacao, faces, resta } = mesaDe(meio);
    const v = rearranjar(formacao, faces, resta, mulberry32(1));
    const semTravar = { ...meio, rearranjos: 1, ajudada: true, trechos: [...meio.trechos, { faces: v.faces, resta: v.resta.join(''), jogadas: [] }] };
    const outraMesa = novaPartida(mesaPronta(presa.formacao, 'dificil', 1234), 'livre', T0);
    const ruins: Record<string, [EstadoDoMahjong, (e: Livre) => void]> = {
      'formação desconhecida': [presa, (e) => (e.formacao = 'x')],
      'outra formação': [presa, (e) => (e.formacao = e.formacao === 'curta-pipa' ? 'curta-balaio' : 'curta-pipa')],
      'sem trechos': [presa, (e) => (e.trechos = [])],
      'primeiro trecho com buraco': [presa, (e) => (e.trechos = [t1])],
      'peça com ela mesma': [presa, (e) => (e.trechos[0].jogadas = [[sozinha, sozinha]])],
      'peça com ela mesma, em texto': [presa, (e) => (e.trechos[0].jogadas = [[String(sozinha), sozinha]])],
      'jogada repetida': [presa, (e) => e.trechos[0].jogadas.push(t0.jogadas[0])],
      'jogada fora de hora': [presa, (e) => e.trechos[0].jogadas.reverse()],
      'rearranjo que não veio do que sobrou': [arrumada, (e) => e.trechos[0].jogadas.pop()],
      'rearranjo sem travar': [semTravar, () => undefined],
      'rearranjo com outro desenho': [arrumada, (e) => {
        const d = [...Array(36).keys()].find((x) => !t1.faces.includes(x));
        e.trechos[1].faces = t1.faces.map((x) => (x === t1.faces.find((y) => y >= 0) ? d : x));
      }],
      'rearranjo que não foi contado': [arrumada, (e) => (e.rearranjos = 0)],
      'dica sem a marca de ajudada': [arrumada, (e) => (e.ajudada = false)],
      'recomeço no meio do jogo': [recomecada, (e) => (e.trechos = copia(presa.trechos))],
      'recomeço de outra mesa': [recomecada, (e) => (e.recomeco.trechos = copia(jogarPelaSaida(outraMesa, 3).trechos))],
      'recomeço sem nada jogado': [recomecada, (e) => (e.recomeco.trechos = copia(e.trechos))],
      'recomeço já terminado': [recomecada, (e) => (e.recomeco.trechos = copia(jogarPelaSaida(arrumada).trechos))],
      'fim com a mesa aberta': [presa, (e) => (e.fim = { em: 1, tempo: 1 })],
      'tempo negativo': [presa, (e) => (e.tempo.acumulado = -1)],
      'instante que não existe': [presa, (e) => (e.tempo.desde = 1e300)],
      'id de outra partida': [presa, (e) => (e.id = 'd:2026-12-25')],
    };
    for (const [motivo, [boa, estragar]] of Object.entries(ruins)) {
      const e = copia(boa);
      estragar(e);
      expect(lido(e), motivo).toBeUndefined();
    }
  });

  it('recusa mesa que nasceu sem saída', () => {
    // As mesmas peças, com os desenhos trocados de lugar, até uma que nunca se limparia.
    const s = mulberry32(3);
    let recusou = 0;
    for (let k = 0; k < 300; k++) {
      const e = nova();
      const faces = [...MESA.faces].sort(() => s() - 0.5);
      const trocada = { ...e, trechos: [{ ...e.trechos[0], faces }] };
      const { tem } = saidaDe(trocada);
      expect(lido(trocada) !== undefined).toBe(tem !== false);
      if (tem === false) recusou++;
    }
    expect(recusou).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------------------------ Em volume */

/** A mesma partida contada de outro jeito: uma foto inteira da mesa a cada passo. */
class Espelho {
  private fotos: { faces: number[]; resta: number[]; carimbos: number[] }[] = [];
  private antes: { fotos: Espelho['fotos']; dicas: number; rearranjos: number } | null = null;
  dicas = 0;
  rearranjos = 0;
  constructor(e: EstadoDoMahjong) {
    this.fotos.push(vista(e));
  }
  get foto() {
    return this.fotos.at(-1)!;
  }
  get passos() {
    return this.fotos.length - 1 + (this.antes ? 1 : 0);
  }
  tirar(a: number, b: number) {
    const { faces, resta, carimbos } = this.foto;
    this.fotos.push({ faces, resta: resta.map((v, i) => (i === a || i === b ? 0 : v)), carimbos: [...carimbos, faces[a]] });
    this.antes = null;
  }
  rearranjar(e: EstadoDoMahjong) {
    this.fotos.push({ ...vista(e), carimbos: this.foto.carimbos });
    this.rearranjos++;
  }
  recomecar() {
    if (this.fotos.length === 1) return;
    this.antes = { fotos: this.fotos, dicas: this.dicas, rearranjos: this.rearranjos };
    this.fotos = [this.fotos[0]];
    this.dicas = this.rearranjos = 0;
  }
  desfazer(quantas: number) {
    if (this.fotos.length > quantas) this.fotos.length -= quantas;
    else {
      this.fotos = this.antes!.fotos;
      this.dicas += this.antes!.dicas;
      this.rearranjos += this.antes!.rearranjos;
      this.antes = null;
    }
  }
}

/** Uma ação ao acaso, aplicada na partida e no espelho. Às vezes a mesa trava, e aí Rearranjar vira opção. */
function acaoAoAcaso(e: EstadoDoMahjong, espelho: Espelho, s: Sorteio, agora: number): EstadoDoMahjong {
  const ps = paresDe(e);
  const { jogadas } = e.trechos.at(-1)!;
  const sorte = s();
  if (sorte < 0.04) return agir(e, { tipo: 'pausar' }, agora);
  if (sorte < 0.08) return agir(e, { tipo: 'continuar' }, agora);
  if (sorte < 0.12 && ps.length) {
    espelho.dicas++;
    return agir(e, { tipo: 'dica' }, agora);
  }
  if (sorte < 0.14) {
    espelho.recomecar();
    return agir(e, { tipo: 'recomecar' }, agora);
  }
  if (sorte < 0.24 && podeDesfazer(e)) {
    const quantas = 1 + Math.floor(s() * Math.min(4, jogadas.length));
    espelho.desfazer(quantas);
    return agir(e, { tipo: 'desfazer', quantas }, agora);
  }
  if (ps.length) {
    const [a, b] = ps[Math.floor(s() * ps.length)];
    espelho.tirar(a, b);
    return agir(e, { tipo: 'tirar', a, b }, agora);
  }
  const depois = agir(e, { tipo: 'rearranjar', semente: Math.floor(s() * 2 ** 32) }, agora);
  espelho.rearranjar(depois);
  return depois;
}

/** Como toEqual, mas rápido: são milhares de comparações. */
const iguais = (a: unknown, b: unknown) => expect(JSON.stringify(a) === JSON.stringify(b) || a).toEqual(true);

describe('em volume', () => {
  it('ações ao acaso: a mesa é sempre a do espelho, o save volta igual, e desfazer tudo leva ao começo', PESADO, () => {
    let rearranjos = 0;
    let fins = 0;
    for (let semente = 1; semente <= (LONGO ? 4_000 : 60); semente++) {
      const s = mulberry32(semente);
      const inicio = partidaAoAcaso(s, s() < 0.3 ? '2026-12-25' : undefined);
      const espelho = new Espelho(inicio);
      let e = inicio;
      let agora = T0;
      const antes = JSON.stringify(inicio);
      for (let k = 0; k < 90 && !e.fim; k++) {
        const tempo = tempoDe(e, agora);
        const eraAjudada = e.ajudada;
        const anterior = e;
        e = acaoAoAcaso(e, espelho, s, agora);
        iguais(vista(e), espelho.foto);
        iguais([e.dicas, e.rearranjos], [espelho.dicas, espelho.rearranjos]);
        expect(podeDesfazer(e)).toBe(espelho.passos > 0);
        if (e.recomeco === anterior.recomeco) expect(tempoDe(e, agora)).toBe(tempo);
        expect(e.ajudada).toBe(eraAjudada || e.dicas > 0 || e.rearranjos > 0);
        if (!e.fim && s() < 0.15) iguais(lido(e), e);
        agora += Math.floor(s() * 5000);
      }
      expect(JSON.stringify(inicio)).toBe(antes); // ninguém mexeu no estado antigo
      if (e.trechos.length > 1) rearranjos++;
      if (e.fim) {
        fins++;
        expect(carimbosDe(e)).toHaveLength(mesaDe(e).formacao.n / 2);
        continue;
      }
      expect(lido(e)).toEqual(e);
      for (; podeDesfazer(e); e = agir(e, { tipo: 'desfazer' }, agora));
      expect(vista(e)).toEqual(vista(inicio));
    }
    expect(rearranjos).toBeGreaterThan(5);
    expect(fins).toBeGreaterThan(5);
  });

  it('save estragado de mil jeitos: nunca lança erro, e a partida que passar sempre pode ser terminada', PESADO, () => {
    const s = mulberry32(2026);
    const um = <T>(l: readonly T[]) => l[Math.floor(s() * l.length)];
    const lixo = [null, true, false, 0, -1, 1, 2, 3.5, 36, 71, 1e9, 1e300, '', '0', '1', 'livre', 'diario', 'facil', 'media-ilha', '2026-12-25', 'd:2026-12-25', [], {}, [0, 1], [[0, 1]]];
    const presa = travada();
    const arrumada = agir(presa, { tipo: 'rearranjar', semente: 4 });
    const partidas = [
      nova(), jogarPelaSaida(nova(), 9), agir(jogarPelaSaida(nova(), 4), { tipo: 'recomecar' }), presa, arrumada, jogarPelaSaida(arrumada, 1),
      agir(arrumada, { tipo: 'recomecar' }), novaPartida(mesaPronta('media-ilha', 'facil', 3), 'livre', T0),
    ];
    const doDia = [diaria(), jogarPelaSaida(diaria(), 6), travada(9, '2026-12-25')];

    let passaram = 0;
    let mudaram = 0;
    for (let k = 0; k < (LONGO ? 40_000 : 1_200); k++) {
      const save = copia({ v: 1, ativa: um(['livre', 'diario']), livre: um(partidas), diario: um(doDia) });
      const original = JSON.stringify(save);
      for (let vezes = 1 + Math.floor(s() * 3); vezes; vezes--) estragar(save, s, um, lixo);
      const texto = JSON.stringify(save);
      if (texto === original) continue;
      mudaram++;
      const { save: aberto } = lerSave(JSON.parse(texto));
      if (!aberto) continue;
      const parado = pausarAoAbrir(aberto, T0 + 1000);
      expect(typeof resumoDoSave(parado)).toBe('string');
      for (const e of [parado.livre, parado.diario]) {
        if (!e || partidas.some((p) => p.trechos === e.trechos)) continue;
        passaram++;
        if (passaram % 3 === 0) terminar(e);
      }
    }
    expect(mudaram).toBeGreaterThan(1000);
    expect(passaram).toBeGreaterThan(200);
  });
});

/** Troca, apaga, repete ou inverte um pedaço ao acaso, em qualquer profundidade. */
function estragar(raiz: object, s: Sorteio, um: <T>(l: readonly T[]) => T, lixo: readonly unknown[]): void {
  let dono = raiz as Record<string, unknown>;
  let chave = um(Object.keys(dono));
  while (typeof dono[chave] === 'object' && dono[chave] !== null && Object.keys(dono[chave] as object).length && s() < 0.85) {
    dono = dono[chave] as Record<string, unknown>;
    chave = um(Object.keys(dono));
  }
  const valor = dono[chave];
  const jeito = s();
  if (jeito < 0.15 && Array.isArray(dono)) dono.splice(Number(chave), 1);
  else if (jeito < 0.15) delete dono[chave];
  else if (jeito < 0.3 && Array.isArray(dono)) dono.push(copia(um(dono)));
  else if (jeito < 0.45 && Array.isArray(dono)) {
    // Troca dois de lugar: é o estrago que mais se parece com um save bom.
    const outra = um(Object.keys(dono));
    [dono[chave], dono[outra]] = [dono[outra], dono[chave]];
  } else if (jeito < 0.6 && typeof valor === 'number') dono[chave] = valor + um([-1, 1]);
  else if (jeito < 0.6 && typeof valor === 'string' && valor) dono[chave] = valor.slice(0, -1) + um(['', '0', '1', 'x']);
  else dono[chave] = copia(um(lixo));
}

/** Confere a partida com a regra escrita de outro jeito e joga até limpar. */
function terminar(e: EstadoDoMahjong): void {
  const { formacao } = mesaDe(e);
  for (const { faces, resta, jogadas } of [...e.trechos, ...(e.recomeco?.trechos ?? [])]) {
    expect(reproduzir(formacao, faces, Uint8Array.from(resta, Number), jogadas)).toBeOneOf([null, 'sobrou peça']);
  }
  const s = mulberry32(1);
  let fim = e;
  const { voltar } = saidaDe(e);
  if (voltar) fim = agir(e, { tipo: 'desfazer', quantas: voltar }, T0 + 2000);
  fim = jogarPelaSaida(fim, Infinity, T0 + 3000);
  expect(fim.fim, JSON.stringify(e)).not.toBeNull();
  // E também jogando ao acaso, com um rearranjo a cada travada.
  for (fim = e; !fim.fim; ) {
    fim = jogarAoAcaso(fim, s, T0 + 3000);
    if (!fim.fim) fim = agir(fim, { tipo: 'rearranjar', semente: 1 }, T0 + 3000);
  }
  expect(Number.isFinite(fim.fim.tempo)).toBe(true);
}
