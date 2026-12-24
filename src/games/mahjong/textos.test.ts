import { describe, expect, it } from 'vitest';
import {
  FOLHA_TRAVOU, diaCurto, diaEMes, duracao, falaDoFolheto, falas, medida, mesEAno, nomeDaPartida, nomeDaPeca, parDe,
  textoDaFaixa, textoDasDicas, textoDoDesfazer, textoDoMes, textoDosPares, textoDosRearranjos, tituloDoFolheto, vaosDoMes,
} from './textos';

describe('textos', () => {
  it('contagens', () => {
    expect(textoDosPares(24)).toBe('24 pares');
    expect(textoDosPares(1)).toBe('1 par');
    expect(medida(36, 'medio')).toBe('36 pares · Médio');
    expect(textoDasDicas(0)).toBe('Sem dica');
    expect(textoDasDicas(1)).toBe('1 dica');
    expect(textoDasDicas(2)).toBe('2 dicas');
    expect(textoDosRearranjos(1)).toBe('1 rearranjo');
  });

  it('a faixa e o botão contam a mesma coisa', () => {
    expect(textoDaFaixa(0)).toBe('');
    expect(textoDoDesfazer(0)).toBe('Desfazer');
    expect(textoDaFaixa(1)).toBe('Assim não dá para terminar. Desfaça.');
    expect(textoDoDesfazer(1)).toBe('Desfazer');
    expect(textoDaFaixa(3)).toBe('Assim não dá para terminar. Volte 3.');
    expect(textoDoDesfazer(3)).toBe('Voltar 3 jogadas');
    expect(FOLHA_TRAVOU.voltar(6)).toBe('Voltar 6 jogadas');
    expect(FOLHA_TRAVOU.voltar(1)).toBe('Voltar 1 jogada');
  });

  it('datas', () => {
    expect(diaEMes('2026-12-22')).toBe('22 de dezembro');
    expect(diaEMes('2027-01-01')).toBe('1º de janeiro');
    expect(diaCurto('2027-03-05')).toBe('5/3');
    expect(mesEAno(2027, 3)).toBe('março de 2027');
    expect(nomeDaPartida('2026-12-23', '2026-12-23')).toBe('Desafio do dia');
    expect(nomeDaPartida('2026-12-22', '2026-12-23')).toBe('22 de dezembro');
    expect(nomeDaPartida(null, '2026-12-23')).toBe('Jogo livre');
  });

  it('o calendário começa no domingo', () => {
    expect(vaosDoMes(2026, 12)).toBe(2); // 1º de dezembro de 2026: terça
    expect(vaosDoMes(2027, 8)).toBe(0); // domingo
  });

  it('o folheto', () => {
    expect(duracao(95_900)).toBe('1 min 35 s');
    expect(duracao(9_000)).toBe('9 s');
    expect(duracao(0)).toBe('0 s');
    expect(tituloDoFolheto(null)).toBe('Jogo livre');
    expect(tituloDoFolheto('2026-12-23')).toBe('23 de dezembro');
    expect(falaDoFolheto('2026-12-23', 'dificil', 'Galo')).toBe('Folheto de 23 de dezembro, nível Difícil. No meio: Galo.');
    expect(falaDoFolheto(null, 'facil', 'Lua')).toBe('Folheto do jogo livre, nível Fácil. No meio: Lua.');
    expect(textoDoMes(0, true)).toBe('Nenhum folheto neste mês. Os dias tracejados ainda podem ser jogados.');
    expect(textoDoMes(1, false)).toBe('1 folheto neste mês.');
  });

  it('a posição para o leitor de tela', () => {
    expect(nomeDaPeca('Galo', true, { x: 8, y: 4, z: 1 })).toBe('Galo, livre, linha 3, coluna 5, camada 2');
    expect(nomeDaPeca('Galo', true, { x: 8, y: 4, z: 1 }, true)).toBe('Galo, livre, dica, linha 3, coluna 5, camada 2');
    expect(nomeDaPeca('Lua', false, { x: 7, y: 1, z: 0 })).toBe('Lua, presa, entre as linhas 1 e 2, entre as colunas 4 e 5, camada 1');
  });

  it('o que o leitor de tela fala', () => {
    expect(parDe('Galo')).toBe('Par de Galo');
    expect(falas.par('Galo', 12)).toBe('Par de Galo. 12 pares.');
    expect(falas.par('Galo', 0)).toBe('Par de Galo. Mesa limpa.');
    expect(falas.desfez(1, 13)).toBe('Jogada desfeita. 13 pares.');
    expect(falas.desfez(4, 16)).toBe('4 jogadas desfeitas. 16 pares.');
    expect(falas.presa('Galo')).toBe('Galo: peça presa.');
  });
});
