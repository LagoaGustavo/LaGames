import { describe, expect, it } from 'vitest';
import { LETRAS, PALAVRAS_DO_JOGO, letrasQueFaltam, montarPalavra } from './letras';
import { APELIDO_DA_MANILHA, CARTAS, NAIPES, SIMBOLOS, face, faces, lerCarta, marcacaoDosSimbolos } from './pecas';
import { bordaAspera, sorteioComSemente } from './tinta';

const ids = new Set(SIMBOLOS.map((s) => s.id));

describe('as 40 faces', () => {
  it('são 40, sem 8, 9 e 10', () => {
    const lista = faces();
    expect(lista).toHaveLength(40);
    expect(new Set(lista.map((f) => f.carta)).size).toBe(40);
    for (const { carta } of lista) expect(carta).toMatch(/^[4567QJKA23][oecp]$/);
  });

  it('todas diferentes', () => {
    const receitas = faces().map((f) => JSON.stringify(f.pecas));
    expect(new Set(receitas).size).toBe(40);
  });

  it('cada uma usa só nomes que existem em SIMBOLOS', () => {
    for (const f of faces()) {
      expect(f.usos.length).toBeGreaterThan(0);
      for (const uso of f.usos) expect(ids.has(uso), `${f.carta} usa ${uso}`).toBe(true);
      expect(new Set(f.pecas.map((p) => p.simbolo))).toEqual(new Set(f.usos));
    }
  });

  it('com a faixa de manilha também', () => {
    for (const carta of CARTAS) {
      const f = face(carta, { faixa: true });
      for (const uso of f.usos) expect(ids.has(uso), `${carta} (faixa) usa ${uso}`).toBe(true);
      expect(f.usos).toContain('tc-faixa');
    }
  });

  it('índice único no canto de cima à esquerda: valor 30% e naipe 20% da largura', () => {
    for (const f of faces()) {
      const [valor, naipe] = f.pecas.slice(-2);
      expect(valor!.h).toBe(30);
      expect(valor!.x).toBeLessThan(10);
      expect(valor!.y).toBeLessThan(10);
      expect(naipe!.w).toBe(20);
    }
  });

  it('nenhuma peça sai da carta, a não ser o recorte das figuras', () => {
    for (const carta of CARTAS) {
      for (const f of [face(carta), face(carta, { faixa: true })]) {
        for (const p of f.pecas) {
          if (p.recortar) continue;
          expect(p.x, `${carta} ${p.simbolo}`).toBeGreaterThanOrEqual(0);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.x + p.w).toBeLessThanOrEqual(100);
          expect(p.y + p.h).toBeLessThanOrEqual(140);
        }
      }
    }
  });

  it('carta que não existe dá face vazia', () => {
    expect(face('virada').pecas).toEqual([]);
    expect(face('8c').pecas).toEqual([]);
    expect(lerCarta('10p')).toBeNull();
  });
});

describe('símbolos', () => {
  it('ids únicos e com o prefixo do Truco', () => {
    expect(ids.size).toBe(SIMBOLOS.length);
    for (const id of ids) expect(id.startsWith('tc-')).toBe(true);
  });

  it('a marcação tem cada símbolo uma vez, o recorte e a tinta falhada', () => {
    const marcacao = marcacaoDosSimbolos();
    for (const id of ids) expect(marcacao.split(`id="${id}"`)).toHaveLength(2);
    expect(marcacao).toContain('id="tc-recorte-carta"');
    expect(marcacao).toContain('id="tc-tinta-falhada"');
    expect(marcacao).toContain('id="tc-tinta-falhada-forte"');
    expect(marcacao).not.toContain('feTurbulence');
  });

  it('sem copo nem bebida: nada de copo, cerveja ou caneca nos desenhos', () => {
    expect(marcacaoDosSimbolos()).not.toMatch(/copo|cerveja|caneca/i);
  });

  it('sem fogo entre as peças: as chamas do zap são do estilo Naipe vivo (componentes/manilhas/), não da carta', () => {
    expect([...ids].filter((id) => /fogo|chama/.test(id))).toEqual([]);
  });
});

describe('letras dos carimbos', () => {
  it('todas as palavras do jogo têm as suas letras', () => {
    for (const palavra of PALAVRAS_DO_JOGO) expect(letrasQueFaltam(palavra), palavra).toEqual([]);
    for (const naipe of NAIPES) expect(letrasQueFaltam(APELIDO_DA_MANILHA[naipe])).toEqual([]);
  });

  it('o alfabeto do design 2.8 está completo', () => {
    for (const letra of 'TRUCO!SEINVDZAMFHLP') expect(LETRAS[letra], letra).toBeDefined();
  });

  it('montar põe as letras lado a lado e o til acima', () => {
    const truco = montarPalavra('TRUCO!');
    expect(truco.letras).toHaveLength(6);
    expect(truco.topo).toBe(0);
    expect(truco.largura).toBe(84 + 84 + 84 + 80 + 84 + 28 + 5 * 12);
    const mao = montarPalavra('MÃO DE ONZE');
    expect(mao.topo).toBeLessThan(0);
    expect(mao.letras.some((l) => l.simbolo === 'tc-l-til')).toBe(true);
    expect(mao.letras.filter((l) => l.simbolo.startsWith('tc-l-') && l.simbolo !== 'tc-l-til')).toHaveLength(9);
    for (const l of mao.letras) expect(ids.has(l.simbolo)).toBe(true);
  });

  it('letra que falta é apontada', () => {
    expect(letrasQueFaltam('XUXA')).toEqual(['X']);
  });
});

describe('tinta', () => {
  it('o sorteio com semente se repete', () => {
    const a = sorteioComSemente(11);
    const b = sorteioComSemente(11);
    const sa = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(sa);
    for (const n of sa) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });

  it('a borda áspera é sempre a mesma para a mesma semente', () => {
    expect(bordaAspera(0, 0, 300, 160, 16, 5, 3)).toBe(bordaAspera(0, 0, 300, 160, 16, 5, 3));
    expect(bordaAspera(0, 0, 300, 160, 16, 5, 3)).not.toBe(bordaAspera(0, 0, 300, 160, 16, 5, 4));
    expect(bordaAspera(0, 0, 300, 160)).toMatch(/^M[\d. L-]+ Z$/);
  });
});
