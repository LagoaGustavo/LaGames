import { Barra, Tela } from '../componentes/Comuns';
import { Papel, Resumo } from '../componentes/Papel';
import type { Tema } from '../folheto';
import type { Folheto } from '../historia';
import { tituloDoFolheto } from '../textos';

export function UmFolheto({ folheto, tema, voltar }: { folheto: Folheto; tema: Tema; voltar: () => void }) {
  const titulo = tituloDoFolheto(folheto.data);
  return (
    <Tela nome={titulo}>
      <Barra titulo={titulo} voltar={voltar} />
      <div className="mj-pronto">
        <Papel folheto={folheto} tema={tema} />
        <Resumo folheto={folheto} />
      </div>
    </Tela>
  );
}
