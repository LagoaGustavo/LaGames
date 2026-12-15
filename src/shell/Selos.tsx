import { MODOS, modosDoJogo, type Manifesto } from '../core/jogo';

/** Selos 📱 / 📲 com os modos que o jogo suporta ("em breve" nos que ainda não estão prontos). */
export function Selos({ jogo }: { jogo: Manifesto }) {
  return (
    <span className="selos">
      {modosDoJogo(jogo).map((modo) => {
        const emBreve = jogo.emBreve?.includes(modo);
        return (
          <span key={modo} className="selo" title={emBreve ? `${MODOS[modo].nome} (em breve)` : MODOS[modo].nome}style={emBreve ? { opacity: 0.6 } : undefined}>
            {MODOS[modo].emoji} {MODOS[modo].nome}
            {emBreve && ' · em breve'}
          </span>
        );
      })}
    </span>
  );
}
