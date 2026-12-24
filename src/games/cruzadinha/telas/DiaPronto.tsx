import { Pagina } from '../componentes/Comuns';
import { GradePronta } from '../componentes/Desenhos';
import type { DiaFeito } from '../historico';
import { decodificarGrade } from '../motor/grade';
import type { Partida } from '../regras';
import { diaEMes, listaDeExtras, placarFinal } from '../textos';

/** O desafio que já foi feito, como ficou. `refeita`: jogado de novo e deixado pela metade. */
export function DiaPronto({ data, dia, refeita, jogar, voltar }: { data: string; dia: DiaFeito; refeita: Partida | null; jogar: () => void; voltar: () => void }) {
  const grade = decodificarGrade(dia.grade)!;
  return (
    <Pagina titulo={diaEMes(data)} voltar={voltar} classe="cz-dia-pronto">
      <GradePronta grade={grade} />
      <p>{placarFinal(grade.palavras.length, dia.extras.length, dia.dicas)}</p>
      {dia.extras.length > 0 && <p className="cz-nota">Extras: {listaDeExtras(dia.extras)}</p>}
      <div className="cz-embaixo">
        <button type="button" className="cz-bt cz-cheio" onClick={jogar}>
          {refeita ? `Continuar · ${refeita.achadas.length} de ${refeita.quantas}` : 'Jogar de novo'}
        </button>
      </div>
    </Pagina>
  );
}
