/**
 * A tinta do carimbo (design 2.7): a borda áspera do bloco e a máscara de tinta falhada.
 *
 * Tudo sai de um sorteio com semente fixa: o desenho é o mesmo em todo celular e a cada vez,
 * gerado uma vez só quando o módulo carrega. Nada de filtro em tempo real (`feTurbulence`
 * pesa em celular barato): a falha é uma máscara estática, um padrão de manchas e riscos
 * repetido.
 */

/** Sorteio com semente (mulberry32): mesma semente, mesma sequência. */
export function sorteioComSemente(semente: number): () => number {
  let s = semente | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Retângulo com borda de carimbo (irregular, sempre igual pela semente). Devolve o `d`. */
export function bordaAspera(x: number, y: number, w: number, h: number, passo = 16, amplitude = 4.5, semente = 7): string {
  const sorteio = sorteioComSemente(semente);
  const tremer = () => (sorteio() * 2 - 1) * amplitude;
  const pontos: [number, number][] = [];
  const n = Math.max(1, Math.floor(w / passo));
  const m = Math.max(1, Math.floor(h / passo));
  for (let i = 0; i <= n; i++) pontos.push([x + (w * i) / n, y + tremer()]);
  for (let i = 1; i <= m; i++) pontos.push([x + w + tremer(), y + (h * i) / m]);
  for (let i = n - 1; i >= 0; i--) pontos.push([x + (w * i) / n, y + h + tremer()]);
  for (let i = m - 1; i > 0; i--) pontos.push([x + tremer(), y + (h * i) / m]);
  return 'M' + pontos.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(' L') + ' Z';
}

/** Lado do ladrilho da máscara, nas unidades do desenho do carimbo (letras de 100 de altura). */
export const LADO_DA_FALHA = 160;

/** Manchas e riscos pretos de um ladrilho (o preto apaga a tinta na máscara). */
function manchas(quantas: number, riscos: number, semente: number): string {
  const sorteio = sorteioComSemente(semente);
  let corpo = '';
  for (let i = 0; i < quantas; i++) {
    const x = sorteio() * LADO_DA_FALHA;
    const y = sorteio() * LADO_DA_FALHA;
    const r = 0.8 + sorteio() * sorteio() * 4.2;
    corpo += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;
  }
  let d = '';
  for (let i = 0; i < riscos; i++) {
    const x = sorteio() * LADO_DA_FALHA;
    const y = sorteio() * LADO_DA_FALHA;
    const comprimento = 10 + sorteio() * 26;
    const queda = (sorteio() - 0.5) * 6;
    d += `M${x.toFixed(1)} ${y.toFixed(1)} l${comprimento.toFixed(1)} ${queda.toFixed(1)}`;
  }
  return corpo + `<path d="${d}" stroke="#000" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
}

/** Ids das duas máscaras: a falha leve (todo carimbo) e a forte, de 40% (CORRO / CORREU). */
export const MASCARA_DE_TINTA = 'tc-tinta-falhada';
export const MASCARA_DE_TINTA_FORTE = 'tc-tinta-falhada-forte';

/**
 * As `<defs>` da tinta falhada, prontas para entrar uma vez na página (junto dos símbolos das
 * cartas): dois padrões de manchas e as duas máscaras. Uso: `mask="url(#tc-tinta-falhada)"`.
 */
export const DEFS_DA_TINTA = (() => {
  const padrao = (id: string, conteudo: string) =>
    `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${LADO_DA_FALHA}" height="${LADO_DA_FALHA}"><g fill="#000">${conteudo}</g></pattern>`;
  const mascara = (id: string, padraoId: string) =>
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="8000" height="8000">` +
    `<rect x="-4000" y="-4000" width="8000" height="8000" fill="#fff"/>` +
    `<rect x="-4000" y="-4000" width="8000" height="8000" fill="url(#${padraoId})"/></mask>`;
  return (
    padrao('tc-falhas-leve', manchas(34, 5, 2026)) +
    padrao('tc-falhas-forte', manchas(150, 22, 1112)) +
    mascara(MASCARA_DE_TINTA, 'tc-falhas-leve') +
    mascara(MASCARA_DE_TINTA_FORTE, 'tc-falhas-forte')
  );
})();
