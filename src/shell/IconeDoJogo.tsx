import type { Manifesto } from '../core/jogo';

/** O ícone do jogo (o SVG do manifesto) ou, sem ele, o emoji. Decorativo: o nome vem ao lado. */
export function IconeDoJogo({ jogo, className }: { jogo: Manifesto; className: string }) {
  if (jogo.icone) return <img className={`${className} icone-do-jogo`} src={jogo.icone} alt="" aria-hidden draggable={false} />;
  return (
    <span className={className} aria-hidden>
      {jogo.emoji}
    </span>
  );
}
