import { describe, expect, it } from 'vitest';
import { chave } from '../palavras/leitor';
import { SORTEAVEIS } from '../palavras/sorteaveis';
import { dicas, LETRAS, type Dica } from './dicas';

const SINAIS = ['·', '○', '●'];
const desenho = (palpite: string, secreta: string) =>
  dicas(chave(palpite), chave(secreta))
    .map((d) => SINAIS[d])
    .join('');

/** A tabela da seção 6 do design. */
const TABELA: [palpite: string, secreta: string, resposta: string][] = [
  ['arara', 'barco', '○○···'],
  ['nunca', 'canto', '··●○○'],
  ['ninho', 'vinho', '·●●●●'],
  ['massa', 'sabor', '·●○··'],
  ['terra', 'certo', '○●●··'],
  ['cacau', 'carta', '●●·○·'],
  ['errar', 'terra', '○○●○·'],
  ['errar', 'trevo', '○●···'],
  ['senta', 'canto', '··●●○'],
  ['caçar', 'maçãs', '·●●●·'],
];

/**
 * A mesma regra, contada de outro jeito: letra por letra. Das casas em que o palpite tem a letra,
 * as certas são cheias; das outras, acendem as primeiras, até completar quantas a secreta tem.
 */
function outraConta(palpite: string, secreta: string): Dica[] {
  const resposta: Dica[] = [0, 0, 0, 0, 0];
  for (const letra of new Set(palpite)) {
    const casas = [0, 1, 2, 3, 4].filter((i) => palpite[i] === letra);
    const certas = casas.filter((i) => secreta[i] === letra);
    const fora = casas.filter((i) => secreta[i] !== letra);
    const total = secreta.split(letra).length - 1;
    for (const i of certas) resposta[i] = 2;
    for (const i of fora.slice(0, total - certas.length)) resposta[i] = 1;
  }
  return resposta;
}

describe('dicas', () => {
  it.each(TABELA)('%s × %s: %s', (palpite, secreta, resposta) => {
    expect(desenho(palpite, secreta)).toBe(resposta);
  });

  it('a palavra inteira, e nada em comum', () => {
    expect(desenho('lapis', 'lápis')).toBe('●●●●●');
    expect(desenho('bingo', 'teste')).toBe('·····');
  });

  it('em todos os pares da lista: duas contas diferentes concordam, e o impossível não aparece', () => {
    const chaves = SORTEAVEIS.map(chave);
    const erros: string[] = [];
    let cheias = 0;
    for (const palpite of chaves) {
      for (const secreta of chaves) {
        const a = dicas(palpite, secreta);
        const b = outraConta(palpite, secreta);
        let lugar = 0;
        let outro = 0;
        let igual = true;
        for (let i = 0; i < LETRAS; i++) {
          if (a[i] !== b[i]) igual = false;
          if (a[i] === 2) lugar++;
          else if (a[i] === 1) outro++;
        }
        // Quatro no lugar e uma em outro lugar: não há onde ela estar.
        if (!igual || (lugar === 4 && outro === 1)) erros.push(`${palpite} × ${secreta}`);
        if (lugar === LETRAS) {
          cheias++;
          if (palpite !== secreta) erros.push(`${palpite} = ${secreta}`);
        }
      }
    }
    expect(erros).toEqual([]);
    expect(cheias).toBe(chaves.length);
    // São 1,6 milhão de pares: num computador ocupado, passa dos 5 s que o Vitest espera.
  }, 60_000);
});
