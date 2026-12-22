/**
 * Fontes do Truco (OFL, já no projeto; design 2.8), só o subset latin (tem todos os acentos do
 * português): Nunito na interface e nos nomes; Shantell Sans no placar e nos avisos a giz. Os
 * gritos e os índices das cartas não usam fonte: são desenhados (cartas/letras.ts).
 * Registradas uma vez, quando o jogo abre. Sem elas, cai na do sistema.
 */
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url';
import shantell from '@fontsource-variable/shantell-sans/files/shantell-sans-latin-wght-normal.woff2?url';

let registradas = false;

export function registrarFontes(): void {
  if (registradas || typeof FontFace === 'undefined') return;
  registradas = true;
  const fontes = [
    new FontFace('Nunito Truco', `url(${nunito}) format('woff2')`, { weight: '200 1000', display: 'swap' }),
    new FontFace('Shantell Truco', `url(${shantell}) format('woff2')`, { weight: '300 800', display: 'swap' }),
  ];
  for (const fonte of fontes) {
    document.fonts.add(fonte);
    fonte.load().catch(() => undefined);
  }
}
