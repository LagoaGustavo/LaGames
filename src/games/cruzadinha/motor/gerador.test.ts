import { describe, expect, it } from 'vitest';
import bloqueadas from '../../../../ferramentas/palavra/criterios/bloqueadas.txt?raw';
import { VERSAO_1 } from '../dados/pedidas-v1';
import { LETRAS, abrirAcervo, maisPalavras, type Letras } from './acervo';
import { conferir } from '../conferente';
import { CAIXA, dispor, gerar, misturar, montar, mostraEmVolta, primeiro } from './gerador';
import { cabe, chave, irmas } from './letras';
import { MEMORIA_VAZIA, PARTIDAS_LEMBRADAS, contarVistas, partidaLivre } from './livre';

const acervo = abrirAcervo(VERSAO_1);
const LONGO = import.meta.env.CIRANDA_LONGO === '1';

describe('acervo', () => {
  it('abre a versão 1 e acha as palavras de cada roda, contadas de outro jeito', () => {
    expect(acervo.versao).toBe(1);
    for (const letras of acervo.rodas.filter((_, i) => i % 97 === 0)) {
      const roda = acervo.roda(letras);
      expect(roda.palavras).toEqual(acervo.pedidas.filter((p) => cabe(chave(p), letras)));
      roda.palavras.forEach((p, i) => expect(roda.peso[i], p).toBe(acervo.rodas.filter((l) => cabe(chave(p), l)).length));
      expect(acervo.roda(letras)).toBe(roda);
    }
  });
  it('toda palavra pedida cabe em alguma roda, e nenhuma chave se repete', () => {
    for (const p of acervo.pedidas) expect(acervo.rodas.some((l) => cabe(chave(p), l)), p).toBe(true);
    expect(new Set(acervo.pedidas.map(chave)).size).toBe(acervo.pedidas.length);
    expect(new Set(acervo.rodas).size).toBe(acervo.rodas.length);
  });
  it('toda medida oferecida tem rodas de sobra', () => {
    for (const n of LETRAS) for (let q = 3; q <= maisPalavras(n); q++) expect(acervo.comMedida(n, q).length, `${n} letras, ${q} palavras`).toBeGreaterThanOrEqual(20);
  });
  it('nenhuma roda forma um insulto bloqueado', () => {
    const insultos = bloqueadas.split(/\r?\n/).filter((l) => l && !l.startsWith('#')).flatMap((l) => l.trim().split(/\s+/)).map(chave);
    expect(insultos.length).toBeGreaterThan(5);
    expect(acervo.rodas.filter((l) => insultos.some((k) => cabe(k, l)))).toEqual([]);
  });
});

describe('gerador', () => {
  it('em toda medida, a grade é boa pelo conferente independente, sem irmãs, e a roda não entrega nada', () => {
    let partidas = 0;
    for (const n of LETRAS)
      for (let q = 3; q <= maisPalavras(n); q++) {
        const rodas = acervo.comMedida(n, q);
        const quantas = LONGO ? rodas.length : 6;
        for (let i = 0; i < quantas; i++) {
          const roda = acervo.roda(rodas[(i * 31 + q) % rodas.length]);
          const g = gerar(roda, q, i * 7919 + q);
          if (!g) continue; // o jogo tenta outra semente; os testes do dia e do livre cobrem
          partidas++;
          expect(conferir(g, roda.letras, CAIXA), roda.letras).toEqual([]);
          expect(g.palavras).toHaveLength(q);
          const ps = g.palavras.map((w) => w.p);
          expect(ps.some((a, j) => ps.slice(j + 1).some((b) => irmas(a, b))), ps.join()).toBe(false);
          const ordem = dispor(roda, i)!;
          expect([...ordem].sort((a, b) => (a < b ? -1 : 1)).join('')).toBe(roda.letras);
          const volta = ordem + ordem;
          const contra = [...volta].reverse().join('');
          for (const k of roda.evitar) expect(volta.includes(k) || contra.includes(k), `${ordem} mostra ${k}`).toBe(false);
        }
      }
    expect(partidas).toBeGreaterThan(140);
  }, 600_000);

  it('a mesma semente dá a mesma grade; outra semente, outra', () => {
    const roda = acervo.roda(acervo.comMedida(6, 8)[0]);
    expect(gerar(roda, 8, 5)).toEqual(gerar(roda, 8, 5));
    expect(gerar(roda, 8, 5)).not.toEqual(gerar(roda, 8, 6));
  });
  it('devolve null quando a roda não tem palavras, ou quando elas não se cruzam', () => {
    expect(gerar({ letras: 'abcde', palavras: ['abcde'], peso: [1], evitar: [] }, 3, 1)).toBeNull();
    expect(gerar({ letras: 'aeioupr', palavras: ['aeioupr', 'bcd', 'fgh'], peso: [1, 1, 1], evitar: [] }, 3, 1)).toBeNull();
  });
  it('a ordem da roda evita o que mandam, lido nos dois sentidos, e desiste se não há jeito', () => {
    expect(mostraEmVolta('arct', ['tarc'])).toBe(true);
    expect(mostraEmVolta('arct', ['crat'])).toBe(true);
    expect(mostraEmVolta('arct', ['cart'])).toBe(false);
    expect(dispor({ letras: 'aaaaa', palavras: [], peso: [], evitar: ['aaaa'] }, 1)).toBeNull();
  });
  it('se uma semente não dá conta, tenta a próxima', () => {
    expect(montar({ letras: 'aaaaa', palavras: [], peso: [], evitar: ['aaaa'] }, 3, 1)).toBeNull();
    expect(primeiro((volta) => (volta === 3 ? 'deu' : null))).toBe('deu');
  });
  it('Misturar, em todas as rodas: sempre muda, e nunca mostra palavrão nem resposta', () => {
    for (const letras of acervo.rodas) {
      const roda = acervo.roda(letras);
      let ordem = dispor(roda, 1)!;
      for (let i = 0; i < 5; i++) {
        const nova = misturar(roda, ordem, i);
        expect(nova, letras).not.toBe(ordem);
        expect(mostraEmVolta(nova, roda.evitar), nova).toBe(false);
        ordem = nova;
      }
    }
    expect(misturar({ letras: 'aaaaa', palavras: [], peso: [], evitar: [] }, 'aaaaa', 1)).toBe('aaaaa');
  }, 60_000);
});

describe('jogo livre', () => {
  it('não repete roda até acabar a medida, e recomeça só ela', () => {
    const total = acervo.comMedida(5, 8).length;
    let memoria = MEMORIA_VAZIA;
    memoria = partidaLivre(acervo, 6, 6, 1, memoria).memoria;
    const daOutra = memoria.usadas[0];
    for (let i = 0; i < total; i++) memoria = partidaLivre(acervo, 5, 8, i, memoria).memoria;
    expect(new Set(memoria.usadas).size).toBe(total + 1);
    memoria = partidaLivre(acervo, 5, 8, 99, memoria).memoria;
    expect(memoria.usadas).toHaveLength(2);
    expect(memoria.usadas).toContain(daOutra);
  });
  it('lembra só as últimas partidas', () => {
    const cheia = { usadas: [], ultimas: Array.from({ length: PARTIDAS_LEMBRADAS }, (_, i) => [`p${i}`]) };
    const { memoria, grade } = partidaLivre(acervo, 6, 6, 4, cheia);
    expect(memoria.ultimas).toHaveLength(PARTIDAS_LEMBRADAS);
    expect(memoria.ultimas[0]).toEqual(['p1']);
    expect(memoria.ultimas.at(-1)).toEqual(grade.palavras.map((w) => w.p));
    expect(contarVistas([['a', 'b'], ['a']]).get('a')).toBe(2);
  });
  it.each<[Letras, number, number]>([
    [5, 4, 5],
    [6, 6, 6],
    [6, 12, 13],
    [7, 8, 6],
  ])('%i letras e %i palavras: em 60 partidas, nenhuma palavra volta mais de %i vezes', (n, q, teto) => {
    let memoria = MEMORIA_VAZIA;
    for (let i = 0; i < 60; i++) {
      const p = partidaLivre(acervo, n, q, i * 104729, memoria);
      expect(conferir(p.grade, [...p.ordem].sort((a, b) => (a < b ? -1 : 1)).join(''), CAIXA)).toEqual([]);
      memoria = p.memoria;
    }
    expect(Math.max(...contarVistas(memoria.ultimas).values())).toBeLessThanOrEqual(teto);
  }, 60_000);
});
