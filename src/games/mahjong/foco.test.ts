import { describe, expect, it } from 'vitest';
import { ehSeta, livrePerto, pelaSeta } from './foco';
import { mulberry32 } from './motor/aleatorio';
import { FORMACOES_DA_V1 } from './motor/formacoes';
import { livre, livres, mesaCheia } from './motor/geometria';
import { encaixar } from './toque';

const FORMACOES = Object.values(FORMACOES_DA_V1).flat();
const AREA = { w: 308, h: 440 };

describe('as setas na mesa', () => {
  it.each(FORMACOES.map((f) => [f.nome, f] as const))('%s: só param em peça livre, e alcançam todas, da mesa cheia ao fim', (_, f) => {
    const e = encaixar(f, AREA);
    const resta = mesaCheia(f);
    const acaso = mulberry32(7);
    for (let l = livres(f, resta); l.length; l = livres(f, resta)) {
      const vistas = new Set<number>();
      let i = l[0];
      for (let k = 0; k < l.length; k++) {
        i = pelaSeta(f, e, resta, i, 'ArrowRight');
        vistas.add(i);
      }
      expect(vistas.size).toBe(l.length);
      for (const de of l) {
        expect(pelaSeta(f, e, resta, pelaSeta(f, e, resta, de, 'ArrowRight'), 'ArrowLeft')).toBe(de);
        for (const tecla of ['ArrowUp', 'ArrowDown']) expect(livre(f, resta, pelaSeta(f, e, resta, de, tecla))).toBe(true);
      }
      resta[l[Math.floor(acaso() * l.length)]] = 0;
    }
  });

  it('para baixo desce, enquanto há peça embaixo', () => {
    const [f] = FORMACOES;
    const e = encaixar(f, AREA);
    const resta = mesaCheia(f);
    const alta = livres(f, resta).reduce((a, b) => (e.caixas[b].y < e.caixas[a].y ? b : a));
    expect(e.caixas[pelaSeta(f, e, resta, alta, 'ArrowDown')].y).toBeGreaterThan(e.caixas[alta].y);
  });

  it('só as quatro setas contam', () => {
    expect(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].every(ehSeta)).toBe(true);
    expect(['Enter', 'Tab', 'a'].some(ehSeta)).toBe(false);
  });
});

describe('livrePerto', () => {
  const [f] = FORMACOES;
  const e = encaixar(f, AREA);

  it('a própria peça, se ainda está livre; senão, uma livre', () => {
    const resta = mesaCheia(f);
    const [primeira] = livres(f, resta);
    expect(livrePerto(f, e, resta, primeira)).toBe(primeira);
    expect(livrePerto(f, e, resta, -1)).toBe(primeira);
    resta[primeira] = 0;
    expect(livre(f, resta, livrePerto(f, e, resta, primeira))).toBe(true);
  });

  it('mesa vazia: nenhuma', () => {
    const vazia = new Uint8Array(f.n);
    expect(livrePerto(f, e, vazia, 0)).toBe(-1);
    expect(livrePerto(f, e, vazia, -1)).toBe(-1);
    expect(pelaSeta(f, e, vazia, 0, 'ArrowRight')).toBe(-1);
  });
});
