import { describe, expect, it } from 'vitest';

/**
 * O que o servidor usa da corrida é PURO (docs/fase-6-palavra.md, decisão 3), e não traz o calendário:
 * o Worker nunca carrega as palavras do dia nem sabe em que ordem elas vêm.
 */
const FONTES = import.meta.glob<string>(['./*.ts', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true });
const NO_SERVIDOR = ['./meta.ts', './pessoas.ts', './placar.ts', './regras.ts', './tipos.ts', './visao.ts'];

const codigo = (arquivo: string) => FONTES[arquivo].replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const importa = (arquivo: string) => [...codigo(arquivo).matchAll(/from '([^']+)'/g)].map((m) => m[1]);

const PROIBIDOS: [string, RegExp][] = [
  ['relógio', /\bDate\b|\bperformance\b|\bset(Timeout|Interval)\b/],
  ['acaso', /\bMath\.random\b|\bcrypto\b/],
  ['tela e armazenamento', /\b(window|document|navigator|localStorage|sessionStorage)\b/],
];

describe('a corrida no servidor', () => {
  it.each(PROIBIDOS)('sem %s: tudo vem do contexto', (_, padrao) => {
    expect(NO_SERVIDOR.filter((arquivo) => padrao.test(codigo(arquivo)))).toEqual([]);
  });

  it('só importa o contrato da sala, o motor, os textos e as listas livres', () => {
    const deFora = new Set(NO_SERVIDOR.flatMap(importa).filter((de) => !de.startsWith('./')));
    expect([...deFora].sort()).toEqual([
      '../../../core/sala/contrato',
      '../motor/dicas',
      '../palavras/dicionario',
      '../palavras/leitor',
      '../palavras/livre',
      '../textos',
    ]);
    expect(NO_SERVIDOR.flatMap(importa).filter((de) => de.startsWith('./') && !NO_SERVIDOR.includes(`${de}.ts`))).toEqual([]);
  });
});
