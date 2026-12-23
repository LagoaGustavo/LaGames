/**
 * [16] Assistindo: a meta e o placar inteiro, sem dica nem palavra (quem assiste está na mesma roda e
 * poderia soprar). Dá para entrar a qualquer hora.
 */
import { ListaDoPlacar } from '../../componentes/ListaDoPlacar';
import { Topo } from '../../componentes/Topo';
import { faltaUma, ganhaQuem } from '../../textos';
import type { NaSala } from './Corrida';

export function Assistindo({ visao, eu, conectado, nomeDe, enviar, coberto, abrirMenu }: NaSala & { coberto: boolean; abrirMenu: () => void }) {
  const { placar, meta } = visao.corrida!;
  const [lider] = placar;
  return (
    <main className="pl-dentro" inert={coberto}>
      <Topo titulo="Assistindo" menu={abrirMenu} />
      <div className="pl-tela">
        <p className="pl-centro pl-suave" role="status">
          {lider.certas > 0 && lider.certas === meta - 1 ? faltaUma(nomeDe(lider.id)) : ganhaQuem(meta)}
        </p>
        <ListaDoPlacar placar={placar} meta={meta} eu={eu} nomeDe={nomeDe} />
        <div className="pl-fim pl-botoes">
          <button type="button" className="pl-botao" disabled={!conectado} onClick={() => enviar({ tipo: 'correr' })}>
            Entrar agora
          </button>
        </div>
      </div>
    </main>
  );
}
