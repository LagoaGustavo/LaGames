import { MODOS, modosDoJogo, type Manifesto } from '../core/jogo';

/** Selos 📱 / 📲 com os modos que o jogo suporta. */
export function Selos({ jogo }: { jogo: Manifesto }) {
  return (
    <span className="selos">
      {modosDoJogo(jogo).map((modo) => (
        <span key={modo} className="selo" title={MODOS[modo].nome}>
          {MODOS[modo].emoji} {MODOS[modo].nome}
        </span>
      ))}
    </span>
  );
}
