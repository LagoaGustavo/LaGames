/**
 * O cronômetro da faixa do topo: componente isolado (só ele redesenha a cada segundo),
 * calculado pelo relógio a partir do tempo guardado no estado. Escondido pela Config, some,
 * mas o tempo continua contando no estado.
 */
import { memo, useEffect, useState } from 'react';
import { formatarTempo } from '../consultas';
import type { Tempo } from '../regras';

export const Cronometro = memo(function Cronometro({ tempo, visivel, pausado }: { tempo: Tempo; visivel: boolean; pausado: boolean }) {
  const [agora, setAgora] = useState(Date.now);
  const correndo = tempo.desde !== null;

  useEffect(() => {
    if (!correndo || !visivel) return;
    let t: ReturnType<typeof setTimeout>;
    // Acorda logo depois de cada virada de segundo do tempo de jogo.
    const tique = () => {
      const n = Date.now();
      setAgora(n);
      const decorrido = tempo.acumulado + (n - (tempo.desde ?? n));
      t = setTimeout(tique, 1000 - (decorrido % 1000) + 5);
    };
    tique();
    return () => clearTimeout(t);
  }, [tempo, correndo, visivel]);

  if (!visivel) return <span className="sd-tempo" />;
  const ms = tempo.desde === null ? tempo.acumulado : tempo.acumulado + Math.max(0, agora - tempo.desde);
  return (
    <span className="sd-tempo" role="timer">
      {formatarTempo(ms)}
      {pausado && ' · pausado'}
    </span>
  );
});
