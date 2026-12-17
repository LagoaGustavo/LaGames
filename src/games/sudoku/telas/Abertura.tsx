/**
 * [1] Abertura: com um toque, voltar ao que o jogador estava fazendo. Continuar é o principal
 * (só com partida salva); sem ela, Novo jogo. O cartão do dia ([17]) mostra o nível sorteado
 * e o desfecho. Rodapé: Estatísticas, Config, Como jogar. O ← sai para o catálogo.
 */
import type { ReactNode } from 'react';
import { Pontos } from '../componentes/Icone';
import { Topo } from '../componentes/Topo';
import { casasPreenchidas, formatarTempo, nomeDoNivel } from '../consultas';
import { registroDoDia, type Estatisticas } from '../estatisticas';
import logo from '../logo-simbolo.svg';
import { nivelDoDia } from '../motor/diario';
import { dataDoDiario, tempoDe, type EspacoSalvo, type SaveDoSudoku } from '../regras';
import { dataCurta, oDiarioDe } from '../textos';
import { CLASSE_DO_NIVEL } from './Partida';

interface Props {
  save: SaveDoSudoku | null;
  estatisticas: Estatisticas;
  /** 'AAAA-MM-DD', a data local de agora. */
  hoje: string;
  ontem: string;
  descartou: boolean;
  pronta: boolean;
  continuar: (espaco: EspacoSalvo) => void;
  novoJogo: () => void;
  /** Começa (ou recomeça, se ficou para outra vez) o puzzle de hoje. */
  jogarODia: () => void;
  verODia: () => void;
  estatisticasAbrir: () => void;
  config: () => void;
  comoJogar: () => void;
  /** Só com `?bancada` no endereço. */
  bancada: (() => void) | null;
  sair: () => void;
}

/** "●● Médio · 07:42 · 41 de 81" (ou "Do dia · ..."). */
function linhaDaPartida({ estado }: EspacoSalvo, agora: number) {
  return (
    <>
      {estado.origem === 'diario' && 'Do dia · '}
      <Pontos nivel={estado.nivel} />
      {nomeDoNivel(estado.nivel)} · {formatarTempo(tempoDe(estado, agora))} · {casasPreenchidas(estado)} de 81
    </>
  );
}

export function Abertura(p: Props) {
  const agora = Date.now();
  const ativo = p.save?.[p.save.ativa];
  return (
    <div className="sd-tela sd-abertura">
      <Topo voltar={p.sair} rotulo="Voltar ao catálogo" />
      <div className="sd-marca">
        <img className="sd-logo" src={logo} alt="" draggable={false} />
        <h1 className="sd-titulo">Sudoku</h1>
      </div>
      {p.descartou && <p className="sd-aviso">Não deu para continuar a partida anterior.</p>}
      <div className="sd-botoes-abertura">
        {ativo && (
          <button type="button" className={`sd-botao sd-botao-principal sd-botao-duplo ${CLASSE_DO_NIVEL[ativo.estado.nivel]}`} onClick={() => p.continuar(ativo)}>
            Continuar
            <small>{linhaDaPartida(ativo, agora)}</small>
          </button>
        )}
        <button type="button" className={`sd-botao ${ativo ? '' : 'sd-botao-principal'}`} onClick={p.novoJogo}>
          Novo jogo
        </button>
        <CartaoDoDia {...p} agora={agora} />
      </div>
      <nav className="sd-links" aria-label="Mais">
        <button type="button" className="sd-link" onClick={p.estatisticasAbrir}>
          Estatísticas
        </button>
        <button type="button" className="sd-link" onClick={p.config}>
          Config
        </button>
        <button type="button" className="sd-link" onClick={p.comoJogar}>
          Como jogar
        </button>
      </nav>
      {p.bancada && (
        <button type="button" className="sd-link sd-link-discreto" onClick={p.bancada}>
          Bancada
        </button>
      )}
    </div>
  );
}

/** [17] O cartão do dia: não feito, em andamento, feito, ficou para outra vez; e o de ontem pela metade. */
function CartaoDoDia({ save, estatisticas, hoje, ontem, pronta, continuar, jogarODia, verODia, agora }: Props & { agora: number }) {
  const diario = save?.diario;
  const dataDoSalvo = diario ? dataDoDiario(diario.estado) : null;
  const deHoje = diario && dataDoSalvo === hoje ? diario : null;
  const antigo = diario && dataDoSalvo !== hoje ? diario : null;
  const registro = registroDoDia(estatisticas, hoje);
  const nivel = deHoje?.estado.nivel ?? registro?.nivel ?? nivelDoDia(hoje);

  let linha: ReactNode;
  let acao: (() => void) | null;
  if (deHoje) {
    linha = <>Em andamento · {formatarTempo(tempoDe(deHoje.estado, agora))} · Continuar</>;
    acao = () => continuar(deHoje);
  } else if (registro?.desfecho === 'feito') {
    linha = (
      <>
        <b>Feito ✓</b> em {formatarTempo(registro.tempo)} · {registro.ajudas.length ? 'com ajudas' : 'sem ajudas'}
      </>
    );
    acao = verODia;
  } else if (registro) {
    linha = registro.viuSolucao ? 'Ficou para outra vez' : 'Ficou para outra vez · Tentar de novo';
    acao = registro.viuSolucao ? null : jogarODia;
  } else {
    linha = (
      <>
        Hoje: <Pontos nivel={nivel} />
        {nomeDoNivel(nivel)} · ainda não feito
      </>
    );
    acao = pronta ? jogarODia : null;
  }

  return (
    <div className={`sd-dia ${CLASSE_DO_NIVEL[nivel]}`}>
      <button type="button" className="sd-dia-cartao" onClick={acao ?? undefined} disabled={!acao}>
        <span className="sd-dia-titulo">Puzzle do dia · {dataCurta(hoje)}</span>
        <span className="sd-dia-linha">{linha}</span>
      </button>
      {antigo && (
        <button type="button" className="sd-link sd-dia-antigo" onClick={() => continuar(antigo)}>
          {oDiarioDe(dataDoSalvo!, ontem)} ficou pela metade · Continuar
        </button>
      )}
    </div>
  );
}
