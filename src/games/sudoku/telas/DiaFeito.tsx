/** [17] O puzzle do dia já feito: o cartão do resultado, só para ver. */
import { Pontos } from '../componentes/Icone';
import { Topo } from '../componentes/Topo';
import { ResumoDaPartida } from '../componentes/Vitoria';
import { formatarTempo, nomeDoNivel } from '../consultas';
import type { DoDia } from '../estatisticas';
import { CLASSE_DO_NIVEL } from './Partida';

export function DiaFeito({ dia, voltar }: { dia: DoDia; voltar: () => void }) {
  return (
    <div className={`sd-tela ${CLASSE_DO_NIVEL[dia.nivel]}`}>
      <Topo titulo="Puzzle do dia" voltar={voltar} />
      <div className="sd-folha sd-resultado sd-vitoria">
        <div className="sd-vitoria-topo">
          <p className="sd-resolvido">Feito!</p>
          <span className="sd-nivel">
            <Pontos nivel={dia.nivel} />
            {nomeDoNivel(dia.nivel)}
          </span>
        </div>
        <p className="sd-resultado-tempo">{formatarTempo(dia.tempo)}</p>
        <ResumoDaPartida ajudas={dia.ajudas} ordem={dia.caixas} tecnica={null} dia={dia.data} />
        <button type="button" className="sd-botao sd-botao-principal" onClick={voltar}>
          Voltar
        </button>
      </div>
    </div>
  );
}
