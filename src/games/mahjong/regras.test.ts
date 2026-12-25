import { describe, expect, it } from 'vitest';
import { criarPartidaLocal } from '../../core/partida-local';
import { mulberry32, type Sorteio } from './motor/aleatorio';
import { FORMACOES } from './motor/formacoes';
import { livres, mesaCheia, type Resta } from './motor/geometria';
import { rearranjar, temSaida } from './motor/saida';
import { LONGO, PESADO } from './provas/longo';
import { livrePelaRegra } from './provas/mesa';
import { T0, agir, copia, jogarAoAcaso, jogarPelaSaida, mesaPronta, paresDe, partidaAoAcaso, seguirDica, tirarPar, travada } from './provas/partida';
import {
  ESPACOS, antesDeComecar, carimbosDe, compararComFora, deVersaoNova, dicaDe, formatarTempo, guardarPartida, lerSave, mesaDe, novaPartida, oQueFaz, paresQueFaltam,
  pausarAoAbrir, podeDesfazer, regrasDoMahjong, resumoDoSave, tempoDe, tirarPartida, type EstadoDoMahjong, type SaveDoMahjong,
} from './regras';

const MESA = mesaPronta('curta-janela', 'medio', 7);
const nova = (agora = T0) => novaPartida(MESA, 'livre', agora);
const diaria = (data = '2026-12-25') => novaPartida({ ...MESA, data }, 'diario', T0);
const lido = (e: EstadoDoMahjong) => lerSave(copia(guardarPartida(null, e, T0))).save?.[e.origem];
/** O que se vê na mesa, sem o relógio. */
const vista = (e: EstadoDoMahjong) => ({ faces: [...mesaDe(e).faces], resta: [...mesaDe(e).resta], espaco: [...mesaDe(e).espaco], carimbos: carimbosDe(e) });
const pegar = (e: EstadoDoMahjong, ...lugares: number[]) => lugares.reduce((x, i) => agir(x, { tipo: 'pegar', i }), e);
const devolver = (e: EstadoDoMahjong, ...lugares: number[]) => lugares.reduce((x, i) => agir(x, { tipo: 'devolver', i }), e);
/** Na mesa e no espaço, por desenho. */
const desenhosDe = (e: EstadoDoMahjong) => {
  const { faces, resta, espaco } = mesaDe(e);
  return faces.filter((_, i) => resta[i] || espaco.includes(i)).sort((a, b) => a - b);
};

/** Enche o espaço, sem formar par: as livres da vez, enquanto houver uma diferente das guardadas. */
function encher(e: EstadoDoMahjong, quantas = ESPACOS): EstadoDoMahjong {
  while (mesaDe(e).espaco.length < quantas) {
    const m = mesaDe(e);
    e = pegar(e, livres(m.formacao, m.resta).find((i) => oQueFaz(m, i) === 'guarda')!);
  }
  return e;
}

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

describe('pegar e devolver', () => {
  it('o que cada toque faz, conferido com a regra escrita de outro jeito', () => {
    const vezes = { par: 0, guarda: 0, cheio: 0, presa: 0 };
    for (const quantas of [0, 1, 4]) {
      const e = encher(nova(), quantas);
      const m = mesaDe(e);
      for (let i = 0; i < m.formacao.n; i++) {
        const igual = m.espaco.find((g) => m.faces[g] === m.faces[i]);
        const toque = !livrePelaRegra(m.formacao, m.resta, i) ? 'presa' : igual !== undefined ? 'par' : quantas < 4 ? 'guarda' : 'cheio';
        expect(oQueFaz(m, i)).toBe(toque);
        vezes[toque]++;
        if (toque === 'presa') expect(() => pegar(e, i)).toThrow('Essa peça está presa.');
        else if (toque === 'cheio') expect(() => pegar(e, i)).toThrow('O espaço está cheio.');
        else {
          const depois = mesaDe(pegar(e, i));
          expect(depois.resta[i]).toBe(0);
          expect(depois.espaco).toEqual(toque === 'par' ? m.espaco.filter((g) => g !== igual) : [...m.espaco, i]);
          expect(paresQueFaltam(pegar(e, i))).toBe(toque === 'par' ? 23 : 24);
        }
      }
      expect(() => pegar(e, 500)).toThrow('Essa peça está presa.');
    }
    expect(Math.min(...Object.values(vezes))).toBeGreaterThan(0);
  });

  it('com o espaço cheio, a igual de uma guardada ainda entra', () => {
    const [a, b] = paresDe(nova())[0];
    const cheia = encher(pegar(nova(), a));
    expect(mesaDe(cheia).espaco).toHaveLength(ESPACOS);
    const depois = pegar(cheia, b);
    expect(mesaDe(depois).espaco).toEqual(mesaDe(cheia).espaco.slice(1));
    expect(carimbosDe(depois)).toEqual([mesaDe(cheia).faces[a]]);
  });

  it('devolve em qualquer ordem, mesmo sem as peças de baixo; o que não está no espaço, não', () => {
    // Pega uma de cima, tira o par de baixo e só então a devolve.
    const { formacao, faces } = mesaDe(nova());
    const s = mulberry32(6);
    let noAr = 0;
    for (let k = 0; k < 200 && !noAr; k++) {
      let e = nova();
      for (let passo = 0; passo < 12; passo++) {
        const m = mesaDe(e);
        const vale = livres(formacao, m.resta).filter((i) => oQueFaz(m, i) !== 'cheio');
        if (vale.length) e = pegar(e, vale[Math.floor(s() * vale.length)]);
      }
      const antes = mesaDe(e);
      const solta = antes.espaco.find((i) => formacao.abaixo[i].some((b) => !antes.resta[b] && !antes.espaco.includes(b)));
      if (solta === undefined) continue;
      noAr++;
      const depois = mesaDe(devolver(e, solta));
      expect(depois.resta[solta]).toBe(1);
      expect(depois.espaco).toEqual(antes.espaco.filter((i) => i !== solta));
      // Ela volta livre, ou presa pelos vizinhos, e embaralhar não deixa nada no ar.
      const nova_ = mesaDe(agir(devolver(e, solta), { tipo: 'rearranjar', semente: 3 }));
      nova_.resta.forEach((tem, i) => tem && formacao.abaixo[i].forEach((b) => expect(nova_.resta[b]).toBe(1)));
    }
    expect(noAr).toBe(1);
    const [a] = paresDe(nova())[0];
    expect(() => devolver(nova(), a)).toThrow('Essa peça não está no espaço.');
    expect(() => devolver(pegar(nova(), a), a, a)).toThrow('Essa peça não está no espaço.');
    expect(vista(devolver(pegar(nova(), a), a))).toEqual(vista(nova()));
    expect(faces).toEqual(MESA.faces);
  });

  it('o último par termina a partida, para o relógio e nada mais muda', () => {
    const e = jogarPelaSaida(nova(), Infinity, T0 + 30_000);
    expect(e.fim).toEqual({ em: T0 + 30_000, tempo: 30_000 });
    expect(tempoDe(e, T0 + 999_000)).toBe(30_000);
    expect(carimbosDe(e)).toHaveLength(24);
    expect(dicaDe(e)).toBeNull();
    const acoes = [{ tipo: 'pegar', i: 0 }, { tipo: 'devolver', i: 0 }, { tipo: 'desfazer' }, { tipo: 'rearranjar', semente: 1 }, { tipo: 'recomecar' }, { tipo: 'dica' }, { tipo: 'continuar' }] as const;
    for (const acao of acoes) expect(() => agir(e, acao), acao.tipo).toThrow('A partida acabou.');
    expect(agir(e, { tipo: 'pausar' })).toBe(e);
  });
});

describe('desfazer', () => {
  it('uma jogada por vez: pegar, formar o par e devolver', () => {
    const [a, b] = paresDe(nova())[0];
    const passos = [nova()];
    passos.push(pegar(passos[0], a));
    passos.push(devolver(passos[1], a));
    passos.push(pegar(passos[2], b));
    passos.push(pegar(passos[3], a));
    let e = passos.at(-1)!;
    expect(carimbosDe(e)).toHaveLength(1);
    for (const antes of passos.slice(0, -1).reverse()) {
      e = agir(e, { tipo: 'desfazer' });
      expect(vista(e)).toEqual(vista(antes));
    }
    expect(podeDesfazer(e)).toBe(false);
    expect(() => agir(e, { tipo: 'desfazer' })).toThrow('Nada para desfazer.');
  });

  it('desfaz também um embaralhar, que continua contado, e as do espaço voltam para lá', () => {
    const e = encher(jogarPelaSaida(nova(), 5), 3);
    const volta = agir(agir(e, { tipo: 'rearranjar', semente: 5 }), { tipo: 'desfazer' });
    expect(vista(volta)).toEqual(vista(e));
    expect(volta).toMatchObject({ rearranjos: 1, ajudada: true });
  });
});

describe('embaralhar', () => {
  it('a qualquer hora: devolve as do espaço e dá uma mesa com saída, com os mesmos desenhos', () => {
    for (let s = 1; s <= 30; s++) {
      const antes = [travada(s), nova(), encher(jogarPelaSaida(nova(), s % 15), 1 + (s % 4))][s % 3];
      const e = agir(antes, { tipo: 'rearranjar', semente: s });
      const { formacao, faces, resta, espaco } = mesaDe(e);
      expect(espaco).toEqual([]);
      expect(temSaida(formacao, faces, resta).tem).toBe(true);
      expect(desenhosDe(e)).toEqual(desenhosDe(antes));
      expect(carimbosDe(e)).toEqual(carimbosDe(antes));
      expect(e).toMatchObject({ rearranjos: 1, ajudada: true });
      expect(agir(antes, { tipo: 'rearranjar', semente: s })).toEqual(e);
      expect(lido(e)).toEqual(e);
      const fim = jogarPelaSaida(e);
      expect(fim.fim).not.toBeNull();
      // O folheto junta os trechos: um carimbo por par da formação inteira.
      expect(carimbosDe(fim)).toHaveLength(formacao.n / 2);
    }
  });

  it('logo depois de recomeçar, esquece a partida antiga, como qualquer jogada', () => {
    const e = agir(agir(jogarPelaSaida(nova(), 2), { tipo: 'recomecar' }), { tipo: 'rearranjar', semente: 1 });
    expect(e.recomeco).toBeNull();
    expect(lido(e)).toEqual(e);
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

describe('a dica', () => {
  it('leva até o fim, e nunca muda a partida sozinha', () => {
    let e = nova();
    for (; !e.fim; e = seguirDica(e)) expect(dicaDe(e)).toEqual(dicaDe(copia(e)));
    expect(e).toMatchObject({ dicas: 0, ajudada: false });
    expect(agir(nova(), { tipo: 'dica' })).toMatchObject({ dicas: 1, ajudada: true });
  });

  it('primeiro a igual de uma guardada, depois um par da mesa', () => {
    const [a, b] = paresDe(nova())[0];
    expect(dicaDe(nova())).toMatchObject({ espaco: -1, mesa: { length: 2 } });
    expect(dicaDe(pegar(nova(), a))).toEqual({ mesa: [b], espaco: a });
    expect(dicaDe(encher(pegar(nova(), a)))).toMatchObject({ espaco: a });
  });

  it('com o espaço cheio e sem par, manda devolver uma, e a dica seguinte já é um par', () => {
    let achou = 0;
    for (let semente = 1; semente <= 200; semente++) {
      const e = encherSemPar(novaPartida(mesaPronta(FORMACOES[semente % FORMACOES.length].id, 'facil', semente), 'livre', T0), mulberry32(semente));
      if (!e) continue;
      achou++;
      const dica = dicaDe(e)!;
      expect(dica.mesa).toEqual([]);
      expect(mesaDe(e).espaco).toContain(dica.espaco);
      expect(dicaDe(seguirDica(e))).toMatchObject({ mesa: { length: 2 }, espaco: -1 });
    }
    expect(achou).toBeGreaterThan(20);
  });

  it('com desenho repetido 4 vezes, prefere o par que mantém a saída; com saída, seguir a dica limpa a mesa', PESADO, () => {
    const vezes = { partidas: 0, devolver: 0 };
    for (let semente = 1; semente <= (LONGO ? 600 : 25); semente++) {
      const s = mulberry32(semente);
      let e = novaPartida(mesaPronta(FORMACOES[semente % FORMACOES.length].id, semente % 2 ? 'medio' : 'dificil', semente), 'livre', T0);
      for (let k = Math.floor(s() * 30); k > 0; k--) e = mexer(e, s);
      const { formacao, faces, resta, espaco } = mesaDe(e);
      if (e.fim || !temSaida(formacao, faces, comEspaco(resta, espaco)).tem) continue;
      vezes.partidas++;
      for (let passos = 0; !e.fim; passos++) {
        expect(passos).toBeLessThan(formacao.n * 2);
        if (!dicaDe(e)!.mesa.length) vezes.devolver++;
        e = seguirDica(e);
      }
    }
    expect(vezes.partidas).toBeGreaterThan(5);
    if (LONGO) console.log('Quartetos com saída:', vezes);
  });

  it('em mesa antiga sem saída, abre caminho com peças soltas até um par, e só desiste quando não há nenhum', PESADO, () => {
    const vezes = { soltas: 0, limpou: 0, soEmbaralhar: 0 };
    for (let semente = 1; semente <= (LONGO ? 600 : 40); semente++) {
      let e = travada(semente);
      expect(dicaDe(e)?.mesa.length).not.toBe(2);
      for (let seguidas = 0; !e.fim; ) {
        const dica = dicaDe(e);
        if (!dica) {
          vezes.soEmbaralhar++;
          e = agir(e, { tipo: 'rearranjar', semente });
          continue;
        }
        const antes = paresQueFaltam(e);
        e = seguirDica(e);
        seguidas = paresQueFaltam(e) < antes ? 0 : seguidas + 1;
        if (seguidas) vezes.soltas++;
        expect(seguidas).toBeLessThan(9);
      }
      if (e.trechos.length === 1) vezes.limpou++;
    }
    expect(vezes.soltas).toBeGreaterThan(20);
    expect(vezes.limpou).toBeGreaterThan(20);
    if (LONGO) console.log('Mesas travadas:', vezes);
  });
});

const comEspaco = (resta: Resta, espaco: readonly number[]) => resta.map((tem, i) => (tem || espaco.includes(i) ? 1 : 0));

/** Enche o espaço, fugindo das que têm a igual à mão. null: não calhou de ficar cheio e sem par. */
function encherSemPar(e: EstadoDoMahjong, s: Sorteio): EstadoDoMahjong | null {
  for (let k = 0; k < 40 && mesaDe(e).espaco.length < ESPACOS; k++) {
    const m = mesaDe(e);
    const soltas = livres(m.formacao, m.resta);
    const vale = soltas.filter((i) => oQueFaz(m, i) === 'guarda' && !soltas.some((j) => j !== i && m.faces[j] === m.faces[i]));
    if (vale.length) e = pegar(e, vale[Math.floor(s() * vale.length)]);
  }
  const m = mesaDe(e);
  return m.espaco.length === ESPACOS && !livres(m.formacao, m.resta).some((i) => oQueFaz(m, i) === 'par') ? e : null;
}

/** Uma jogada ao acaso, das que a regra aceita: pegar, devolver, desfazer ou embaralhar (`embaralha`: a chance). */
function mexer(e: EstadoDoMahjong, s: Sorteio, embaralha = 0): EstadoDoMahjong {
  if (e.fim) return e;
  const m = mesaDe(e);
  const vale = livres(m.formacao, m.resta).filter((i) => oQueFaz(m, i) !== 'cheio');
  const sorte = s();
  if (sorte < embaralha) return agir(e, { tipo: 'rearranjar', semente: Math.floor(s() * 2 ** 32) });
  if (sorte < 0.12 && podeDesfazer(e)) return agir(e, { tipo: 'desfazer' });
  if (m.espaco.length && (sorte < 0.3 || !vale.length)) return devolver(e, m.espaco[Math.floor(s() * m.espaco.length)]);
  return pegar(e, vale[Math.floor(s() * vale.length)]);
}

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
    const [a] = paresDe(parada)[0];
    expect(tempoDe(agir(parada, { tipo: 'pegar', i: a }, T0 + 60_000), T0 + 62_000)).toBe(3000);
    expect(tempoDe(agir(parada, { tipo: 'desfazer' }, T0 + 60_000), T0 + 62_000)).toBe(3000);
    expect(tempoDe(agir(parada, { tipo: 'recomecar' }, T0 + 60_000), T0 + 62_000)).toBe(2000);
    expect(tempoDe(agir(parada, { tipo: 'rearranjar', semente: 1 }, T0 + 60_000), T0 + 62_000)).toBe(3000);
  });

  it('relógio do aparelho que voltou não tira tempo', () => {
    const e = agir(agir(nova(), { tipo: 'pausar' }, T0 + 4000), { tipo: 'continuar' }, T0 + 5000);
    expect(tempoDe(e, 0)).toBe(4000);
    expect(agir(e, { tipo: 'pausar' }, 0).tempo).toEqual({ acumulado: 4000, desde: null });
  });

  it('relógio que volta no meio da partida só perde o tempo desde a última ação: nada de melhor tempo de 0 s', () => {
    const minuto = 60_000;
    let e = nova();
    const { formacao, faces, resta } = mesaDe(e);
    const { ordem } = temSaida(formacao, faces, resta);
    ordem.forEach((par, k) => (e = tirarPar(e, par, T0 + (k + 1) * minuto - (k > 9 ? 60 * minuto : 0))));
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
    for (const i of [a, b, b]) partida.enviar({ tipo: 'pegar', i });
    expect(paresQueFaltam(partida.atual.estado)).toBe(23);
    expect(partida.atual.aviso?.mensagem).toBe('Essa peça está presa.');
    expect(salvos).toHaveLength(2);
  });

  it('sem partida aberta, e com ação que não existe, só avisa', () => {
    const partida = criarPartidaLocal(regrasDoMahjong, { agora: () => T0 });
    for (const acao of [{ tipo: 'desfazer' }, { tipo: 'pegar', i: 0 }, { tipo: 'pausar' }]) {
      partida.enviar(acao);
      expect(partida.atual.aviso?.mensagem).toBe('Nenhuma partida aberta.');
    }
    const ruins = [
      null, 'dica', [], {}, { tipo: 'voar' }, { tipo: 'pegar', i: '0' }, { tipo: 'pegar' }, { tipo: 'pegar', i: -1 },
      { tipo: 'devolver', i: 1.5 }, { tipo: 'tirar', a: 0, b: 1 }, { tipo: 'rearranjar' }, { tipo: 'rearranjar', semente: -1 },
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
    expect(resumoDoSave(s)).toBe('Mahjong · 24 pares');
  });

  it('tirar uma partida deixa a outra; a que outra aba começou no lugar dela não se perde', () => {
    const s = guardarPartida(guardarPartida(null, livreJogada(), T0), diaria(), T0);
    const resto = tirarPartida(s, diaria())!;
    expect(resto).toEqual({ v: 2, ativa: 'livre', livre: s.livre });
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
    expect(lerSave({ v: 3, ativa: 'livre' })).toEqual({ save: null, descartou: false });
    expect(deVersaoNova({ v: 3 })).toBe(true);
    expect(deVersaoNova({ v: 2 }, 1)).toBe(true); // a história tem a versão dela
    for (const outro of [null, undefined, 3, [], {}, { v: 1 }, { v: 2 }, { v: '3' }]) expect(deVersaoNova(outro)).toBe(false);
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
    expect(save).toEqual({ v: 2, ativa: 'livre', livre: s.livre });
  });

  it('mesa sem par livre volta; mesa limpa, não; e outra versão do sorteio não atrapalha', () => {
    expect(lido(travada())).toEqual(travada());
    expect(lido(jogarPelaSaida(nova()))).toBeUndefined();
    expect(lido({ ...nova(), algoritmo: 99 })?.algoritmo).toBe(99);
  });

  it('recusa o que não fecha com a regra', () => {
    const presa = travada();
    const arrumada = agir(presa, { tipo: 'rearranjar', semente: 4 });
    const recomecada = agir(agir(arrumada, { tipo: 'dica' }), { tipo: 'recomecar' });
    for (const boa of [presa, arrumada, recomecada, encher(nova())]) expect(lido(boa)).toEqual(boa);

    type Livre = { -readonly [K in keyof EstadoDoMahjong]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const [t0, t1] = arrumada.trechos;
    const [primeira] = t0.jogadas;
    const cheia = encher(nova());
    const sobrou = [...mesaDe(cheia).resta.keys()].find((i) => oQueFaz(mesaDe(cheia), i) === 'cheio')!;
    const outraMesa = novaPartida(mesaPronta(presa.formacao, 'dificil', 1234), 'livre', T0);
    const ruins: Record<string, [EstadoDoMahjong, (e: Livre) => void]> = {
      'formação desconhecida': [presa, (e) => (e.formacao = 'x')],
      'outra formação': [presa, (e) => (e.formacao = e.formacao === 'curta-pipa' ? 'curta-balaio' : 'curta-pipa')],
      'sem trechos': [presa, (e) => (e.trechos = [])],
      'primeiro trecho com buraco': [presa, (e) => (e.trechos = [t1])],
      'a mesma peça duas vezes': [presa, (e) => (e.trechos[0].jogadas = [primeira, primeira])],
      'lugar em texto': [presa, (e) => (e.trechos[0].jogadas = [String(primeira)])],
      'lugar que não existe': [presa, (e) => (e.trechos[0].jogadas = [500])],
      'devolvida sem ter subido': [presa, (e) => (e.trechos[0].jogadas = [~primeira])],
      'devolvida duas vezes': [presa, (e) => (e.trechos[0].jogadas = [primeira, ~primeira, ~primeira])],
      'cinco no espaço': [cheia, (e) => e.trechos[0].jogadas.push(sobrou)],
      'jogadas em pares, como no formato antigo': [presa, (e) => (e.trechos[0].jogadas = [t0.jogadas.slice(0, 2)])],
      'jogada repetida': [presa, (e) => e.trechos[0].jogadas.push(t0.jogadas[0])],
      'jogada fora de hora': [presa, (e) => e.trechos[0].jogadas.reverse()],
      'rearranjo que não veio do que sobrou': [arrumada, (e) => e.trechos[0].jogadas.pop()],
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
      const { tem } = temSaida(mesaDe(e).formacao, faces, mesaCheia(mesaDe(e).formacao));
      expect(lido(trocada) !== undefined).toBe(tem !== false);
      if (tem === false) recusou++;
    }
    expect(recusou).toBeGreaterThan(0);
  });
});

describe('o save do formato 1, com as jogadas em pares', () => {
  /** Escrito à mão, como a versão antiga gravava. */
  type Pares = [number, number][];
  const { faces } = MESA;
  const f = mesaDe(nova()).formacao;
  const cheia = '1'.repeat(f.n);
  const { ordem } = temSaida(f, faces, mesaCheia(f));
  const partidaV1 = (trechos: { faces: readonly number[]; resta: string; jogadas: Pares }[], mais: object = {}) => ({
    v: 1, id: 'l:7:1000000', origem: 'livre', data: null, formacao: 'curta-janela', nivel: 'medio', semente: 7, algoritmo: 1, trechos, recomeco: null,
    tempo: { acumulado: 83_000, desde: null }, dicas: 0, rearranjos: 0, ajudada: false, fim: null, ...mais,
  });
  const pares = (de: number, ate: number): Pares => ordem.slice(de, ate).map(([a, b]) => [a, b]);
  const abrir = (livreV1: object, mais: object = {}) => lerSave(copia({ v: 1, ativa: 'livre', livre: livreV1, ...mais }));
  const semJogadas = ({ v: _v, trechos: _t, recomeco: _r, ...resto }: Record<string, unknown>) => resto;

  it('cada par vira duas jogadas, e o resto fica igual', () => {
    const antiga = partidaV1([{ faces, resta: cheia, jogadas: pares(0, 9) }], { dicas: 2, ajudada: true });
    const { save, descartou } = abrir(antiga);
    expect(descartou).toBe(false);
    const e = save!.livre!;
    expect(save).toMatchObject({ v: 2, ativa: 'livre' });
    expect(e.v).toBe(2);
    expect(semJogadas(e as never)).toEqual(semJogadas(antiga));
    expect(e.trechos).toEqual([{ faces, resta: cheia, jogadas: pares(0, 9).flat() }]);
    expect(mesaDe(e).espaco).toEqual([]);
    expect(carimbosDe(e)).toEqual(ordem.slice(0, 9).map(([a]) => faces[a]));
    // Gravada de novo já é do formato 2, e segue até o fim.
    expect(lido(e)).toEqual(e);
    expect(jogarPelaSaida(e).fim).not.toBeNull();
  });

  it('com rearranjo e com o que Recomeçar guardou', () => {
    const presa = jogarAoAcasoEmPares();
    const nova = rearranjar(f, faces, presa.resta, mulberry32(4));
    const segundo = temSaida(f, nova.faces, nova.resta).ordem;
    const trechos = [
      { faces, resta: cheia, jogadas: presa.jogadas },
      { faces: nova.faces, resta: nova.resta.join(''), jogadas: [[...segundo[0]] as [number, number]] },
    ];
    const convertidos = trechos.map((t) => ({ ...t, jogadas: t.jogadas.flat() }));

    const arrumada = partidaV1(trechos, { rearranjos: 1, ajudada: true });
    const e = abrir(arrumada).save!.livre!;
    expect(e.trechos).toEqual(convertidos);
    expect(carimbosDe(e)).toHaveLength(presa.jogadas.length + 1);
    expect(carimbosDe(jogarPelaSaida(e))).toHaveLength(f.n / 2);

    const recomeco = { trechos, dicas: 3, rearranjos: 1, tempo: 50_000 };
    const recomecada = partidaV1([{ faces, resta: cheia, jogadas: [] }], { recomeco, ajudada: true });
    const r = abrir(recomecada).save!.livre!;
    expect(r.recomeco).toEqual({ ...recomeco, trechos: convertidos });
    expect(r.trechos).toEqual([{ faces, resta: cheia, jogadas: [] }]);
    const volta = agir(r, { tipo: 'desfazer' });
    expect(vista(volta)).toEqual(vista(e));
    expect(volta).toMatchObject({ dicas: 3, rearranjos: 1, recomeco: null });
  });

  it('as duas partidas voltam; a estragada cai sozinha', () => {
    const boa = partidaV1([{ faces, resta: cheia, jogadas: pares(0, 3) }]);
    const doDia = { ...boa, id: 'd:2026-12-24', origem: 'diario', data: '2026-12-24' };
    expect(Object.keys(abrir(boa, { ativa: 'diario', diario: doDia }).save!)).toEqual(['v', 'ativa', 'livre', 'diario']);
    const [a, b] = ordem[0];
    const estragadas: unknown[] = [[[a]], [[a, a]], [[a, b, 3]], [[~a, b]], [[a, String(b)]], [a, b], [null], 'x', null, undefined];
    for (const jogadas of estragadas) {
      const { save, descartou } = abrir({ ...boa, trechos: [{ faces, resta: cheia, jogadas }] }, { diario: doDia });
      expect([Object.keys(save!), descartou], JSON.stringify(jogadas)).toEqual([['v', 'ativa', 'diario'], true]);
    }
    for (const outra of [null, 3, { ...boa, v: 2 }, { ...boa, trechos: 3 }, { ...boa, trechos: [null] }, { ...boa, recomeco: 3 }, { ...boa, recomeco: { trechos: 3 } }]) {
      expect(abrir(outra as object)).toEqual({ save: null, descartou: true });
    }
    // E partida do formato 1 dentro de um save do 2 não existe.
    expect(lerSave({ v: 2, ativa: 'livre', livre: boa })).toEqual({ save: null, descartou: true });
  });

  /** Tira pares da mesa, ao acaso, até não haver mais nenhum. */
  function jogarAoAcasoEmPares(): { resta: Resta; jogadas: Pares } {
    for (let semente = 1; ; semente++) {
      const { jogadas } = jogarAoAcaso(nova(), mulberry32(semente)).trechos[0];
      if (jogadas.length === f.n) continue;
      const resta = mesaCheia(f);
      for (const i of jogadas) resta[i] = 0;
      return { resta, jogadas: Array.from({ length: jogadas.length / 2 }, (_, k) => [jogadas[2 * k], jogadas[2 * k + 1]]) };
    }
  }
});

/* ------------------------------------------------------------------ Em volume */

describe('a dica, de qualquer estado', () => {
  it('em mesa de desenhos únicos, nunca falta e sempre limpa a mesa', PESADO, () => {
    const vezes = { limpas: 0, devolver: 0, embaralhadas: 0 };
    for (let semente = 1; semente <= (LONGO ? 3_000 : 60); semente++) {
      const s = mulberry32(semente);
      let e = novaPartida(mesaPronta(FORMACOES[semente % FORMACOES.length].id, 'facil', semente), 'livre', T0);
      for (let k = Math.floor(s() * 160); k > 0; k--) e = mexer(e, s, semente % 3 ? 0 : 0.03);
      if (semente % 2) e = encherSemPar(e, s) ?? e;
      if (e.trechos.length > 1) vezes.embaralhadas++;
      const { n } = mesaDe(e).formacao;
      for (let passos = 0; !e.fim; passos++) {
        // Um par sai a cada 2 passos, no máximo: a que devolve e a que tira.
        expect(passos).toBeLessThan(n);
        const dica = dicaDe(e);
        expect(dica).not.toBeNull();
        if (!dica!.mesa.length) vezes.devolver++;
        e = seguirDica(e);
      }
      expect(carimbosDe(e)).toHaveLength(n / 2);
      vezes.limpas++;
    }
    expect(vezes.devolver).toBeGreaterThan(5);
    expect(vezes.embaralhadas).toBeGreaterThan(5);
    if (LONGO) console.log('Desenhos únicos:', vezes);
  });
});

/** A mesma partida contada de outro jeito: uma foto inteira da mesa a cada passo. */
class Espelho {
  private fotos: { faces: number[]; resta: number[]; espaco: number[]; carimbos: number[] }[] = [];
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
  pegar(i: number) {
    const { faces, resta, espaco, carimbos } = this.foto;
    const par = espaco.find((g) => faces[g] === faces[i]);
    this.fotos.push({
      faces,
      resta: resta.map((v, k) => (k === i ? 0 : v)),
      espaco: par === undefined ? [...espaco, i] : espaco.filter((g) => g !== par),
      carimbos: par === undefined ? carimbos : [...carimbos, faces[i]],
    });
    this.antes = null;
  }
  devolver(i: number) {
    const { resta, espaco } = this.foto;
    this.fotos.push({ ...this.foto, resta: resta.map((v, k) => (k === i ? 1 : v)), espaco: espaco.filter((g) => g !== i) });
  }
  rearranjar(e: EstadoDoMahjong) {
    this.fotos.push({ ...vista(e), carimbos: this.foto.carimbos });
    this.rearranjos++;
    this.antes = null;
  }
  recomecar() {
    if (this.fotos.length === 1) return;
    this.antes = { fotos: this.fotos, dicas: this.dicas, rearranjos: this.rearranjos };
    this.fotos = [this.fotos[0]];
    this.dicas = this.rearranjos = 0;
  }
  desfazer() {
    if (this.fotos.length > 1) this.fotos.pop();
    else {
      this.fotos = this.antes!.fotos;
      this.dicas += this.antes!.dicas;
      this.rearranjos += this.antes!.rearranjos;
      this.antes = null;
    }
  }
}

/** Uma ação ao acaso, aplicada na partida e no espelho. */
function acaoAoAcaso(e: EstadoDoMahjong, espelho: Espelho, s: Sorteio, agora: number): EstadoDoMahjong {
  const m = mesaDe(e);
  const sorte = s();
  if (sorte < 0.04) return agir(e, { tipo: 'pausar' }, agora);
  if (sorte < 0.08) return agir(e, { tipo: 'continuar' }, agora);
  if (sorte < 0.12) {
    espelho.dicas++;
    return agir(e, { tipo: 'dica' }, agora);
  }
  if (sorte < 0.14) {
    espelho.recomecar();
    return agir(e, { tipo: 'recomecar' }, agora);
  }
  if (sorte < 0.24 && podeDesfazer(e)) {
    espelho.desfazer();
    return agir(e, { tipo: 'desfazer' }, agora);
  }
  const vale = livres(m.formacao, m.resta).filter((i) => oQueFaz(m, i) !== 'cheio');
  if (m.espaco.length && (sorte < 0.32 || !vale.length)) {
    const i = m.espaco[Math.floor(s() * m.espaco.length)];
    espelho.devolver(i);
    return agir(e, { tipo: 'devolver', i }, agora);
  }
  if (sorte > 0.98 || !vale.length) {
    const depois = agir(e, { tipo: 'rearranjar', semente: Math.floor(s() * 2 ** 32) }, agora);
    espelho.rearranjar(depois);
    return depois;
  }
  // Quem joga prefere fechar o par.
  const fecham = vale.filter((i) => oQueFaz(m, i) === 'par');
  const quais = fecham.length && s() < 0.8 ? fecham : vale;
  const i = quais[Math.floor(s() * quais.length)];
  espelho.pegar(i);
  return agir(e, { tipo: 'pegar', i }, agora);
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
      for (let k = 0; k < 160 && !e.fim; k++) {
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

  it('save estragado de mil jeitos: nunca lança erro, e a partida que passar segue a regra e sempre pode ser terminada', PESADO, () => {
    const s = mulberry32(2026);
    const um = <T>(l: readonly T[]) => l[Math.floor(s() * l.length)];
    const lixo = [null, true, false, 0, -1, 1, 2, 3.5, 36, 71, 1e9, 1e300, '', '0', '1', 'livre', 'diario', 'facil', 'media-ilha', '2026-12-25', 'd:2026-12-25', [], {}, [0, 1], [[0, 1]]];
    const presa = travada();
    const arrumada = agir(presa, { tipo: 'rearranjar', semente: 4 });
    const partidas = [
      nova(), jogarPelaSaida(nova(), 9), agir(jogarPelaSaida(nova(), 4), { tipo: 'recomecar' }), presa, arrumada, jogarPelaSaida(arrumada, 1), encher(nova()),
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

/** Confere a partida com a regra escrita de outro jeito e a leva até o fim, com as dicas e, sem dica, embaralhando. */
function terminar(e: EstadoDoMahjong): void {
  const { formacao } = mesaDe(e);
  for (const { faces, resta: texto, jogadas } of [...e.trechos, ...(e.recomeco?.trechos ?? [])]) {
    const resta = Uint8Array.from(texto, Number);
    const espaco = new Map<number, number>();
    for (const j of jogadas) {
      const i = j < 0 ? ~j : j;
      if (j < 0) {
        expect(espaco.get(faces[i])).toBe(i);
        espaco.delete(faces[i]);
        resta[i] = 1;
        continue;
      }
      expect(livrePelaRegra(formacao, resta, i)).toBe(true);
      resta[i] = 0;
      if (!espaco.delete(faces[i])) espaco.set(faces[i], i);
      expect(espaco.size).toBeLessThanOrEqual(ESPACOS);
    }
  }
  let fim = e;
  for (let k = 0; !fim.fim; k++) {
    expect(k, JSON.stringify(e)).toBeLessThan(500);
    fim = dicaDe(fim) ? seguirDica(fim, T0 + 3000) : agir(fim, { tipo: 'rearranjar', semente: 1 }, T0 + 3000);
  }
  expect(Number.isFinite(fim.fim.tempo)).toBe(true);
}
