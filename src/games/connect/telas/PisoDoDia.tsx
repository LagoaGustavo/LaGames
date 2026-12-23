import { Barra, Linha, NomeDoNivel } from '../componentes/Comuns';
import { Miniatura } from '../componentes/Miniatura';
import type { DoDia } from '../estatisticas';
import { decodificar } from '../motor/geometria';
import { formatarTempo } from '../regras';
import { diaEMes, diaPorExtenso, textoDasDicas } from '../textos';

/** Um desafio já feito, visto grande. */
export function PisoDoDia({ dia, voltar }: { dia: DoDia; voltar: () => void }) {
  const piso = decodificar(dia.fase);
  return (
    <div className="cn-tela">
      <Barra titulo={diaEMes(dia.data)} voltar={voltar} />
      <div className="cn-piso-grande">{piso && <Miniatura n={piso.n} solucao={piso.solucao} rotulo={`Piso pronto de ${diaPorExtenso(dia.data)}`} />}</div>
      <dl className="cn-resumo">
        <Linha rotulo="Desafio do dia">
          {dia.n}×{dia.n} · <NomeDoNivel nivel={dia.nivel} />
        </Linha>
        <Linha rotulo="Tempo">{formatarTempo(dia.tempo)}</Linha>
        <Linha rotulo="Dicas">{textoDasDicas(dia.dicas)}</Linha>
      </dl>
    </div>
  );
}
