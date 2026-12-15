/**
 * Fontes do Papelito (OFL), só o subset latin (já tem todos os acentos do
 * português): Nunito para a palavra, números e interface; Shantell Sans para
 * títulos e celebrações. Registradas uma vez, quando o jogo abre.
 */
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url';
import shantell from '@fontsource-variable/shantell-sans/files/shantell-sans-latin-wght-normal.woff2?url';

let registradas = false;

export function registrarFontes(): void {
  if (registradas || typeof FontFace === 'undefined') return;
  registradas = true;
  const fontes = [
    new FontFace('Nunito Papelito', `url(${nunito}) format('woff2')`, { weight: '200 1000', display: 'swap' }),
    new FontFace('Shantell Papelito', `url(${shantell}) format('woff2')`, { weight: '300 800', display: 'swap' }),
  ];
  for (const fonte of fontes) {
    document.fonts.add(fonte);
    fonte.load().catch(() => undefined); // sem a fonte, cai na do sistema
  }
}
