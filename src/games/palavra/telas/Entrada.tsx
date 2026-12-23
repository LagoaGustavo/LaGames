/**
 * [1] A entrada: a capa, os dois cartões e os caminhos para as outras telas. O cartão cheio é a palavra do
 * dia; com ela feita, passa a ser o jogo livre.
 */
import { Topo } from '../componentes/Topo';
import { useFoco } from '../ganchos';
import capa from '../logo-simbolo.svg';
import { cartaoDaLivre, cartaoDoDia, type Cartao } from '../solo/cartoes';
import type { Partida } from '../solo/regras';
import type { SituacaoDoDia } from '../solo/sessao';
import { ACHE, NAO_ABRIU, NOME_DO_JOGO, terminarADe } from '../textos';

interface Props {
  dia: SituacaoDoDia;
  /** A livre no meio. */
  livre: Partida | null;
  /** O save tinha algo estragado. */
  descartou: boolean;
  /** Outra tela está por cima. */
  coberta: boolean;
  jogarDia: () => void;
  terminarOntem: () => void;
  jogarLivre: () => void;
  abrir: (tela: 'como' | 'estatisticas' | 'config') => void;
  sair: () => void;
}

export function Entrada({ dia, livre, descartou, coberta, jogarDia, terminarOntem, jogarLivre, abrir, sair }: Props) {
  const nome = useFoco<HTMLHeadingElement>();
  const feito = dia.tipo === 'feito';
  return (
    <main className="pl-dentro" inert={coberta}>
      <Topo voltar={sair} />
      <div className="pl-tela">
        {descartou && <p className="pl-nota">{NAO_ABRIU}</p>}
        <div className="pl-abertura">
          <img src={capa} width="120" height="120" alt="" draggable={false} />
          <h1 ref={nome} className="pl-nome" tabIndex={-1}>
            {NOME_DO_JOGO}
          </h1>
          <p className="pl-suave">{ACHE}</p>
        </div>
        <BotaoDoCartao cartao={cartaoDoDia(dia)} cheio={!feito} aoTocar={jogarDia} />
        {dia.tipo === 'novo' && dia.ontem && (
          <button type="button" className="pl-link" onClick={terminarOntem}>
            {terminarADe(dia.ontem.data!)}
          </button>
        )}
        <BotaoDoCartao cartao={cartaoDaLivre(livre)} cheio={feito} aoTocar={jogarLivre} />
        <nav className="pl-links">
          <button type="button" className="pl-link" onClick={() => abrir('como')}>
            Como jogar
          </button>
          <button type="button" className="pl-link" onClick={() => abrir('estatisticas')}>
            Estatísticas
          </button>
          <button type="button" className="pl-link" onClick={() => abrir('config')}>
            Config
          </button>
        </nav>
      </div>
    </main>
  );
}

function BotaoDoCartao({ cartao, cheio, aoTocar }: { cartao: Cartao; cheio: boolean; aoTocar: () => void }) {
  return (
    <button type="button" className={`pl-cartao${cheio ? ' pl-cheio' : ''}`} onClick={aoTocar}>
      <b>{cartao.titulo}</b>
      <small>{cartao.linha}</small>
    </button>
  );
}
