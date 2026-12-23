import { describe, expect, it } from 'vitest';
import { chave } from '../palavras/leitor';
import { SORTEAVEIS } from '../palavras/sorteaveis';
import { dicas } from './dicas';
import { faltaNoPalpite } from './exigente';

const lances = (secreta: string, ...palpites: string[]) => palpites.map((letras) => ({ letras, dicas: dicas(letras, secreta) }));

describe('modo exigente', () => {
  it('sem dica nenhuma, vale tudo', () => {
    expect(faltaNoPalpite('canto', [])).toBeNull();
    expect(faltaNoPalpite('bingo', lances('teste', 'fumar'))).toBeNull();
  });

  it('a letra no lugar fica na casa', () => {
    // SENTA × CANTO: N e T no lugar, A em outro.
    const l = lances('canto', 'senta');
    expect(faltaNoPalpite('navio', l)).toEqual({ tipo: 'casa', letra: 'n', casa: 2 });
    expect(faltaNoPalpite('manga', l)).toEqual({ tipo: 'casa', letra: 't', casa: 3 });
    expect(faltaNoPalpite('tanto', l)).toBeNull();
  });

  it('a letra em outro lugar precisa aparecer, em qualquer casa', () => {
    // NAVIO × CANTO: A e O no lugar, N em outro.
    const l = lances('canto', 'navio');
    expect(faltaNoPalpite('calmo', l)).toEqual({ tipo: 'letra', letra: 'n', faltam: 1, usou: false });
    expect(faltaNoPalpite('nacho', l)).toBeNull(); // até na casa em que já se viu que não está
  });

  it('a que não está continua permitida', () => {
    expect(faltaNoPalpite('sente', lances('canto', 'senta'))).toEqual({ tipo: 'letra', letra: 'a', faltam: 1, usou: false });
    expect(faltaNoPalpite('santa', lances('canto', 'senta'))).toBeNull(); // o S já se viu que não está
  });

  it('conta as repetidas: quantas acenderam de uma vez só', () => {
    // ERRAR × CARRO: o R da 3ª casa no lugar, mais um R e o A em outro lugar.
    const l = lances('carro', 'errar');
    expect(l[0].dicas).toEqual([0, 1, 2, 1, 0]);
    expect(faltaNoPalpite('forca', l)).toEqual({ tipo: 'letra', letra: 'r', faltam: 1, usou: true });
    expect(faltaNoPalpite('barra', l)).toBeNull();
    expect(faltaNoPalpite('burro', l)).toEqual({ tipo: 'letra', letra: 'a', faltam: 1, usou: false });
    // RUGIR × TERRA: os dois R acesos, em outro lugar. Um palpite sem R nenhum deve os dois.
    expect(faltaNoPalpite('cinto', lances('terra', 'rugir'))).toEqual({ tipo: 'letra', letra: 'r', faltam: 2, usou: false });
  });

  it('a repetida que apagou não obriga a mais nada', () => {
    // ARARA × BARCO: só um A e um R acendem.
    expect(faltaNoPalpite('praia', lances('barco', 'arara'))).toBeNull();
    expect(faltaNoPalpite('barco', lances('barco', 'arara'))).toBeNull();
  });

  it('junta as dicas de todas as tentativas', () => {
    const l = lances('canto', 'casal', 'monte');
    expect(faltaNoPalpite('conto', l)).toEqual({ tipo: 'casa', letra: 'a', casa: 1 });
    expect(faltaNoPalpite('calmo', l)).toEqual({ tipo: 'casa', letra: 'n', casa: 2 });
    expect(faltaNoPalpite('canto', l)).toBeNull();
  });

  it('a secreta nunca é recusada, seja qual for o caminho até ela', () => {
    const chaves = SORTEAVEIS.map(chave);
    const recusadas = chaves.filter((secreta, s) => {
      const palpites = Array.from({ length: 5 }, (_, k) => chaves[(s * 13 + k * 97) % chaves.length]);
      return faltaNoPalpite(secreta, lances(secreta, ...palpites)) !== null;
    });
    expect(recusadas).toEqual([]);
  });
});
