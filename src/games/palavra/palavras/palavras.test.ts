import { describe, expect, it } from 'vitest';
import evitar from '../../../../ferramentas/palavra/criterios/evitar.txt?raw';
import bloqueadas from '../../../../ferramentas/palavra/criterios/bloqueadas.txt?raw';
import { somarDias } from '../motor/dia';
import { DIA, PRIMEIRO_DIA } from './dia';
import { existe, grafia } from './dicionario';
import { chave, lerAceitas } from './leitor';
import { LIVRE } from './livre';
import { LIVRES, palavraDoDia, sortearLivre } from './secretas';
import { SORTEAVEIS } from './sorteaveis';

const linhas = (texto: string) => texto.split(/\r?\n/).filter((l) => l && !l.startsWith('#'));
const aceitas = lerAceitas();
const doDia = DIA.map((i) => SORTEAVEIS[i]);

describe('as listas', () => {
  it('chave: sem acento, sem cedilha, em minúsculas', () => {
    expect(['LÁPIS', 'maçã', 'pôr', 'Avião'].map(chave)).toEqual(['lapis', 'maca', 'por', 'aviao']);
  });

  it('toda chave aceita tem 5 letras de a a z, e nenhuma se repete', () => {
    expect([...aceitas.keys()].filter((k) => !/^[a-z]{5}$/.test(k))).toEqual([]);
    expect(aceitas.size).toBeGreaterThan(6000);
  });

  it('toda sorteável é aceita, com a mesma grafia, e nenhuma chave se repete', () => {
    expect(SORTEAVEIS.filter((p) => aceitas.get(chave(p)) !== p)).toEqual([]);
    expect(new Set(SORTEAVEIS.map(chave)).size).toBe(SORTEAVEIS.length);
  });

  it('nenhuma sorteável é de um tema a evitar, e insulto contra grupos nem se aceita', () => {
    const itens = linhas(evitar).flatMap((l) => l.slice(l.indexOf(':') + 1).trim().split(/\s+/));
    const inteiras = new Set(itens.filter((i) => !i.endsWith('*')));
    const comecos = itens.filter((i) => i.endsWith('*')).map((i) => i.slice(0, -1));
    expect(itens.length).toBeGreaterThan(300);
    expect(SORTEAVEIS.map(chave).filter((k) => inteiras.has(k) || comecos.some((c) => k.startsWith(c)))).toEqual([]);
    expect(linhas(bloqueadas).filter((k) => aceitas.has(k))).toEqual([]);
  });

  it('no máximo 6 sorteáveis só mudam uma letra na mesma casa (_ENTE)', () => {
    const familias = new Map<string, number>();
    for (const k of SORTEAVEIS.map(chave)) {
      for (let i = 0; i < 5; i++) {
        const familia = `${k.slice(0, i)}_${k.slice(i + 1)}`;
        familias.set(familia, (familias.get(familia) ?? 0) + 1);
      }
    }
    expect([...familias].filter(([, n]) => n > 6)).toEqual([]);
  });

  it('em ordem alfabética: a lista pública não diz o que é comum nem o que é do dia', () => {
    expect([...SORTEAVEIS]).toEqual([...SORTEAVEIS].sort((a, b) => a.localeCompare(b, 'pt-BR')));
  });
});

describe('dia e livre', () => {
  it('dividem as sorteáveis sem palavra em comum, com 400 ou mais em cada', () => {
    expect(new Set(doDia).size).toBe(DIA.length);
    expect(new Set([...doDia, ...LIVRE]).size).toBe(DIA.length + LIVRE.length);
    expect(DIA.length + LIVRE.length).toBe(SORTEAVEIS.length);
    expect(DIA.length).toBeGreaterThanOrEqual(400);
    expect(LIVRE.length).toBeGreaterThanOrEqual(400);
  });

  it('a palavra do dia sai do calendário, uma por dia, e recomeça depois da última', () => {
    const todas = DIA.map((_, d) => palavraDoDia(somarDias(PRIMEIRO_DIA, d)));
    expect(todas.every((p, d) => p === chave(doDia[d]))).toBe(true);
    expect(palavraDoDia(somarDias(PRIMEIRO_DIA, DIA.length)) === todas[0]).toBe(true);
    expect(() => palavraDoDia('hoje')).toThrow();
  });

  it('o livre sorteia só do livre, sem repetir as jogadas', () => {
    expect(sortearLivre([], () => 0)).toBe(LIVRES[0]);
    expect(sortearLivre([], () => 0.999999)).toBe(LIVRES.at(-1));
    expect(sortearLivre(LIVRES.slice(0, 5), () => 0)).toBe(LIVRES[5]);
    expect(sortearLivre(LIVRES.slice(0, -1), () => 0.5)).toBe(LIVRES.at(-1));
    expect(sortearLivre(LIVRES, () => 0)).toBe(LIVRES[0]);
  });
});

describe('dicionário', () => {
  it('existe: o que se digita, sem acento', () => {
    expect(['lapis', 'gatos', 'merda', 'forca'].map(existe)).toEqual([true, true, true, true]);
    expect(['abcde', 'qwert', 'lápis', ''].map(existe)).toEqual([false, false, false, false]);
  });

  it('grafia: com o acento certo; com duas grafias, a mais comum; fora da lista, a própria chave', () => {
    expect(['lapis', 'macas', 'canto', 'zzzzz'].map(grafia)).toEqual(['lápis', 'maçãs', 'canto', 'zzzzz']);
  });
});
