import { describe, expect, it } from 'vitest';
import { areas, candidata, centros, comecar, mover, outroDedo, soltar, toque, type Gesto, type Ponto } from './gesto';
import { criarSorteio, type Sorteio } from './motor/sorteio';

const RAIOS = [74, 86, 98, 112, 120];
const TODAS = [5, 6, 7].flatMap((n) => RAIOS.map((raio) => [n, raio] as const));

/** Passa o dedo pelos pontos. */
const passar = (n: number, raio: number, pontos: (c: readonly Ponto[]) => Ponto[]): Gesto => {
  const cs = centros(n, raio);
  const [primeiro, ...resto] = pontos(cs);
  return resto.reduce(mover, comecar(cs, areas(n, raio), primeiro));
};
const entre = (a: Ponto, b: Ponto, t: number): Ponto => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

describe.each(TODAS)('%i letras, raio de %i px', (n, raio) => {
  it('liga na ordem, vizinhas ou cruzando a roda', () => {
    expect(soltar(passar(n, raio, (c) => [c[0], c[3], c[1]]))).toEqual([0, 3, 1]);
    expect(soltar(passar(n, raio, (c) => [c[0], c[1], c[2]]))).toEqual([0, 1, 2]);
  });
  it('passar reto por uma letra não a pega', () => {
    expect(soltar(passar(n, raio, (c) => [c[0], c[2]]))).toEqual([0, 2]);
  });
  it('voltar à penúltima tira a última; letra do meio do traço não repete; tremer não faz nada', () => {
    expect(soltar(passar(n, raio, (c) => [c[0], c[2], c[0]]))).toEqual([0]);
    expect(soltar(passar(n, raio, (c) => [c[0], c[2], c[4], c[0]]))).toEqual([0, 2, 4]);
    expect(soltar(passar(n, raio, (c) => [c[0], [c[0][0] + 5, c[0][1]], c[0]]))).toEqual([0]);
  });
  it('começa no vazio e entra pela primeira letra que tocar', () => {
    const g = passar(n, raio, () => [[0, 0]]);
    expect(g.traco).toEqual([]);
    expect(candidata(g)).toBe(-1);
    expect(soltar(g)).toEqual([]);
    expect(soltar(passar(n, raio, (c) => [[0, 0], c[1], c[3]]))).toEqual([1, 3]);
    // 13 px fora da bola, do lado de fora da roda: o caso que perdia a palavra inteira.
    const fora = 1 + 38 / raio;
    expect(soltar(passar(n, raio, (c) => [[c[0][0] * fora, c[0][1] * fora], c[0], c[2], c[1]]))).toEqual([0, 2, 1]);
  });
  it('soltar só acrescenta a letra que já estava à vista, e nunca tira', () => {
    const g = passar(n, raio, (c) => [c[1], c[2], entre(c[2], c[1], 0.6)]);
    expect(soltar(g).slice(0, g.traco.length)).toEqual(g.traco);
    const i = candidata(g);
    expect(soltar(g)).toEqual(i < 0 ? g.traco : [...g.traco, i]);
  });
});

it('encostar de lado e virar pega a letra; encostar e parar deixa a letra à vista', () => {
  const [n, raio] = [7, 86];
  const cs = centros(n, raio);
  const a = areas(n, raio);
  expect(a.miolo).toBeLessThan(a.anel);
  // Um ponto no anel da letra 1, do lado de dentro da roda, fora do miolo.
  const k = 1 - (a.miolo + a.anel) / 2 / raio;
  const lado: Ponto = [cs[1][0] * k, cs[1][1] * k];
  const parado = [cs[4], lado].reduce<Gesto | null>((g, p) => (g ? mover(g, p) : comecar(cs, a, p)), null)!;
  expect(parado.traco).toEqual([4]);
  expect(candidata(parado)).toBe(1);
  expect(soltar(parado)).toEqual([4, 1]);
  // Vira ali mesmo, para fora do caminho: agora ela entra de vez.
  const [ux, uy] = [cs[1][0] / raio, cs[1][1] / raio];
  const virou = mover(parado, [lado[0] - uy * 14, lado[1] + ux * 14]);
  expect(virou.traco).toEqual([4, 1]);
  expect(candidata(virou)).toBe(-1);
});

it('um toque, um arrasto que voltou e dois polegares', () => {
  const [n, raio] = [6, 98];
  const encostou = passar(n, raio, (c) => [c[2]]);
  expect([toque(encostou), outroDedo(encostou)]).toEqual([2, 'passarAVez']);
  const voltou = passar(n, raio, (c) => [c[2], c[4], c[2]]);
  expect(voltou.traco).toEqual([2]);
  expect([toque(voltou), outroDedo(voltou)]).toEqual([-1, 'ignorar']);
  const vazio = passar(n, raio, () => [[0, 0]]);
  expect([toque(vazio), outroDedo(vazio)]).toEqual([-1, 'ignorar']);
  expect(toque(passar(n, raio, (c) => [[0, 0], c[3]]))).toBe(3);
});

/** Um dedo com erro de mira, curva cortada e tremor: compara o gesto de hoje com o medido no estudo. */
function dedo(r: Sorteio, cs: readonly Ponto[], alvo: readonly number[], d: { erro: number; pressa: number; passo: number; tremor: number }): Ponto[] {
  const u = () => (r.ate(1e6) + 0.5) / 1e6;
  const normal = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const mira = alvo.map((i): Ponto => [cs[i][0] + normal() * d.erro, cs[i][1] + normal() * d.erro]);
  const fino = [mira[0]];
  for (let i = 1; i < mira.length; i++) {
    const partes = Math.max(2, Math.round(Math.hypot(mira[i][0] - mira[i - 1][0], mira[i][1] - mira[i - 1][1]) / 2));
    for (let k = 1; k <= partes; k++) fino.push(entre(mira[i - 1], mira[i], k / partes));
  }
  const j = Math.round(d.pressa * 4);
  const liso = fino.map((_, i): Ponto => {
    const t = fino.slice(Math.max(0, i - j), i + j + 1);
    return [t.reduce((s, p) => s + p[0], 0) / t.length, t.reduce((s, p) => s + p[1], 0) / t.length];
  });
  return [fino[0], ...liso.filter((_, i) => i > 0 && i % d.passo === 0), mira.at(-1)!].map(([x, y]): Ponto => [x + normal() * d.tremor, y + normal() * d.tremor]);
}

it.each([
  ['calmo', { erro: 6, pressa: 0.7, passo: 4, tremor: 0.3 }, 7, 86, 99],
  ['calmo', { erro: 6, pressa: 0.7, passo: 4, tremor: 0.3 }, 6, 112, 99.5],
  ['rápido', { erro: 8, pressa: 1.6, passo: 10, tremor: 0.3 }, 7, 86, 94],
  ['rápido', { erro: 8, pressa: 1.6, passo: 10, tremor: 0.3 }, 6, 86, 97],
  ['rápido', { erro: 8, pressa: 1.6, passo: 10, tremor: 0.3 }, 7, 112, 97],
] as const)('dedo %s: %o, %i letras, raio %i: lê certo pelo menos %f%%', (_, d, n, raio, minimo) => {
  const r = criarSorteio(n + raio);
  const cs = centros(n, raio);
  let certas = 0;
  for (let i = 0; i < 1500; i++) {
    const alvo = r.embaralhar(Array.from({ length: n }, (_, k) => k)).slice(0, 3 + r.ate(n - 2));
    const [primeiro, ...resto] = dedo(r, cs, alvo, d);
    if (soltar(resto.reduce(mover, comecar(cs, areas(n, raio), primeiro))).join() === alvo.join()) certas++;
  }
  expect((certas / 1500) * 100).toBeGreaterThanOrEqual(minimo);
}, 30_000);
