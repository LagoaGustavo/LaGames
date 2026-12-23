import { describe, expect, it } from 'vitest';
import { andar, apagar, casaDaVez, EM_BRANCO, escrever, letrasDe, tocarCasa, type Rascunho } from './rascunho';

const com = (letras: string): Rascunho => [...letras].reduce(escrever, EM_BRANCO);
/** 'c a n _ _' com a casa tocada entre colchetes: 'c[a]n__'. */
const ver = ({ casas, tocada }: Rascunho) => casas.map((l, i) => (i === tocada ? `[${l}]` : l || '_')).join('');

describe('rascunho', () => {
  it('escreve na ordem, até 5 letras', () => {
    expect(ver(com('can'))).toBe('can__');
    expect(casaDaVez(com('can'))).toBe(3);
    const cheio = com('canto');
    expect([casaDaVez(cheio), letrasDe(cheio)]).toEqual([null, 'canto']);
    expect(escrever(cheio, 's')).toBe(cheio);
  });

  it('apaga da última para a primeira', () => {
    expect(ver(apagar(com('can')))).toBe('ca___');
    expect(apagar(EM_BRANCO)).toBe(EM_BRANCO);
  });

  it('casa tocada: a próxima letra troca só ela, e a escrita volta para o fim', () => {
    const tocada = tocarCasa(com('conto'), 1);
    expect([ver(tocada), casaDaVez(tocada)]).toEqual(['c[o]nto', 1]);
    expect(ver(escrever(tocada, 'a'))).toBe('canto');
    expect(ver(escrever(escrever(tocarCasa(com('con'), 1), 'a'), 't'))).toBe('cant_');
  });

  it('tocar de novo, ou numa casa vazia, desiste', () => {
    const tocada = tocarCasa(com('can'), 1);
    expect(ver(tocarCasa(tocada, 1))).toBe('can__');
    expect(ver(tocarCasa(tocada, 4))).toBe('can__');
    expect(ver(tocarCasa(tocada, 0))).toBe('[c]an__');
    expect(tocarCasa(EM_BRANCO, 2)).toBe(EM_BRANCO);
  });

  it('apagar a tocada deixa o buraco no lugar; a próxima letra entra nele', () => {
    const buraco = apagar(tocarCasa(com('conto'), 1));
    expect([ver(buraco), casaDaVez(buraco), letrasDe(buraco).length]).toEqual(['c_nto', 1, 4]);
    expect(ver(escrever(buraco, 'a'))).toBe('canto');
    expect(ver(apagar(buraco))).toBe('c_nt_');
  });

  it('as setas andam de letra em letra, pulam o buraco e param nas pontas', () => {
    const r = com('can');
    const [n, a, c] = [andar(r, -1), andar(andar(r, -1), -1), andar(andar(andar(r, -1), -1), -1)];
    expect([n, a, c].map(ver)).toEqual(['ca[n]__', 'c[a]n__', '[c]an__']);
    expect(andar(c, -1)).toBe(c);
    expect(ver(andar(n, 1))).toBe('can__');
    expect(andar(r, 1)).toBe(r);
    const buraco = apagar(tocarCasa(com('can'), 1));
    expect(ver(andar(andar(buraco, -1), -1))).toBe('[c]_n__');
    expect(andar(EM_BRANCO, -1)).toBe(EM_BRANCO);
  });
});
