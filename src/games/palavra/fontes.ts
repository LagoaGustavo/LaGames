/**
 * A fonte do Letras (OFL, já no projeto): Nunito, só o subset latin, que tem todos os acentos do
 * português (design 2.6). Registrada uma vez, quando o jogo abre. Sem ela, cai na do sistema.
 */
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url';

let registrada = false;

export function registrarFontes(): void {
  if (registrada || typeof FontFace === 'undefined') return;
  registrada = true;
  const fonte = new FontFace('Nunito Palavra', `url(${nunito}) format('woff2')`, { weight: '200 1000', display: 'swap' });
  document.fonts.add(fonte);
  fonte.load().catch(() => undefined);
}
