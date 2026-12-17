/**
 * [3] Escolha do nível: 5 cartões com a tira da capa, os pontos, o nome, o que o nível pede e
 * o tempo (a média do jogador ou o estimado). Tocar = começar. Todos sempre abertos.
 */
import { Pontos } from '../componentes/Icone';
import { Topo } from '../componentes/Topo';
import { nomeDoNivel } from '../consultas';
import { mediaDoNivel, totais, type Estatisticas } from '../estatisticas';
import { NIVEIS } from '../motor/niveis';
import type { Nivel } from '../motor/tecnicas';
import { O_QUE_PEDE, textoDoTempoDoNivel } from '../textos';
import { CLASSE_DO_NIVEL } from './Partida';

interface Props {
  estatisticas: Estatisticas;
  ultimoNivel: Nivel | null;
  pronta: boolean;
  escolher: (nivel: Nivel) => void;
  voltar: () => void;
}

export function EscolhaDoNivel({ estatisticas, ultimoNivel, pronta, escolher, voltar }: Props) {
  const novato = ultimoNivel === null && totais(estatisticas).resolvidas === 0;
  return (
    <div className="sd-tela">
      <Topo titulo="Novo jogo" voltar={voltar} />
      <ul className="sd-lista">
        {NIVEIS.map((n) => {
          const selo = novato && n === 1 ? 'Comece por aqui' : n === ultimoNivel ? 'último' : null;
          return (
            <li key={n}>
              <button type="button" className={`sd-cartao sd-cartao-nivel ${CLASSE_DO_NIVEL[n]}`} onClick={() => escolher(n)} disabled={!pronta}>
                <span className="sd-cartao-topo">
                  <span className="sd-nivel">
                    <Pontos nivel={n} />
                    {nomeDoNivel(n)}
                  </span>
                  {selo && <span className="sd-selo">{selo}</span>}
                  <span className="sd-cartao-tempo">{textoDoTempoDoNivel(n, mediaDoNivel(estatisticas.niveis[n]))}</span>
                </span>
                <span className="sd-cartao-texto">{O_QUE_PEDE[n]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
