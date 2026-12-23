import { describe, expect, it } from 'vitest';
import { chave } from '../palavras/leitor';
import { SORTEAVEIS } from '../palavras/sorteaveis';
import { dicas } from './dicas';
import { dicasDasTeclas } from './teclado';

const lances = (secreta: string, ...palpites: string[]) => palpites.map((letras) => ({ letras, dicas: dicas(letras, secreta) }));

describe('dicasDasTeclas', () => {
  it('sem palpite, nenhuma tecla tem dica', () => {
    expect(dicasDasTeclas([]).size).toBe(0);
  });

  it('a melhor dica da letra: em ERRAR × TREVO o R fica cheio, com dois R apagados na linha', () => {
    expect(Object.fromEntries(dicasDasTeclas(lances('trevo', 'errar')))).toEqual({ e: 1, r: 2, a: 0 });
  });

  it('sobe de anel para cheia, e não volta', () => {
    const teclas = (...palpites: string[]) => dicasDasTeclas(lances('canto', ...palpites)).get('n');
    expect(teclas('navio')).toBe(1);
    expect(teclas('navio', 'senta')).toBe(2);
    expect(teclas('senta', 'navio')).toBe(2);
  });

  it('nunca piora: em partidas seguidas pela lista, cada palpite só mantém ou melhora as teclas', () => {
    const chaves = SORTEAVEIS.map(chave);
    let piorou = 0;
    chaves.forEach((secreta, s) => {
      const palpites = Array.from({ length: 6 }, (_, k) => chaves[(s * 7 + k * 211) % chaves.length]);
      let antes = dicasDasTeclas([]);
      for (let n = 1; n <= palpites.length; n++) {
        const agora = dicasDasTeclas(lances(secreta, ...palpites.slice(0, n)));
        for (const [letra, dica] of antes) if ((agora.get(letra) ?? -1) < dica) piorou++;
        antes = agora;
      }
    });
    expect(piorou).toBe(0);
  });
});
