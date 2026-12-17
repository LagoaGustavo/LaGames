/**
 * Fonte do Sudoku (OFL): Atkinson Hyperlegible Next, só o subset latin (já tem todos os
 * acentos do português), nos números e na interface (design 2.7). Registrada uma vez, quando
 * o jogo abre. Sem ela, cai na do sistema.
 */
import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url';

let registrada = false;

export function registrarFontes(): void {
  if (registrada || typeof FontFace === 'undefined') return;
  registrada = true;
  const fonte = new FontFace('Atkinson Sudoku', `url(${atkinson}) format('woff2')`, { weight: '200 800', display: 'swap' });
  document.fonts.add(fonte);
  fonte.load().catch(() => undefined);
}
