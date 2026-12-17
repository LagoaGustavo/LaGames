/**
 * [4] Preparando (a reserva estava vazia). Nos primeiros 300 ms nada aparece (evita um
 * piscar); depois, uma grade vazia a lápis e "Preparando um puzzle Difícil…"; depois de ~6 s,
 * o aviso de demora (e, no livre, "Escolher outro nível"). O puzzle do dia não tem limite
 * nem outro nível: o botão é Voltar e a geração continua por baixo. Erro: Tentar de novo.
 */
import { useEffect, useState } from 'react';
import { nomeDoNivel } from '../consultas';
import type { Nivel } from '../motor/tecnicas';

export const ESPERA_PARA_APARECER_MS = 300;
export const ESPERA_PARA_DEMORA_MS = 6000;

interface Props {
  pedido: Nivel | 'dia';
  erro: boolean;
  cancelar: () => void;
  tentarDeNovo: () => void;
  outroNivel: () => void;
}

export function Preparando({ pedido, erro, cancelar, tentarDeNovo, outroNivel }: Props) {
  const [fase, setFase] = useState<'escondido' | 'esperando' | 'demorando'>('escondido');
  useEffect(() => {
    const a = setTimeout(() => setFase('esperando'), ESPERA_PARA_APARECER_MS);
    const b = setTimeout(() => setFase('demorando'), ESPERA_PARA_DEMORA_MS);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  const dia = pedido === 'dia';

  if (erro) {
    return (
      <div className="sd-tela sd-preparando">
        <p className="sd-aviso" role="alert">
          Não deu para criar o puzzle.
        </p>
        <button type="button" className="sd-botao sd-botao-principal" onClick={tentarDeNovo}>
          Tentar de novo
        </button>
        <button type="button" className="sd-link" onClick={cancelar}>
          Voltar
        </button>
      </div>
    );
  }
  if (fase === 'escondido') return <div className="sd-tela sd-preparando" />;
  return (
    <div className="sd-tela sd-preparando">
      <div className="sd-grade-lapis" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <p className="sd-subtitulo" role="status">
        {dia ? 'Preparando o puzzle do dia…' : `Preparando um puzzle ${nomeDoNivel(pedido)}…`}
      </p>
      {fase === 'demorando' && <p className="sd-subtitulo">Está demorando mais que o normal neste celular.</p>}
      {fase === 'demorando' && !dia && (
        <button type="button" className="sd-botao" onClick={outroNivel}>
          Escolher outro nível
        </button>
      )}
      <button type="button" className="sd-link" onClick={cancelar}>
        {dia ? 'Voltar' : 'Cancelar'}
      </button>
    </div>
  );
}
