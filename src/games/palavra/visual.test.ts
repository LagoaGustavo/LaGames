/**
 * As regras do visual que dá para conferir no texto do CSS e do código (docs/jogos/palavra-design.md,
 * 1, 2.4, 2.5 e 5.1): o azul é só do que a pessoa acertou, só transform e opacity se mexem, e nada do
 * Letras vaza para os outros jogos.
 */
import { describe, expect, it } from 'vitest';
import { FOLHA_SURDA_MS } from './roteiro';

// O Vitest roda em Node, mas o tsconfig do app não traz os tipos do Node (e o `?raw` entrega o .css
// vazio): por isso o `fs` vem por import dinâmico, tipado aqui.
const { readFileSync } = (await import(/* @vite-ignore */ `node:${'fs'}`)) as { readFileSync: (caminho: URL, codificacao: 'utf8') => string };
const css = readFileSync(new URL('./palavra.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const FONTES = import.meta.glob<string>(['./*.ts', './**/*.tsx', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true });

/** As regras `seletores { corpo }`, uma por seletor, sem os quadros de @keyframes. */
const semQuadros = css.replace(/@keyframes [\w-]+ \{(?:[^{}]*\{[^{}]*\})+\s*\}/g, '');
const REGRAS = [...semQuadros.matchAll(/([^{};]+)\{([^{}]*)\}/g)].flatMap(([, seletores, corpo]) =>
  seletores
    .split(/,(?![^(]*\))/)
    .map((s) => s.trim())
    .filter((s) => !s.startsWith('@'))
    .map((seletor) => ({ seletor, corpo })),
);
const quemUsa = (token: string) => REGRAS.filter(({ corpo }) => corpo.includes(`var(${token})`)).map(({ seletor }) => seletor);

describe('a cor é o prêmio', () => {
  it('--certo só na dica, na barra e na festa dela', () => {
    // Na corrida, também o meu progresso, no alto e no placar; nas estatísticas, a barra do último acerto.
    expect(quemUsa('--certo')).toEqual([
      '.pl-progresso .pl-trilha i',
      '.pl-placar .pl-eu .pl-trilha i',
      '.pl-certo::before',
      '.pl-ponte::after',
      '.pl-barra',
      '.pl-brilho',
      '.pl-faisca-certo',
      '.pl-faisca-anel',
      '.pl-no-lugar i',
      '.pl-barras .pl-ultimo',
    ]);
    expect(quemUsa('--anel')).toEqual(['.pl-outro::before', '.pl-noutro i']);
  });

  it('--festa só nas faíscas', () => {
    expect(quemUsa('--festa')).toEqual(['.pl-faisca-festa']);
  });

  it('nenhuma cor escrita fora dos tokens, a não ser o branco da faixa de luz', () => {
    const soltas = REGRAS.filter(({ seletor, corpo }) => seletor !== '.pl' && /#[\da-f]{3,8}\b|\brgba?\(|\bhsl|\boklch/i.test(corpo));
    expect(soltas.map((r) => r.seletor)).toEqual(['.pl-luz']);
  });

  it('a barra de status tem a cor do fundo, nos dois temas', () => {
    const [, claro, escuro] = /--fundo: light-dark\((#\w+), (#\w+)\)/.exec(css)!;
    expect(FONTES['./jogo.tsx']).toContain(`{ claro: '${claro}', escuro: '${escuro}' }`);
  });
});

describe('só transform e opacity se mexem', () => {
  const quadros = [...css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)].map((m) => m[1]);

  it('no CSS', () => {
    expect(quadros.length).toBeGreaterThan(3);
    const mexem = quadros.flatMap((q) => [...q.matchAll(/([\w-]+):/g)].map((m) => m[1]));
    expect(new Set(mexem)).toEqual(new Set(['opacity', 'transform']));
    const transicoes = [...css.matchAll(/transition: ([\w-]+)/g)].map((m) => m[1]);
    expect(new Set(transicoes)).toEqual(new Set(['transform', 'none']));
  });

  it('a folha volta a ouvir toques quando acaba de subir', () => {
    expect(css).toContain(`animation: pl-sobe ${FOLHA_SURDA_MS}ms`);
  });

  it('nas Web Animations', () => {
    expect(FONTES['./efeitos.ts']).toContain('transform:');
    expect(FONTES['./efeitos.ts']).not.toMatch(/\b(width|height|left|right|top|bottom|margin|filter|color|background\w*|boxShadow|borderRadius|fontSize):/);
  });
});

describe('nada vaza para os outros jogos', () => {
  it('todo seletor mora em .pl, e nenhum token vai para a raiz', () => {
    expect(REGRAS.filter(({ seletor }) => !/^(html:has\(\.pl\)( body)?$|:where\(\.pl\) |\.pl[\s[:-]|\.pl$)/.test(seletor)).map((r) => r.seletor)).toEqual([]);
    expect(REGRAS.filter(({ seletor, corpo }) => seletor.startsWith('html') && corpo.includes('--'))).toEqual([]);
  });

  it('toda classe começa com pl-, e toda classe do CSS é usada', () => {
    const doCss = new Set([...semQuadros.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]));
    expect([...doCss].filter((c) => c !== 'pl' && !c.startsWith('pl-'))).toEqual([]);
    const codigo = Object.values(FONTES).join('\n');
    expect([...doCss].filter((c) => !codigo.includes(c) && !c.startsWith('pl-faisca-'))).toEqual([]);
  });
});
