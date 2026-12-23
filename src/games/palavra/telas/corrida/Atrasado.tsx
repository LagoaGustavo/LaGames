/** [15] Chegou com a corrida andando: entra da primeira palavra, a qualquer hora, ou só assiste. */
import { Topo } from '../../componentes/Topo';
import { COMECOU_SEM_MIM, COMO_E_ATRASADO, progresso } from '../../textos';
import type { NaSala } from './Corrida';

export function Atrasado({ visao, conectado, enviar, coberto, abrirMenu }: NaSala & { coberto: boolean; abrirMenu: () => void }) {
  const { placar, meta } = visao.corrida!;
  return (
    <main className="pl-dentro" inert={coberto}>
      <Topo titulo="Corrida" menu={abrirMenu} />
      <div className="pl-tela">
        <div className="pl-espera">
          <p className="pl-suave">{COMECOU_SEM_MIM}</p>
          <b>{progresso(placar[0].certas, meta)}</b>
          <p className="pl-suave">{COMO_E_ATRASADO}</p>
        </div>
        <div className="pl-botoes">
          <button type="button" className="pl-botao pl-cheio" disabled={!conectado} onClick={() => enviar({ tipo: 'correr' })}>
            Entrar agora
          </button>
          <button type="button" className="pl-botao" disabled={!conectado} onClick={() => enviar({ tipo: 'assistir', sim: true })}>
            Só assistir
          </button>
        </div>
      </div>
    </main>
  );
}
