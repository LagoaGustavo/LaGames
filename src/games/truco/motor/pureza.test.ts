import { describe, expect, it } from 'vitest';

/**
 * O motor do Truco é PURO (plano da Fase 5, etapa 1): não importa nada de fora da pasta `motor/`
 * (nem o contrato da sala, nem React, nem o DOM) e não usa relógio nem acaso próprios. O sorteio
 * vem de quem chama. Este teste lê o código de cada arquivo do motor e procura o que é proibido
 * (os comentários não contam).
 */
const FONTES = import.meta.glob<string>('./*.ts', { query: '?raw', import: 'default', eager: true });

const CODIGO = Object.entries(FONTES)
  .filter(([arquivo]) => !arquivo.endsWith('.test.ts'))
  .map(([arquivo, texto]) => [arquivo, semComentarios(texto)] as const);

function semComentarios(texto: string): string {
  return texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/** Tudo o que vem depois de um `from` ou de um `import '…'`. */
function importados(codigo: string): string[] {
  const deFrom = [...codigo.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const soltos = [...codigo.matchAll(/\bimport\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  return [...deFrom, ...soltos];
}

const PROIBIDOS: [string, RegExp][] = [
  ['Math.random', /\bMath\.random\b/],
  ['Date (relógio)', /\bDate\b/],
  ['performance', /\bperformance\b/],
  ['crypto', /\bcrypto\b/],
  ['setTimeout / setInterval', /\b(setTimeout|setInterval|requestAnimationFrame)\b/],
  ['DOM e armazenamento', /\b(window|document|navigator|localStorage|sessionStorage)\b/],
  ['texto que depende do idioma do aparelho', /\b(toLocale\w*|Intl)\b/],
  ['import dinâmico ou require', /\b(import\s*\(|require\s*\()/],
  ['sort sem comparador', /\.sort\(\s*\)/],
];

describe('o motor do Truco é puro', () => {
  it('acha os arquivos do motor', () => {
    const nomes = CODIGO.map(([arquivo]) => arquivo);
    for (const esperado of ['./cartas.ts', './baralho.ts', './forca.ts', './vaza.ts', './escada.ts', './mao.ts', './placar.ts', './variante.ts']) {
      expect(nomes).toContain(esperado);
    }
  });

  it('nada no motor importa de fora da pasta motor/', () => {
    for (const [arquivo, codigo] of CODIGO) {
      for (const origem of importados(codigo)) expect(origem, `${arquivo} importa ${origem}`).toMatch(/^\.\/[\w-]+$/);
    }
  });

  it.each(PROIBIDOS)('nenhum arquivo usa %s', (_, padrao) => {
    const culpados = CODIGO.filter(([, codigo]) => padrao.test(codigo)).map(([arquivo]) => arquivo);
    expect(culpados).toEqual([]);
  });

  it('as buscas funcionam (senão o teste não provaria nada)', () => {
    const ruim = semComentarios(
      "import { x } from '../regras';\nimport 'react';\nconst y = Math.random(); // Date.now()\nlista.sort();\n/* new Date() */",
    );
    expect(importados(ruim)).toEqual(['../regras', 'react']);
    expect(PROIBIDOS.find(([nome]) => nome === 'Math.random')![1].test(ruim)).toBe(true);
    expect(PROIBIDOS.find(([nome]) => nome === 'sort sem comparador')![1].test(ruim)).toBe(true);
    expect(PROIBIDOS.find(([nome]) => nome === 'Date (relógio)')![1].test(ruim)).toBe(false);
    expect('../regras').not.toMatch(/^\.\/[\w-]+$/);
  });
});
