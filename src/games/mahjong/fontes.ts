/**
 * Fonte do Mahjong (OFL, já no projeto; design, seção 2): Nunito, só o subset latin, que já tem
 * todos os acentos do português. Registrada uma vez, quando o jogo abre. Sem ela, cai na do sistema.
 */
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url';

let registrada = false;

export function registrarFontes(): void {
  if (registrada || typeof FontFace === 'undefined') return;
  registrada = true;
  const fonte = new FontFace('Nunito Mahjong', `url(${nunito}) format('woff2')`, { weight: '200 1000', display: 'swap' });
  document.fonts.add(fonte);
  fonte.load().catch(() => undefined);
}
