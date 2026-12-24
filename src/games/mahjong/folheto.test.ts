import { describe, expect, it } from 'vitest';
import { DESENHOS } from './desenhos';
import { ALTURA, LARGURA, carimbos, folheto, miniatura } from './folheto';
import { FORMACOES } from './motor/formacoes';
import { NIVEIS } from './motor/niveis';

/** Uma partida de `n` pares, com desenhos repetidos como no jogo. */
const partida = (n: number) => Array.from({ length: n }, (_, k) => DESENHOS[(k * 5) % 36].id);
const PARES = [...new Set(FORMACOES.map((f) => f.n / 2))];
const quantas = (texto: string, trecho: string) => texto.split(trecho).length - 1;

describe('carimbos', () => {
  it.each(PARES)('com %i pares, cabem todos no papel, na ordem, sem encostar um no outro', (n) => {
    const ids = partida(n);
    const cs = carimbos(ids);
    expect(cs.map((c) => c.svg)).toEqual(ids.map((id) => DESENHOS.find((d) => d.id === id)!.svg));
    for (const [k, c] of cs.entries()) {
      expect(c.x).toBeGreaterThan(8);
      expect(c.x + c.w).toBeLessThan(LARGURA - 8);
      expect(c.y).toBeGreaterThan(30); // embaixo do título
      expect(c.y + c.h).toBeLessThan(ALTURA - 28); // em cima do rodapé
      for (const o of cs.slice(k + 1)) {
        const separados = c.x + c.w <= o.x || o.x + o.w <= c.x || c.y + c.h <= o.y || o.y + o.h <= c.y;
        expect(separados, `${k}`).toBe(true);
      }
    }
  });

  it('só o último sai grande, no meio e reto', () => {
    const cs = carimbos(partida(24));
    const ultimo = cs.pop()!;
    expect(ultimo).toMatchObject({ ultimo: true, giro: 0 });
    expect(ultimo.x + ultimo.w / 2).toBeCloseTo(LARGURA / 2);
    for (const c of cs) {
      expect(c.ultimo).toBe(false);
      expect(Math.abs(c.giro)).toBeLessThanOrEqual(3.6);
      expect(ultimo.h).toBeGreaterThan(3 * c.h);
    }
  });

  it('qualquer quantidade serve, até nenhuma', () => {
    for (let n = 0; n <= 40; n++) expect(carimbos(partida(n))).toHaveLength(n);
  });
});

describe('folheto', () => {
  const pedido = { desenhos: partida(24), nivel: 'medio', titulo: '23 de dezembro', tema: 'claro' } as const;

  it('traz o título, o nível escrito e um elemento por par, com o vermelho só no último', () => {
    const html = folheto(pedido);
    expect(html).toContain('>23 de dezembro</text>');
    expect(html).toContain('>Mahjong · Médio</text>');
    expect(quantas(html, 'class="mj-carimbo')).toBe(24);
    expect(quantas(html, 'mj-ultimo')).toBe(1);
    expect(quantas(html, '--tinta2:#9C2A14')).toBe(1);
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it('muda com a ordem, o nível e o tema', () => {
    const variacoes = [
      pedido,
      { ...pedido, desenhos: [...pedido.desenhos].reverse() },
      ...NIVEIS.flatMap((nivel) => (['claro', 'escuro'] as const).map((tema) => ({ ...pedido, nivel, tema }))).filter((p) => p.nivel !== 'medio' || p.tema !== 'claro'),
    ];
    expect(new Set(variacoes.map(folheto)).size).toBe(7);
  });

  it('com rótulo é uma imagem para o leitor de tela; sem ele, enfeite', () => {
    expect(folheto({ ...pedido, rotulo: 'Folheto de 23 de dezembro' })).toContain('role="img" aria-label="Folheto de 23 de dezembro"');
    expect(folheto(pedido)).toContain('<div class="mj-folheto" style="--tinta1:#211814;--tinta2:#211814;--face:#BFD9B4" aria-hidden="true">');
  });

  it('id desconhecido vira um carimbo liso, no lugar dele, sem pôr o texto do id na página', () => {
    const ids = ['sol', '<img onerror=x>', 'lua'];
    const cs = carimbos(ids);
    expect(cs[0].svg).toBe(DESENHOS[0].svg);
    expect(cs[1].svg).toMatch(/^<rect [^<>]*\/>$/);
    expect(cs[2].svg).toBe(DESENHOS[1].svg);
    expect(folheto({ ...pedido, desenhos: ids })).not.toContain('<img');
    expect(miniatura({ desenhos: ['sol', 'nada'], nivel: 'facil', tema: 'claro', dia: '4' })).toContain(cs[1].svg);
  });
});

describe('miniatura', () => {
  it('mostra o dia, a cor do nível e só o último desenho', () => {
    const svg = miniatura({ desenhos: ['sol', 'lua', 'galo'], nivel: 'dificil', tema: 'escuro', dia: '23/12' });
    const doId = (id: string) => DESENHOS.find((d) => d.id === id)!.svg;
    expect(svg).toContain('>23/12</text>');
    expect(svg).toContain('fill="#D99A8C"');
    expect(svg).toContain(doId('galo'));
    expect(svg).not.toContain(doId('lua'));
  });

  it('não quebra sem desenho nenhum', () => {
    expect(miniatura({ desenhos: [], nivel: 'facil', tema: 'claro', dia: '1' })).toContain('>1</text>');
  });
});
