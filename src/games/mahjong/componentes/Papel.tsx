/** O folheto na tela e o que se conta dele. */
import { useMemo, type Ref } from 'react';
import { desenhoPorId } from '../desenhos';
import { folheto as desenhar, type Tema } from '../folheto';
import type { Folheto } from '../historia';
import { duracao, falaDoFolheto, textoDasDicas, textoDosRearranjos, tituloDoFolheto } from '../textos';
import { Icone } from './Icone';

export function Papel({ folheto, tema, ref }: { folheto: Folheto; tema: Tema; ref?: Ref<HTMLDivElement> }) {
  const { data, nivel, desenhos } = folheto;
  const papel = useMemo(() => {
    const ultimo = desenhoPorId(desenhos[desenhos.length - 1])?.nome ?? 'um carimbo liso';
    return { __html: desenhar({ desenhos, nivel, tema, titulo: tituloDoFolheto(data), rotulo: falaDoFolheto(data, nivel, ultimo) }) };
  }, [data, nivel, desenhos, tema]);
  return <div ref={ref} className="mj-lugar-papel" dangerouslySetInnerHTML={papel} />;
}

export function Resumo({ folheto }: { folheto: Folheto }) {
  return (
    <p className="mj-resumo">
      <span>
        <Icone nome="tempo" />
        {duracao(folheto.tempo)}
      </span>
      <span>
        <Icone nome="dica" />
        {textoDasDicas(folheto.dicas)}
      </span>
      {folheto.rearranjos > 0 && (
        <span>
          <Icone nome="repetir" />
          {textoDosRearranjos(folheto.rearranjos)}
        </span>
      )}
    </p>
  );
}
