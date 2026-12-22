/**
 * As regras do design que valem para o desenho e o movimento das manilhas, conferidas no texto do
 * CSS e do código (o Vitest roda em Node, sem navegador): só transform e opacity animam (5.3),
 * nada pisca acima de 2 Hz (5.3), nada laranja perto do anel de dupla (2.5, regra 2). Os dois
 * estilos: Naipe vivo e Carta rara (esta, com o zap sem fogo: decisão do dono de 21/12/2026).
 */
import { describe, expect, it } from 'vitest';
import { GRADIENTES, NIVEIS, PRISMA, RADIAIS, TINTA_DA_BORDA } from './cartaRara';

// O Vitest roda em Node, mas o tsconfig do app não traz os tipos do Node (nem o `?raw` serve: sem
// processar CSS, o Vitest entrega o .css vazio). Por isso o `fs` vem por import dinâmico, tipado aqui.
const { readFileSync } = (await import(/* @vite-ignore */ `node:${'fs'}`)) as { readFileSync: (caminho: URL, codificacao: 'utf8') => string };
const ler = (caminho: string) => readFileSync(new URL(caminho, import.meta.url), 'utf8');

const naipeVivoCss = ler('../componentes/manilhas/naipe-vivo.css');
const cartaRaraCss = ler('../componentes/manilhas/carta-rara.css');
const trucoCss = ler('../truco.css');
/** O CSS dos efeitos (o laço "viva", a virada da carta, o estado parado da mão). */
const CSS_DOS_EFEITOS: Readonly<Record<string, string>> = {
  'naipe-vivo.css': naipeVivoCss,
  'carta-rara.css': cartaRaraCss,
  'manilhas.css': ler('../componentes/manilhas/manilhas.css'),
};
/** O código que monta os quadros das Web Animations. */
const CODIGO_DOS_EFEITOS: Readonly<Record<string, string>> = {
  'paDoNaipeVivo.ts': ler('../componentes/manilhas/paDoNaipeVivo.ts'),
  'paDaCartaRara.ts': ler('../componentes/manilhas/paDaCartaRara.ts'),
};
/** O código da Carta rara que desenha (as cores dos metais vêm de cartaRara.ts). */
const CODIGO_DA_CARTA_RARA: Readonly<Record<string, string>> = {
  'CartaRara.tsx': ler('../componentes/manilhas/CartaRara.tsx'),
  'paDaCartaRara.ts': CODIGO_DOS_EFEITOS['paDaCartaRara.ts']!,
  'cartaRara.ts': ler('./cartaRara.ts'),
  'carta-rara.css': cartaRaraCss,
};

/** O trecho das manilhas paradas em truco.css (o resto do arquivo tem as cores de dupla, de propósito). */
function manilhasParadas(): string {
  const css = trucoCss;
  const inicio = css.indexOf('/* ---------- Manilhas paradas');
  const fim = css.indexOf('/* ================================================================== Palavras');
  expect(inicio).toBeGreaterThan(0);
  expect(fim).toBeGreaterThan(inicio);
  return css.slice(inicio, fim);
}

/** O trecho das manilhas paradas da Carta rara em truco.css. */
function cartaRaraParada(): string {
  const trecho = manilhasParadas();
  const inicio = trecho.indexOf('/* ---------- Manilhas paradas: estilo Carta rara');
  expect(inicio).toBeGreaterThan(0);
  return trecho.slice(inicio);
}

/** Sem os comentários (`/* … *\/` e `// …`): o que vale é o código. */
const semComentarios = (texto: string) => texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/** As regras `seletor { corpo }` de um CSS sem aninhamento (os quadros de @keyframes vêm soltos). */
function regras(css: string): { seletor: string; corpo: string }[] {
  return [...semComentarios(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ seletor: m[1]!.trim(), corpo: m[2]! }));
}

/** Os blocos `@keyframes nome { … }`, com chaves equilibradas. */
function quadrosChave(css: string): { nome: string; corpo: string }[] {
  const lista: { nome: string; corpo: string }[] = [];
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    let nivel = 1;
    let i = re.lastIndex;
    while (nivel > 0 && i < css.length) {
      if (css[i] === '{') nivel++;
      else if (css[i] === '}') nivel--;
      i++;
    }
    lista.push({ nome: m[1]!, corpo: css.slice(re.lastIndex, i - 1) });
  }
  return lista;
}

/** Matiz (0–360), saturação e luminosidade (0–1). */
function hsl(r: number, g: number, b: number): [number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? ((G - B) / d + (G < B ? 6 : 0)) * 60 : max === G ? ((B - R) / d + 2) * 60 : ((R - G) / d + 4) * 60;
  return [h, s, l];
}

/** Todas as cores do texto: #rgb, #rrggbb (também %23rrggbb dentro dos SVG em data:) e rgb()/rgba(). */
function cores(texto: string): { cor: string; rgb: [number, number, number] }[] {
  const lista: { cor: string; rgb: [number, number, number] }[] = [];
  for (const m of texto.matchAll(/(?:#|%23)([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi)) {
    const hex = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join('') : m[1]!;
    lista.push({ cor: m[0], rgb: [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number] });
  }
  for (const m of texto.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) lista.push({ cor: m[0], rgb: [Number(m[1]), Number(m[2]), Number(m[3])] });
  return lista;
}

/** Laranja: matiz entre o vermelho e o mostarda, saturado e nem muito claro nem muito escuro. */
const laranja = ([r, g, b]: [number, number, number]) => {
  const [h, s, l] = hsl(r, g, b);
  return h >= 15 && h <= 40 && s >= 0.6 && l >= 0.3 && l <= 0.85;
};
/** Cor de fogo: o laranja ou o vermelho (matiz até 15° dos dois lados do 0, saturado, nem escuro nem claro). */
const fogo = (rgb: [number, number, number]) => {
  const [h, s, l] = hsl(...rgb);
  return laranja(rgb) || ((h <= 15 || h >= 345) && s >= 0.5 && l >= 0.2 && l <= 0.8);
};
const rgbDe = (cor: string) => cores(cor)[0]!.rgb;

describe('regras visuais das manilhas', () => {
  it('as cores de dupla são laranja para o teste (o teste enxerga o que deve proibir)', () => {
    expect(laranja([0xff, 0xa5, 0x52])).toBe(true); // --tc-laranja
    expect(laranja([0xa8, 0x49, 0x0b])).toBe(true); // --tc-laranja-tinta
    expect(laranja([0xf2, 0xbf, 0x2e])).toBe(false); // mostarda
    expect(laranja([0xd6, 0x2b, 0x22])).toBe(false); // vermelho do fogo
    expect(laranja([0xff, 0xf3, 0xc4])).toBe(false); // creme
    expect(hsl(0x7d, 0xb8, 0xff)[0]).toBeCloseTo(212.3, 0); // azul
    expect(hsl(0x80, 0x80, 0x80)).toEqual([0, 0, 0x80 / 255]);
    expect(hsl(0x20, 0xc0, 0x40)[0]).toBeCloseTo(132, 0);
  });

  it('nada laranja: fogo e brilho só em vermelho, mostarda, creme e aço', () => {
    for (const [nome, texto] of [
      ['naipe-vivo.css', naipeVivoCss],
      ['truco.css (manilhas paradas)', manilhasParadas()],
    ]) {
      const achadas = cores(texto);
      expect(achadas.length, nome).toBeGreaterThan(0);
      for (const { cor, rgb } of achadas) expect(laranja(rgb), `${nome}: ${cor}`).toBe(false);
    }
  });

  it('os quadros-chave do CSS só mexem em transform e opacity', () => {
    let total = 0;
    for (const [caminho, css] of Object.entries(CSS_DOS_EFEITOS)) {
      const blocos = quadrosChave(css);
      total += blocos.length;
      for (const { nome, corpo } of blocos) {
        const propriedades = [...corpo.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
        for (const p of propriedades) expect(['transform', 'opacity', 'animation-timing-function'], `${caminho} @keyframes ${nome}`).toContain(p);
      }
    }
    expect(total).toBeGreaterThan(0);
  });

  it('as transições do CSS também só mexem em transform e opacity (a virada da carta é uma)', () => {
    let total = 0;
    for (const [caminho, css] of Object.entries(CSS_DOS_EFEITOS)) {
      for (const m of css.matchAll(/transition(?:-property)?:\s*([^;}]+)/g)) {
        // Várias transições separadas por vírgula (fora dos parênteses das curvas); a 1ª palavra de cada é a propriedade.
        for (const parte of m[1]!.split(/,(?![^(]*\))/)) {
          const propriedade = parte.trim().split(/\s+/)[0];
          expect(['transform', 'opacity', 'none'], `${caminho}: ${m[0]}`).toContain(propriedade);
          total++;
        }
      }
    }
    expect(total).toBeGreaterThan(0);
  });

  it('nenhum laço do CSS dá volta em menos de meio segundo (nada pisca acima de 2 Hz)', () => {
    for (const [caminho, css] of Object.entries(CSS_DOS_EFEITOS)) {
      for (const m of css.matchAll(/animation:\s*([^;]*infinite[^;]*);/g)) {
        const tempo = /(\d*\.?\d+)(ms|s)\b/.exec(m[1]!);
        expect(tempo, m[0]).not.toBeNull();
        const ms = Number(tempo![1]) * (tempo![2] === 's' ? 1000 : 1);
        expect(ms, `${caminho}: ${m[0]}`).toBeGreaterThanOrEqual(500);
      }
    }
  });

  it('o movimento (Web Animations) nunca anima sombra, filtro, tamanho ou posição', () => {
    for (const [caminho, codigo] of Object.entries(CODIGO_DOS_EFEITOS)) {
      expect(codigo, caminho).not.toMatch(/\b(boxShadow|filter|width|height|top|left|right|bottom|margin[A-Za-z]*)\s*:/);
      expect(codigo, caminho).toMatch(/\.(animate|animar)\(/);
    }
  });
});

describe('regras visuais da Carta rara', () => {
  it('o teste enxerga o fogo: vermelho e laranja sim; rosa do prisma, mostarda e ouro não', () => {
    expect(fogo([0xd6, 0x2b, 0x22])).toBe(true); // vermelho das chamas do Naipe vivo
    expect(fogo([0xe5, 0x39, 0x35])).toBe(true); // brasa rubra
    expect(fogo([0xff, 0xa5, 0x52])).toBe(true); // --tc-laranja
    expect(fogo([0xff, 0x6f, 0xa8])).toBe(false); // o rosa do prisma
    expect(fogo([0xf2, 0xbf, 0x2e])).toBe(false); // mostarda
    expect(fogo([0x1b, 0x1b, 0x1b])).toBe(false); // tinta
  });

  it('laranja só no bronze da pica-fumo, na mão (onde não há anel de dupla)', () => {
    // O CSS: toda regra com cor laranja é só da pica-fumo (.tc-cr-f1).
    const doBronze: string[] = [];
    for (const { seletor, corpo } of regras(cartaRaraCss)) {
      if (!cores(corpo).some(({ rgb }) => laranja(rgb))) continue;
      expect(seletor, 'carta-rara.css').toMatch(/^\.tc-cr-f1$/);
      doBronze.push(seletor);
    }
    expect(doBronze).toEqual(['.tc-cr-f1']); // o teste achou o bronze
    // Os dados: fora do bronze (o gradiente e as faíscas da pica-fumo), nada laranja.
    const foraDoBronze = [
      ...Object.entries(GRADIENTES).flatMap(([nome, g]) => (nome === 'bronze' ? [] : g.paradas.map(([, cor]) => [`gradiente ${nome}`, cor] as const))),
      ...([2, 3, 4] as const).flatMap((f) => NIVEIS[f].cores.map((cor) => [`faíscas da força ${f}`, cor] as const)),
      ...Object.entries(RADIAIS).flatMap(([nome, lista]) => lista.map(([, cor]) => [`luz ${nome}`, cor] as const)),
      ...PRISMA.map((cor) => ['prisma', cor] as const),
      ...Object.values(TINTA_DA_BORDA).map((cor) => ['tinta da borda', cor] as const),
    ];
    for (const [onde, cor] of foraDoBronze) expect(laranja(rgbDe(cor)), `${onde}: ${cor}`).toBe(false);
    expect(GRADIENTES.bronze.paradas.some(([, cor]) => laranja(rgbDe(cor)))).toBe(true);
    // O código que desenha: nenhuma cor laranja escrita nele (os metais vêm dos dados acima).
    for (const nome of ['CartaRara.tsx', 'paDaCartaRara.ts'] as const) {
      for (const { cor, rgb } of cores(CODIGO_DA_CARTA_RARA[nome]!)) expect(laranja(rgb), `${nome}: ${cor}`).toBe(false);
    }
  });

  it('o zap sem fogo: nada de chama, brasa nem cor de fogo', () => {
    for (const [nome, codigo] of Object.entries(CODIGO_DA_CARTA_RARA)) {
      expect(semComentarios(codigo), nome).not.toMatch(/fogo|chama|brasa|lingua|FOGO/i);
    }
    const doZap = [...NIVEIS[4].cores, ...GRADIENTES.lendaria.paradas.map(([, cor]) => cor), ...GRADIENTES['clara-4'].paradas.map(([, cor]) => cor)];
    for (const cor of doZap) expect(fogo(rgbDe(cor)), cor).toBe(false);
    const regrasDoZap = regras(cartaRaraCss).filter((r) => r.seletor.includes('tc-cr-f4'));
    expect(regrasDoZap.length).toBeGreaterThan(0);
    for (const { seletor, corpo } of regrasDoZap) for (const { cor, rgb } of cores(corpo)) expect(fogo(rgb), `${seletor}: ${cor}`).toBe(false);
  });

  it('na mesa, a Carta rara fica toda por dentro da carta, sem fogo e sem laranja (o anel fica colado por fora)', () => {
    const parada = cartaRaraParada();
    expect(parada).toMatch(/\.tc-cr-parada::before\s*\{[^}]*inset:\s*0;/);
    expect(parada).not.toMatch(/calc\(100%|z-index:\s*-1|bottom:|top:\s*-|::after/);
    for (const f of [1, 2, 3, 4]) expect(parada).toContain(`.tc-cr-parada.tc-carta--forca-${f} {`);
    const achadas = cores(parada);
    expect(achadas.length).toBeGreaterThan(10);
    for (const { cor, rgb } of achadas) expect(fogo(rgb), `truco.css (Carta rara parada): ${cor}`).toBe(false);
    // Os 1 a 4 brilhos sob o índice, como na mão.
    for (const f of [1, 2, 3, 4]) {
      const linha = parada.split('\n').find((l) => l.startsWith(`.tc-cr-parada.tc-carta--forca-${f} `))!;
      expect(linha.match(/scale\(\.52\)/g), `força ${f}`).toHaveLength(f);
    }
  });
});
