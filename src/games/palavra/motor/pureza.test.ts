import { describe, expect, it } from 'vitest';

/**
 * O motor é PURO (docs/fase-6-palavra.md, decisão 3): o mesmo código roda no celular e no servidor, e a
 * palavra do dia é a mesma em todo celular. Este teste lê o código e procura o que é proibido.
 */
const FONTES = import.meta.glob<string>('./*.ts', { query: '?raw', import: 'default', eager: true });

const semComentarios = (texto: string) => texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const CODIGO = Object.entries(FONTES)
  .filter(([arquivo]) => !arquivo.endsWith('.test.ts'))
  .map(([arquivo, texto]) => [arquivo, semComentarios(texto)] as const);

const PROIBIDOS: [string, RegExp][] = [
  ['relógio', /\bDate\.(now|parse)\b|\bnew\s+Date\(\s*\)|\bperformance\b|\bset(Timeout|Interval)\b|\brequestAnimationFrame\b/],
  ['acaso', /\bMath\.random\b|\bcrypto\b/],
  ['tela e armazenamento', /\b(window|document|navigator|localStorage|sessionStorage)\b/],
  ['React', /from\s+['"]react/],
  ['data no fuso ou no idioma do aparelho', /\bget(Full|Month|Date|Day|Hours|Timezone)\w*\b|\b(toLocale\w*|Intl)\b/],
  ['nada fora do motor', /from\s+['"]\.\.\//],
];

describe('o motor é puro', () => {
  it('acha os arquivos do motor', () => {
    expect(CODIGO.map(([arquivo]) => arquivo).sort()).toEqual(['./dia.ts', './dicas.ts', './exigente.ts', './teclado.ts']);
  });

  it.each(PROIBIDOS)('sem %s', (_, padrao) => {
    expect(CODIGO.filter(([, codigo]) => padrao.test(codigo)).map(([arquivo]) => arquivo)).toEqual([]);
  });

  it('dia.ts não importa nada: os scripts de ferramentas/palavra/ o abrem direto no Node', () => {
    expect(CODIGO.find(([arquivo]) => arquivo === './dia.ts')![1]).not.toMatch(/\bimport\b/);
  });
});
