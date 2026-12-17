import { describe, expect, it } from 'vitest';

/**
 * O motor é PURO (design 7.7): nada de relógio, acaso, tela ou aparelho. Senão o puzzle
 * do dia deixa de ser o mesmo em todo celular. Este teste lê o código de cada arquivo do
 * motor e procura o que é proibido (os comentários não contam).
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
  ['new Date', /\bnew\s+Date\b/],
  ['Date.now / Date.parse / Date.UTC', /\bDate\.(now|parse|UTC)\b/],
  ['toISOString e horas em UTC', /\b(toISOString|toJSON|getUTC\w*|getTimezoneOffset)\b/],
  ['texto que depende do idioma do aparelho', /\b(toLocale\w*|Intl)\b/],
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
    for (const esperado of ['./aleatorio.ts', './avaliador.ts', './diario.ts', './gerador.ts', './niveis.ts', './tecnicas.ts']) {
      expect(nomes).toContain(esperado);
    }
  });

  it.each(PROIBIDOS)('nenhum arquivo usa %s', (_, padrao) => {
    const culpados = CODIGO.filter(([, codigo]) => padrao.test(codigo)).map(([arquivo]) => arquivo);
    expect(culpados).toEqual([]);
  });

  it('Date só aparece no diario.ts, e só para ler a data local', () => {
    for (const [arquivo, codigo] of CODIGO) {
      const usos = codigo.match(/\bDate\b/g) ?? [];
      if (arquivo === './diario.ts') {
        expect(usos.length).toBe(1); // o tipo do parâmetro de dataLocal
        expect(codigo).toMatch(/getFullYear\(\)/);
        expect(codigo).toMatch(/getMonth\(\)/);
        expect(codigo).toMatch(/getDate\(\)/);
      } else {
        expect(usos, arquivo).toEqual([]);
      }
    }
  });

  it('a busca de proibidos funciona (senão o teste não provaria nada)', () => {
    const ruim = semComentarios("const x = Math.random(); // Date.now()\nlista.sort();\n/* new Date() */");
    expect(PROIBIDOS.find(([nome]) => nome === 'Math.random')![1].test(ruim)).toBe(true);
    expect(PROIBIDOS.find(([nome]) => nome === 'sort sem comparador')![1].test(ruim)).toBe(true);
    expect(/\bDate\b/.test(ruim)).toBe(false);
  });
});
