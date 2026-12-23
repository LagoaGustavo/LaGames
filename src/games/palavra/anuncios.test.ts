import { describe, expect, it } from 'vitest';
import { acertoNaCorrida, fimFalado, lanceFalado, linhaFalada, rascunhoFalado } from './anuncios';
import { dicas } from './motor/dicas';
import { chave } from './palavras/leitor';
import { EM_BRANCO, escrever, tocarCasa } from './rascunho';

const lance = (grafia: string, secreta: string) => ({ grafia, dicas: dicas(chave(grafia), secreta) });
const escrito = (letras: string) => [...letras].reduce(escrever, EM_BRANCO);

describe('um palpite', () => {
  it('diz a tentativa, a palavra e as dicas, da melhor para a pior', () => {
    expect(lanceFalado(1, lance('tempo', 'canto'))).toBe('Tentativa 1 de 6, TEMPO. O no lugar. T em outro lugar. E, M e P não estão.');
    expect(lanceFalado(2, lance('manto', 'canto'))).toBe('Tentativa 2 de 6, MANTO. A, N, T e O no lugar. M não está.');
    expect(lanceFalado(1, lance('festa', 'junco'))).toBe('Tentativa 1 de 6, FESTA. F, E, S, T e A não estão.');
  });

  it('acertou', () => {
    expect(lanceFalado(3, lance('canto', 'canto'))).toBe('Acertou: CANTO, em 3 de 6.');
    expect(lanceFalado(1, lance('lápis', 'lapis'))).toBe('Acertou: LÁPIS, em 1 de 6.');
  });

  it('letra repetida com dicas diferentes diz qual é', () => {
    expect(lanceFalado(1, lance('arara', 'barco'))).toBe('Tentativa 1 de 6, ARARA. 1º A e 1º R em outro lugar. 2º A, 2º R e 3º A não estão.');
    expect(lanceFalado(1, lance('tanto', 'canto'))).toBe('Tentativa 1 de 6, TANTO. A, N, 2º T e O no lugar. 1º T não está.');
  });

  it('repetida com a mesma dica: quantas são ou, se não está, uma vez só', () => {
    expect(lanceFalado(1, lance('arara', 'canoa'))).toMatch(/^Tentativa 1 de 6, ARARA\. /);
    expect(lanceFalado(2, lance('massa', 'passo'))).toBe('Tentativa 2 de 6, MASSA. 1º A e os 2 S no lugar. M e 2º A não estão.');
    expect(lanceFalado(1, lance('cocos', 'pinta'))).toBe('Tentativa 1 de 6, COCOS. C, O e S não estão.');
  });

  it('Á e A são a mesma letra', () => {
    expect(lanceFalado(1, lance('prata', 'pinta'))).toBe('Tentativa 1 de 6, PRATA. P, T e 2º A no lugar. R e 1º A não estão.');
    expect(lanceFalado(1, lance('maçãs', 'canto'))).toBe('Tentativa 1 de 6, MAÇÃS. 1º A no lugar. Ç em outro lugar. M, 2º Ã e S não estão.');
    expect(lanceFalado(1, lance('maçãs', 'pinto'))).toBe('Tentativa 1 de 6, MAÇÃS. M, A, Ç, Ã e S não estão.');
  });
});

describe('as linhas da grade', () => {
  it('a da vez: o que já foi escrito e quanto falta', () => {
    expect(rascunhoFalado(EM_BRANCO)).toBe('Linha da vez, faltam 5');
    expect(rascunhoFalado(escrito('can'))).toBe('C, A, N, faltam 2');
    expect(rascunhoFalado(escrito('cant'))).toBe('C, A, N, T, falta 1');
    expect(rascunhoFalado(escrito('canto'))).toBe('C, A, N, T, O');
  });

  it('com uma casa vazia no meio, ou uma letra escolhida para trocar', () => {
    expect(rascunhoFalado({ casas: ['c', '', 'n', '', ''], tocada: null })).toBe('C, vazia, N, faltam 3');
    expect(rascunhoFalado(tocarCasa(escrito('conto'), 1))).toBe('C, O escolhida, N, T, O');
  });

  it('respondida, esperando a sala, da vez e livre', () => {
    expect(linhaFalada(1, lance('tempo', 'canto'), null, null)).toMatch(/^Tentativa 1 de 6, TEMPO\./);
    expect(linhaFalada(2, undefined, 'tanto', null)).toBe('TANTO, esperando a resposta');
    expect(linhaFalada(2, undefined, null, escrito('ta'))).toBe('T, A, faltam 3');
    expect(linhaFalada(6, undefined, null, null)).toBe('Linha livre');
  });
});

describe('na corrida', () => {
  it('o acerto já diz como fica o progresso', () => {
    expect(acertoNaCorrida(3, lance('livro', 'livro'), 4, 10)).toBe('Acertou: LIVRO, em 3 de 6. 4 de 10.');
  });

  it('o fim: quem ganhou, em quanto tempo e em que lugar fiquei', () => {
    expect(fimFalado('Bia ganhou!', '10 palavras em 8:12', { lugar: 2, certas: 7 })).toBe('Bia ganhou! 10 palavras em 8:12. Você ficou em 2º lugar, com 7.');
    expect(fimFalado('Bia ficou na frente!', 'Parou em 7 de 10 palavras: 10 minutos sem palpite.', null)).toBe('Bia ficou na frente! Parou em 7 de 10 palavras: 10 minutos sem palpite.');
  });
});
