/**
 * As cores do piso (docs/jogos/connect-design.md, seção 3), na ordem de motor/cores.ts.
 *
 * O desenho nunca usa estes valores direto: usa as variáveis de tabuleiro.css (--c0, --a0…), que
 * trocam sozinhas com o tema. Mudou uma cor aqui? paleta.test.ts diz o que escrever lá.
 */
export type Tema = 'claro' | 'escuro';

export const FUNDOS: Readonly<Record<Tema, { chao: string; casa: string }>> = {
  claro: { chao: '#EAE5DB', casa: '#F6F2EA' },
  escuro: { chao: '#1A212A', casa: '#28323E' },
};

export const PALETA: Readonly<Record<Tema, readonly string[]>> = {
  claro: ['#C93A01', '#254CE3', '#F0A620', '#348960', '#3DBEE5', '#AD6590', '#4A1A61', '#642C1F', '#8CC07E', '#A9B0AE'],
  escuro: ['#E0451B', '#3375F6', '#F7C30F', '#6DC28A', '#CED8DC', '#BE749A', '#D2AEF7', '#8D766B', '#C1FB9B', '#FFF9E3'],
};

/** O desenho do símbolo de cada cor, num quadro de 24 × 24 (a mesma ordem de CORES). */
export const SIMBOLOS: readonly string[] = [
  // bola
  'M12 3.2a8.8 8.8 0 1 0 0 17.6a8.8 8.8 0 1 0 0-17.6Z',
  // quadrado
  'M4 4H20V20H4ZM9.2 9.2V14.8H14.8V9.2Z',
  // triângulo
  'M12 2.8L22 20.4H2Z',
  // cruz
  'M8.7 2.5H15.3V8.7H21.5V15.3H15.3V21.5H8.7V15.3H2.5V8.7H8.7Z',
  // losango
  'M12 1.5L20.5 12L12 22.5L3.5 12Z',
  // coração
  'M12 21.2C4.4 15.3 2.2 12 2.2 8.4A5.2 5.2 0 0 1 12 5.9A5.2 5.2 0 0 1 21.8 8.4C21.8 12 19.6 15.3 12 21.2Z',
  // estrela
  'M12 1.6L15 8.6L22.6 9.3L16.9 14.3L18.6 21.8L12 17.8L5.4 21.8L7.1 14.3L1.4 9.3L9 8.6Z',
  // lua
  'M15.8 2.4A10 10 0 1 0 21.6 17.2A8.6 8.6 0 0 1 15.8 2.4Z',
  // ampulheta
  'M3.6 2.8H20.4L14.4 12L20.4 21.2H3.6L9.6 12Z',
  // raio
  'M14.6 1.4L4 13.6H10.6L8.8 22.6L20 9.9H13Z',
];

/** Os tons de uma cor: o caco comum, o mais claro, o mais escuro, o contorno e o símbolo. */
export interface Tons {
  caco: string;
  claro: string;
  escuro: string;
  contorno: string;
  simbolo: string;
}

const deHex = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Mistura as duas cores: `quanto` (0 a 1) da segunda. */
export function misturar(hex: string, outra: string, quanto: number): string {
  const b = deHex(outra);
  const partes = deHex(hex).map((v, i) => Math.round(v * (1 - quanto) + b[i] * quanto));
  return `#${partes.map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Luminância relativa (WCAG), de 0 a 1. */
export function luz(hex: string): number {
  const [r, g, b] = deHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste (WCAG), de 1 a 21. */
export function contraste(a: string, b: string): number {
  const x = luz(a);
  const y = luz(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const SIMBOLO_CLARO = '#FFFDF7';
const SIMBOLO_ESCURO = '#17130F';

export function tonsDe(cor: number, tema: Tema): Tons {
  const caco = PALETA[tema][cor];
  return {
    caco,
    claro: misturar(caco, '#FFFFFF', 0.05),
    escuro: misturar(caco, '#000000', 0.05),
    // No claro, o contorno escuro é o que separa as cores pálidas do chão.
    contorno: tema === 'claro' ? misturar(caco, '#1C1408', 0.52) : misturar(caco, '#FFFFFF', 0.12),
    simbolo: contraste(SIMBOLO_CLARO, caco) > contraste(SIMBOLO_ESCURO, caco) ? SIMBOLO_CLARO : SIMBOLO_ESCURO,
  };
}
