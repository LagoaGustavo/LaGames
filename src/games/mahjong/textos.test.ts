import { describe, expect, it } from 'vitest';
import { ESPACOS } from './regras';
import {
  COMO_JOGAR, diaCurto, diaEMes, duracao, falaDaDica, falaDoFolheto, falas, medida, mesEAno, nomeDaPartida, nomeDaPeca, parDe,
  recadoDaDica, textoDasDicas, textoDoMes, textoDosPares, textoDosRearranjos, tituloDoFolheto, vaosDoMes,
} from './textos';

describe('textos', () => {
  it('contagens', () => {
    expect(textoDosPares(24)).toBe('24 pares');
    expect(textoDosPares(1)).toBe('1 par');
    expect(medida(36)).toBe('36 pares');
    expect(textoDasDicas(0)).toBe('Sem dica');
    expect(textoDasDicas(1)).toBe('1 dica');
    expect(textoDasDicas(2)).toBe('2 dicas');
    expect(textoDosRearranjos(1)).toBe('Embaralhou 1 vez');
  });

  it('a aula diz quantas cabem no espaço', () => {
    expect(COMO_JOGAR[2].titulo).toBe(`Cabem ${ESPACOS} no espaço.`);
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
    expect(falaDoFolheto('2026-12-23', 'Galo')).toBe('Folheto de 23 de dezembro. No meio: Galo.');
    expect(falaDoFolheto(null, 'Lua')).toBe('Folheto do jogo livre. No meio: Lua.');
    expect(textoDoMes(0, true)).toBe('Nenhum folheto neste mês. Os dias tracejados ainda podem ser jogados.');
    expect(textoDoMes(1, false)).toBe('1 folheto neste mês.');
  });

  it('a dica diz o que fazer com as peças marcadas', () => {
    const nome = (i: number) => ['Galo', 'Galo', 'Lua'][i];
    const casos = [
      [{ mesa: [0, 1], espaco: -1 }, 'Par de Galo', 'Par de Galo.'],
      [{ mesa: [0], espaco: 1 }, 'Par de Galo', 'Par de Galo. Uma está no espaço.'],
      [{ mesa: [2], espaco: -1 }, 'Pegue esta.', 'Pegue Lua.'],
      [{ mesa: [], espaco: 2 }, 'Devolva esta.', 'Devolva Lua, que está no espaço.'],
    ] as const;
    for (const [dica, recado, fala] of casos) {
      expect(recadoDaDica(dica, nome)).toBe(recado);
      expect(falaDaDica(dica, nome)).toBe(fala);
    }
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
    expect(falas.guardou('Galo', 3, 4)).toBe('Galo no espaço, 3 de 4.');
    expect(falas.devolveu('Galo')).toBe('Galo de volta à mesa.');
    expect(falas.desfez(13)).toBe('Jogada desfeita. 13 pares.');
    expect(falas.presa('Galo')).toBe('Galo: peça presa.');
  });
});
