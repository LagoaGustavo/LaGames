/**
 * A cor da barra de status do celular (o `<meta name="theme-color">`). O jogo troca com
 * `kit.corDaBarra` e o LaGames põe a sua de volta: pela função devolvida ou, se o jogo
 * esquecer, ao fechar o jogo (Hospedeiro).
 */

/** A do index.html (o fundo do LaGames). */
export const COR_DO_LAGAMES = '#14121f';

function meta(): HTMLMetaElement | null {
  if (typeof document === 'undefined') return null;
  let m = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!m) {
    m = document.createElement('meta');
    m.name = 'theme-color';
    document.head.appendChild(m);
  }
  return m;
}

/** Cada troca ganha um número: só a troca mais recente pode devolver a cor. */
let vez = 0;

export function corDaBarra(cor: string): () => void {
  const minha = ++vez;
  const m = meta();
  if (m) m.content = cor;
  return () => {
    if (minha === vez) devolverCorDaBarra();
  };
}

export function devolverCorDaBarra(): void {
  vez++;
  const m = meta();
  if (m && m.content !== COR_DO_LAGAMES) m.content = COR_DO_LAGAMES;
}
