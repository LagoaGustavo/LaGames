import { describe, expect, it } from 'vitest';

/**
 * O motor é PURO (docs/fase-8-mahjong.md, decisão 6): nada de relógio, acaso, tela ou aparelho. Senão o desafio do
 * dia deixa de ser o mesmo em todo celular. Este teste lê o código de cada arquivo do motor e
 * procura o que é proibido (os comentários não contam).
 */
const FONTES = import.meta.glob<string>('./*.ts', { query: '?raw', import: 'default', eager: true });

const CODIGO = Object.entries(FONTES)
  .filter(([arquivo]) => !arquivo.endsWith('.test.ts'))
  .map(([arquivo, texto]) => [arquivo, semComentarios(texto)] as const);

function semComentarios(texto: string): string {
  return texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const PROIBIDOS: [string, RegExp][] = [
  ['Math.random', /\bMath\.random\b/],
  ['contas que variam entre navegadores', /\bMath\.(sin|cos|tan|exp|log\w*|pow|cbrt|hypot)\b/],
  ['potência com **, que é o mesmo que Math.pow', /\*\*/],
  ['Date (a data chega em texto)', /\bDate\b/],
  ['texto que depende do idioma do aparelho', /\b(toLocale\w*|localeCompare|Intl)\b/],
  ['performance', /\bperformance\b/],
  ['crypto', /\bcrypto\b/],
  ['setTimeout / setInterval', /\b(setTimeout|setInterval|requestAnimationFrame)\b/],
  ['DOM e armazenamento', /\b(window|document|navigator|localStorage|sessionStorage)\b/],
  ['React', /from\s+['"]react/],
  ['sort sem comparador', /\.sort\(\s*\)/],
];

describe('o motor é puro', () => {
  it('acha os arquivos do motor', () => {
    const nomes = CODIGO.map(([arquivo]) => arquivo);
    for (const nome of ['aleatorio', 'desafio', 'formacoes', 'geometria', 'gerador', 'niveis', 'saida']) {
      expect(nomes).toContain(`./${nome}.ts`);
    }
  });

  it.each(PROIBIDOS)('nenhum arquivo usa %s', (_, padrao) => {
    const culpados = CODIGO.filter(([, codigo]) => padrao.test(codigo)).map(([arquivo]) => arquivo);
    expect(culpados).toEqual([]);
  });

  it('o motor só importa o próprio motor', () => {
    for (const [arquivo, codigo] of CODIGO) {
      for (const [, origem] of codigo.matchAll(/from\s+['"]([^'"]+)['"]/g)) expect(origem, arquivo).toMatch(/^\.\/\w+$/);
    }
  });

  it('a busca de proibidos funciona (senão o teste não provaria nada)', () => {
    const ruim = semComentarios("const x = Math.random(); // Date.now()\nlista.sort();\n/* new Date() */");
    expect(PROIBIDOS.find(([nome]) => nome === 'Math.random')![1].test(ruim)).toBe(true);
    expect(PROIBIDOS.find(([nome]) => nome === 'sort sem comparador')![1].test(ruim)).toBe(true);
    expect(PROIBIDOS.find(([nome]) => nome.startsWith('potência'))![1].test(semComentarios('/** x */ 2 ** 32'))).toBe(true);
    expect(PROIBIDOS.find(([nome]) => nome.startsWith('Date'))![1].test(ruim)).toBe(false); // só nos comentários
  });
});
