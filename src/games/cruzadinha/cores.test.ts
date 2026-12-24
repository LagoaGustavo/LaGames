/** O contraste das cores nos dois temas, lidas do próprio CSS (design, seção 3). */
import { describe, expect, it } from 'vitest';
import { CORES_DAS_FLORES } from './festa';

// Sem processar CSS, o Vitest entrega o `.css?raw` vazio, e o tsconfig não traz os tipos do Node.
const { readFileSync } = (await import(/* @vite-ignore */ `node:${'fs'}`)) as { readFileSync: (caminho: URL, codificacao: 'utf8') => string };
const ler = (nome: string) => readFileSync(new URL(nome, import.meta.url), 'utf8');
const cores = new Map([...ler('./cruzadinha.css').matchAll(/--([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(([, nome, claro, escuro]) => [nome, [claro, escuro]] as const));

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const TEXTO = 4.5;
const CONTORNO = 3;

describe.each([['claro', 0], ['escuro', 1]] as const)('tema %s', (_, t) => {
  it.each([
    ['tinta', 'fundo', TEXTO], ['tinta', 'sup', TEXTO], ['suave', 'fundo', TEXTO], ['suave', 'sup', TEXTO], ['ok-t', 'ok', TEXTO], ['tinta', 'toque', TEXTO],
    ['acao-t', 'acao', TEXTO], ['acao', 'fundo', TEXTO], ['acao', 'sup', TEXTO], ['tinta', 'braco', TEXTO],
    ['borda', 'fundo', CONTORNO], ['borda', 'sup', CONTORNO], ['fio', 'fundo', CONTORNO], ['fio', 'toque', CONTORNO], ['fio', 'sup', CONTORNO],
  ] as const)('%s sobre %s', (a, b, minimo) => {
    expect(contraste(cores.get(a)![t], cores.get(b)![t])).toBeGreaterThanOrEqual(minimo);
  });
  it('a barra do celular tem a cor do fundo', () => expect(ler('./jogo.tsx')).toContain(cores.get('fundo')![t]));
});

it('a letra branca se lê em todas as cores da festa', () => {
  for (const cor of CORES_DAS_FLORES) expect(contraste('#ffffff', cor), cor).toBeGreaterThanOrEqual(TEXTO);
});
