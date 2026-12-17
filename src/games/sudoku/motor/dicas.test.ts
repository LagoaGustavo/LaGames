import { describe, expect, it } from 'vitest';
import { mulberry32 } from './aleatorio';
import { aplicarPasso } from './avaliador';
import { chaveDaDica, proximaDica, type Dica } from './dicas';
import { CAIXA, LINHA, UNIDADES, bit, contarBits, lerGrade, saoVizinhos, type Grade } from './geometria';
import { gerarPuzzle } from './gerador';
import { TECNICAS, criarEstado, type Nivel, type Passo, type Tecnica } from './tecnicas';

/** Rodadas longas só à mão: SUDOKU_LONGO=1 npm test. */
const LONGO = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SUDOKU_LONGO === '1';
const PESADO = { timeout: 60_000 };

/** Alguns puzzles de cada nível (Mestre e Especialista pesam mais: são os que mais pedem). */
const SEMENTES: Record<Nivel, number[]> = LONGO
  ? { 1: [1, 2, 3, 4, 5], 2: [1, 2, 3, 4, 5], 3: [1, 2, 3, 4, 5, 6, 7, 8], 4: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5: Array.from({ length: 30 }, (_, k) => k + 1) }
  : { 1: [1], 2: [1, 2], 3: [1, 2], 4: [1, 2, 3], 5: [1, 2, 3, 4, 5] };
const PUZZLES = (Object.entries(SEMENTES) as unknown as [string, number[]][]).flatMap(([nivel, sementes]) =>
  sementes.map((s) => {
    const r = gerarPuzzle(Number(nivel) as Nivel, s);
    return { nivel: r.nivel, pistas: lerGrade(r.pistas), solucao: lerGrade(r.solucao) };
  }),
);

/** Um tabuleiro parcial correto: as pistas e mais uma parte das casas da solução. */
function parcial(pistas: Grade, solucao: Grade, sorteio: () => number): Grade {
  const fracao = sorteio() * 0.85;
  return pistas.map((v, i) => (v || sorteio() < fracao ? solucao[i] : 0));
}

/** A dica de passo está certa: casa vazia, número da solução, eliminações honestas, trecho coerente. */
function conferirDica(dica: Dica | null, valores: Grade, solucao: Grade): Dica {
  expect(dica).not.toBeNull();
  const d = dica!;
  expect(d.tipo).not.toBe('erro');
  expect(valores[d.celula]).toBe(0);
  expect(d.digito).toBe(solucao[d.celula]);
  expect(d.base).not.toContain(d.celula);
  expect(d.unidades.length).toBeGreaterThan(0);
  for (const e of d.eliminar) {
    expect(valores[e.celula]).toBe(0);
    expect(e.mascara & bit(solucao[e.celula])).toBe(0);
  }
  if (d.tipo === 'revelar') return d;
  // Só as eliminações que ficaram já bastam: a colocação continua um "único".
  const estado = criarEstado(valores);
  const ultimo = d.passos[d.passos.length - 1];
  for (const p of d.passos.slice(0, -1)) {
    expect(p.colocar).toBeUndefined();
    aplicarPasso(estado, p);
  }
  expect(ultimo.colocar).toEqual({ celula: d.celula, digito: d.digito });
  const b = bit(d.digito);
  if (ultimo.tecnica === 'unicoNu') expect(estado.candidatos[d.celula]).toBe(b);
  else if (ultimo.tecnica === 'unicoEscondido') {
    expect(UNIDADES[ultimo.unidades[0]].filter((i) => estado.candidatos[i] & b)).toEqual([d.celula]);
  } else expect(ultimo.tecnica).toBe('ultimoQueFalta');
  expect(d.passos).toContain(d.principal);
  return d;
}

describe('proximaDica', () => {
  const { pistas, solucao } = PUZZLES[0];

  it('o número errado vem antes de tudo (o primeiro, sem dizer qual o certo)', () => {
    const valores = solucao.map((v, i) => (pistas[i] ? v : 0));
    const a = solucao.findIndex((_, i) => !pistas[i]);
    const b = solucao.findIndex((_, i) => !pistas[i] && i > a + 10);
    valores[b] = (solucao[b] % 9) + 1;
    valores[a] = (solucao[a] % 9) + 1;
    const dica = proximaDica(valores, solucao)!;
    expect(dica).toMatchObject({ tipo: 'erro', celula: a, digito: valores[a], unidades: [18 + CAIXA[a]], passos: [], principal: null });
  });

  it('tabuleiro cheio e certo: nada a dizer', () => {
    expect(proximaDica(solucao.slice(), solucao)).toBeNull();
  });

  it('nas pistas, a dica de um Fácil é um único sem eliminação', () => {
    const dica = conferirDica(proximaDica(pistas, solucao), pistas, solucao);
    expect(dica.tipo).toBe('passo');
    expect(dica.passos).toHaveLength(1);
    expect(dica.eliminar).toEqual([]);
    expect(dica.principal).toBe(dica.passos[0]);
  });

  it('em centenas de tabuleiros parciais corretos, nunca trava e nunca põe número errado', PESADO, () => {
      const sorteio = mulberry32(2026);
      let total = 0;
      let reveladas = 0;
      const tecnicas = new Set<string>();
      const porTabuleiro = LONGO ? 200 : 60;
      for (const { pistas: p, solucao: s } of PUZZLES) {
        for (let k = 0; k < porTabuleiro; k++) {
          const valores = parcial(p, s, sorteio);
          if (valores.every((v) => v > 0)) continue;
          const dica = conferirDica(proximaDica(valores, s), valores, s);
          total++;
          if (dica.tipo === 'revelar') reveladas++;
          else tecnicas.add(dica.principal!.tecnica);
        }
      }
      expect(total).toBeGreaterThan(LONGO ? 10_000 : 700);
      // O plano B é raro: as técnicas resolvem tabuleiros parciais de puzzles que elas fecham.
      expect(reveladas).toBe(0);
      expect(tecnicas.has('unicoEscondido')).toBe(true);
  });

  it('pedir e aplicar dica do começo ao fim de cada puzzle sempre responde', PESADO, () => {
      let maisLenta = 0;
      const principais = new Set<string>();
      for (const { pistas: p, solucao: s } of PUZZLES) {
        const valores = p.slice();
        while (valores.some((v) => v === 0)) {
          const t0 = performance.now();
          const dica = conferirDica(proximaDica(valores, s), valores, s);
          maisLenta = Math.max(maisLenta, performance.now() - t0);
          principais.add(dica.principal!.tecnica);
          valores[dica.celula] = dica.digito;
        }
        expect(proximaDica(valores, s)).toBeNull();
      }
      // Do Médio para cima aparecem as eliminações (o degrau 2 explica a mais difícil).
      expect([...principais]).toEqual(expect.arrayContaining(['unicoEscondido', 'travadoNaCaixa']));
      expect([...principais].some((t) => ['xWing', 'swordfish', 'xyWing', 'xyzWing', 'retanguloUnico', 'coloracaoSimples', 'xChain', 'xyChain'].includes(t))).toBe(true);
      // Meta na tela: 50 ms no celular (design 7.9); aqui, no PC, folga grande.
      expect(maisLenta).toBeLessThan(250);
  });

  it('o degrau 2 é a eliminação mais difícil; só ficam as eliminações que a colocação usa', () => {
    // Técnicas de mentira, em cima de um tabuleiro de verdade.
    const valores = pistas.slice();
    const estado = criarEstado(valores);
    const n = (i: number) => contarBits(estado.candidatos[i]);
    const alvo = [...valores.keys()].find((i) => !valores[i] && n(i) >= 2)!;
    const x = [...valores.keys()].find((i) => !valores[i] && n(i) >= 3 && !saoVizinhos(i, alvo))!;
    const y = [...valores.keys()].find((i) => i !== alvo && i !== x)!;
    const fora = (i: number) => {
      const m = estado.candidatos[i] & ~bit(solucao[i]);
      return m & -m;
    };
    const resto = estado.candidatos[x] & ~bit(solucao[x]) & ~fora(x);
    const passo = (p: Partial<Passo> & Pick<Passo, 'tecnica' | 'nivel' | 'unidades'>): Passo => ({ base: [], digitos: 1, ...p });
    const roteiro: Passo[] = [
      passo({ tecnica: 'parNu', nivel: 3, unidades: [LINHA[x]], base: [y], eliminar: [{ celula: x, mascara: fora(x) }] }),
      passo({ tecnica: 'trioNu', nivel: 3, unidades: [LINHA[alvo]], eliminar: [{ celula: alvo, mascara: fora(alvo) }] }),
      passo({ tecnica: 'travadoNaCaixa', nivel: 2, unidades: [18 + CAIXA[x]], eliminar: [{ celula: x, mascara: resto }] }),
      passo({ tecnica: 'unicoNu', nivel: 1, unidades: [0, 9, 18], colocar: { celula: alvo, digito: solucao[alvo] } }),
    ];
    let chamadas = 0;
    const falsa: Tecnica = { id: 'xWing', nivel: 4, pontos: 0, buscar: () => roteiro[chamadas++] ?? null };

    // O único nu só olha a própria casa: as eliminações em x ficam de fora.
    const nu = proximaDica(valores, solucao, [falsa])!;
    expect(nu.passos.map((p) => p.tecnica)).toEqual(['trioNu', 'unicoNu']);
    expect(nu.principal!.tecnica).toBe('trioNu');
    expect(nu.unidades).toEqual([LINHA[alvo]]);
    expect(nu.eliminar).toEqual([{ celula: alvo, mascara: fora(alvo) }]);

    // Um único escondido que olha a caixa e a casa x: todas ficam; x junta as duas máscaras.
    chamadas = 0;
    roteiro[3] = passo({ tecnica: 'unicoEscondido', nivel: 1, unidades: [18 + CAIXA[alvo]], base: [x], colocar: { celula: alvo, digito: solucao[alvo] } });
    const toda = proximaDica(valores, solucao, [falsa])!;
    expect(toda.passos.map((p) => p.tecnica)).toEqual(['parNu', 'trioNu', 'travadoNaCaixa', 'unicoEscondido']);
    // Empate de nível: a última eliminação do nível mais alto.
    expect(toda.principal!.tecnica).toBe('trioNu');
    expect(toda.base).toEqual([x, y].sort((a, b) => a - b));
    expect(toda.eliminar).toEqual(
      [
        { celula: x, mascara: fora(x) | resto },
        { celula: alvo, mascara: fora(alvo) },
      ].sort((a, b) => a.celula - b.celula),
    );

    // Sem eliminação, o degrau 2 é a própria colocação; no único nu, olha-se a caixa.
    chamadas = 3;
    roteiro[3] = passo({ tecnica: 'unicoNu', nivel: 1, unidades: [0, 9, 18], base: [y], colocar: { celula: alvo, digito: solucao[alvo] } });
    const so = proximaDica(valores, solucao, [falsa])!;
    expect(so.principal).toBe(roteiro[3]);
    expect(so.unidades).toEqual([18 + CAIXA[alvo]]);
  });

  it('plano B: sem passo, ou com passo que não confere, revela a casa com menos candidatos', () => {
    const valores = pistas.slice();
    const estado = criarEstado(valores);
    let menor = -1;
    for (let i = 0; i < 81; i++) {
      if (!valores[i]) {
        if (menor < 0 || contarBits(estado.candidatos[i]) < contarBits(estado.candidatos[menor])) menor = i;
      }
    }
    const esperado = { tipo: 'revelar', celula: menor, digito: solucao[menor], unidades: [18 + CAIXA[menor]], base: [], eliminar: [], passos: [], principal: null };
    expect(proximaDica(valores, solucao, [])).toEqual(esperado);

    const vazia = valores.findIndex((v) => !v);
    const cheia = valores.findIndex((v) => v > 0);
    const errado = (solucao[vazia] % 9) + 1;
    const ruins: Partial<Passo>[] = [
      { colocar: { celula: vazia, digito: errado } }, // número errado
      { colocar: { celula: cheia, digito: solucao[cheia] } }, // casa cheia
      {}, // passo sem efeito
      { eliminar: [] },
      { eliminar: [{ celula: vazia, mascara: bit(solucao[vazia]) }] }, // tira o certo
      { eliminar: [{ celula: vazia, mascara: 0 }] },
      { eliminar: [{ celula: cheia, mascara: 1 }] }, // tira o que não havia
    ];
    for (const ruim of ruins) {
      const falsa: Tecnica = { id: 'xyChain', nivel: 5, pontos: 0, buscar: () => ({ tecnica: 'xyChain', nivel: 5, unidades: [0], base: [], digitos: 1, ...ruim }) };
      expect(proximaDica(valores, solucao, [falsa])).toEqual(esperado);
    }
  });

  it('a chave identifica o passo', () => {
    const dica = proximaDica(pistas, solucao)!;
    expect(chaveDaDica(dica)).toBe(`passo:${dica.celula}:${dica.digito}:${dica.principal!.tecnica}`);
    expect(chaveDaDica(proximaDica(pistas, solucao, [])!)).toMatch(/^revelar:\d+:\d:$/);
  });

  it('usa as técnicas na ordem de sempre', () => {
    expect(proximaDica(pistas, solucao, TECNICAS)).toEqual(proximaDica(pistas, solucao));
  });
});
