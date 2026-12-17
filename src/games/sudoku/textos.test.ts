import { describe, expect, it } from 'vitest';
import { proximaDica, type Dica } from './motor/dicas';
import { bit, lerGrade } from './motor/geometria';
import { gerarPuzzle } from './motor/gerador';
import type { IdDaTecnica, Passo } from './motor/tecnicas';
import {
  NOME_DA_TECNICA,
  O_QUE_PEDE,
  dataCurta,
  oDiarioDe,
  explicar,
  ondeOlhar,
  tecnicaNaFrase,
  textoDaAnotacao,
  textoDoTempoDoNivel,
  textoDoVerificar,
  textoDoVoltar,
  textosDaDica,
} from './textos';

const sem = (texto: string) => expect(texto).not.toMatch(/undefined|NaN|null|\[object/);

describe('textos das dicas', () => {
  it('onde olhar: a unidade marcada, ou as várias', () => {
    expect(ondeOlhar([20])).toBe('Olhe a caixa marcada.');
    expect(ondeOlhar([4])).toBe('Olhe a linha marcada.');
    expect(ondeOlhar([20, 4])).toBe('Olhe a caixa e a linha marcadas.');
    expect(ondeOlhar([1, 5, 10, 16])).toBe('Olhe as 2 linhas e as 2 colunas marcadas.');
    expect(ondeOlhar([1, 12, 22])).toBe('Olhe a linha, a coluna e a caixa marcadas.');
  });

  it('cada técnica tem nome e explicação em português', () => {
    const exemplos: Record<IdDaTecnica, Partial<Passo>> = {
      ultimoQueFalta: { unidades: [3], digitos: bit(5) },
      unicoEscondido: { unidades: [20], digitos: bit(9) },
      unicoNu: { unidades: [0, 9, 18], digitos: bit(2) },
      travadoNaCaixa: { unidades: [18, 4], digitos: bit(4) },
      travadoNaLinha: { unidades: [12, 22], digitos: bit(4) },
      parNu: { unidades: [2], digitos: bit(1) | bit(7) },
      parEscondido: { unidades: [19], digitos: bit(3) | bit(8) },
      trioNu: { unidades: [11], digitos: bit(1) | bit(2) | bit(6) },
      trioEscondido: { unidades: [24], digitos: bit(4) | bit(5) | bit(9) },
      xWing: { unidades: [1, 6, 11, 15], digitos: bit(6) },
      swordfish: { unidades: [10, 13, 16, 0, 4, 7], digitos: bit(3) },
      xyWing: { unidades: [0, 18], digitos: bit(1) | bit(2) | bit(3), eliminar: [{ celula: 40, mascara: bit(3) }] },
      xyzWing: { unidades: [0, 18], digitos: bit(1) | bit(2) | bit(3), eliminar: [{ celula: 1, mascara: bit(2) }] },
      retanguloUnico: { unidades: [0, 3, 9, 13], digitos: bit(4) | bit(8) },
      coloracaoSimples: { unidades: [0, 9], digitos: bit(7) },
      xChain: { unidades: [0, 9], digitos: bit(7) },
      xyChain: { unidades: [0, 9], digitos: bit(1) | bit(5) | bit(6), eliminar: [{ celula: 30, mascara: bit(5) }] },
    };
    for (const [tecnica, extra] of Object.entries(exemplos) as [IdDaTecnica, Partial<Passo>][]) {
      const texto = explicar({ tecnica, nivel: 1, base: [], unidades: [0], digitos: 1, ...extra });
      expect(texto.length).toBeGreaterThan(20);
      sem(texto);
      expect(NOME_DA_TECNICA[tecnica]).toBeTruthy();
    }
    const passo = (tecnica: IdDaTecnica, extra: Partial<Passo>) => explicar({ tecnica, nivel: 1, base: [], unidades: [0], digitos: 1, ...extra });
    expect(passo('unicoEscondido', exemplos.unicoEscondido)).toBe('Nesta caixa, o 9 só cabe em um lugar.');
    expect(passo('travadoNaCaixa', exemplos.travadoNaCaixa)).toBe('Nesta caixa, o 4 está preso na linha 5. Então o 4 sai do resto da linha 5.');
    expect(passo('travadoNaLinha', exemplos.travadoNaLinha)).toBe('Na coluna 4, o 4 só cabe dentro desta caixa. Então o 4 sai do resto da caixa.');
    expect(passo('parNu', exemplos.parNu)).toContain('só aceitam o 1 e o 7');
    expect(passo('trioNu', exemplos.trioNu)).toContain('o 1, o 2 e o 6');
    expect(passo('xWing', exemplos.xWing)).toContain('Em duas linhas, o 6 só cabe nas mesmas duas colunas');
    expect(passo('swordfish', exemplos.swordfish)).toContain('Em três colunas, o 3 só cabe nas mesmas três linhas');
    expect(passo('xyWing', exemplos.xyWing)).toContain('a do meio tem o 1 e o 2');
    expect(passo('xyzWing', exemplos.xyzWing)).toContain('sempre com o 2');
    expect(passo('xyChain', exemplos.xyChain)).toContain('a última ser o 5');
  });

  it('erro e plano B', () => {
    const erro: Dica = { tipo: 'erro', celula: 10, digito: 3, unidades: [18], base: [], eliminar: [], passos: [], principal: null };
    expect(textosDaDica(erro)).toEqual({
      degraus: ['Tem um número errado no tabuleiro.', 'Está nesta caixa.', 'Este 3 não é o certo.'],
      tecnica: null,
    });
    const revelar: Dica = { ...erro, tipo: 'revelar', digito: 7 };
    const t = textosDaDica(revelar);
    expect(t.degraus[0]).toBe('Olhe a caixa marcada.');
    expect(t.degraus[2]).toBe('Aqui vai o 7. Esta parte pede uma técnica que ainda não sei explicar.');
  });

  it('os 3 degraus de dicas de verdade, do Fácil ao Mestre', () => {
    const vistos = new Set<string>();
    for (const nivel of [1, 2, 3, 4, 5] as const) {
      const r = gerarPuzzle(nivel, 11);
      const solucao = lerGrade(r.solucao);
      const valores = lerGrade(r.pistas);
      while (valores.some((v) => !v)) {
        const dica = proximaDica(valores, solucao)!;
        const t = textosDaDica(dica);
        for (const texto of t.degraus) sem(texto);
        if (dica.passos.length > 1) {
          expect(t.degraus[2]).toMatch(/^(Por isso|Com isso e mais \d+ eliminaç(ão|ões)), (nesta casa só sobra|na (linha|coluna) \d|na caixa desta casa)/);
          vistos.add('eliminacao');
        } else vistos.add(dica.passos[0].tecnica);
        valores[dica.celula] = dica.digito;
      }
    }
    expect([...vistos]).toEqual(expect.arrayContaining(['unicoEscondido', 'unicoNu', 'ultimoQueFalta', 'eliminacao']));
  });

  it('degrau 3 de cada colocação simples', () => {
    const base = { tipo: 'passo' as const, celula: 0, digito: 4, base: [], eliminar: [] };
    const so = (tecnica: IdDaTecnica, unidades: number[]) => {
      const passo: Passo = { tecnica, nivel: 1, unidades, base: [], digitos: bit(4), colocar: { celula: 0, digito: 4 } };
      return textosDaDica({ ...base, unidades, passos: [passo], principal: passo });
    };
    expect(so('ultimoQueFalta', [9]).degraus[2]).toBe('É a única casa vazia da coluna: falta o 4.');
    expect(so('unicoEscondido', [18]).degraus[2]).toBe('Os 4 marcados tiram o 4 das outras casas da caixa. Sobra esta.');
    expect(so('unicoNu', [18]).degraus[2]).toBe('Os números marcados já estão na linha, na coluna ou na caixa desta casa. Só sobra o 4.');
    expect(so('unicoNu', [18]).tecnica).toBe('Único nu');

    const elim = (n: number, colocacao: Passo): string => {
      const e: Passo = { tecnica: 'parNu', nivel: 3, unidades: [0], base: [], digitos: 3, eliminar: [{ celula: 1, mascara: 1 }] };
      return textosDaDica({ ...base, unidades: [0], passos: [...Array<Passo>(n).fill(e), colocacao], principal: e }).degraus[2];
    };
    const escondido = (u: number): Passo => ({ tecnica: 'unicoEscondido', nivel: 1, unidades: [u], base: [], digitos: bit(4), colocar: { celula: 0, digito: 4 } });
    expect(elim(1, escondido(20))).toBe('Por isso, na caixa desta casa, o 4 só cabe aqui.');
    expect(elim(2, escondido(4))).toBe('Com isso e mais 1 eliminação, na linha 5, o 4 só cabe aqui.');
    expect(elim(3, { ...escondido(0), tecnica: 'unicoNu' })).toBe('Com isso e mais 2 eliminações, nesta casa só sobra o 4.');
  });

  it('aviso da anotação, verificar e voltar', () => {
    expect(textoDaAnotacao(4)).toBe('Sua anotação nesta casa não tem o 4, mas ele ainda pode ir aqui.');
    expect(textoDoVerificar(0)).toBe('Tudo certo até aqui.');
    expect(textoDoVerificar(1)).toBe('1 número errado, marcado.');
    expect(textoDoVerificar(2)).toBe('2 números errados, marcados.');
    expect(textoDoVoltar(1)).toBe('desfaz 1 jogada');
    expect(textoDoVoltar(6)).toBe('desfaz 6 jogadas');
  });
});

describe('textos de fora da partida', () => {
  it('o tempo do nível: a média do jogador ou o estimado', () => {
    expect(textoDoTempoDoNivel(1, null)).toBe('costuma levar 5–10 min');
    expect(textoDoTempoDoNivel(5, null)).toBe('costuma levar 30–60 min');
    expect(textoDoTempoDoNivel(2, 11 * 60_000 + 20_000)).toBe('seu tempo: 11 min');
    expect(textoDoTempoDoNivel(2, 5_000)).toBe('seu tempo: 1 min');
    for (const n of [1, 2, 3, 4, 5] as const) sem(O_QUE_PEDE[n]);
  });

  it('a técnica no meio da frase e a data curta', () => {
    expect(tecnicaNaFrase('parNu')).toBe('par nu');
    expect(tecnicaNaFrase('ultimoQueFalta')).toBe('último que falta');
    expect(tecnicaNaFrase('xWing')).toBe('X-Wing');
    expect(tecnicaNaFrase('xyChain')).toBe('XY-Chain');
    expect(dataCurta('2026-12-17')).toBe('qui, 17 dez');
    // O diário pela metade: "ontem" só quando é mesmo de ontem.
    expect(oDiarioDe('2026-12-16', '2026-12-16')).toBe('O de ontem');
    expect(oDiarioDe('2026-12-10', '2026-12-16')).toBe('O de qui, 10 dez');
    expect(dataCurta('2027-01-03')).toBe('dom, 3 jan');
  });
});
