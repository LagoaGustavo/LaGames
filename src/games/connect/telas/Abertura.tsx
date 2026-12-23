import icone from '../logo-simbolo.svg';
import { NomeDoNivel } from '../componentes/Comuns';
import { Icone } from '../componentes/Icone';
import { Miniatura } from '../componentes/Miniatura';
import { PisoParado } from '../componentes/PisoParado';
import type { Estatisticas } from '../estatisticas';
import { situacao } from '../gesto';
import { sorteioDoDia } from '../motor/desafio';
import { decodificar } from '../motor/geometria';
import { faseDoEstado, formatarTempo, rotuloDaFase, type EstadoDoConnect, type SaveDoConnect } from '../regras';
import { diaEMes, diaPorExtenso } from '../textos';

interface Props {
  save: SaveDoConnect | null;
  estatisticas: Estatisticas;
  hoje: string;
  descartou: boolean;
  pronta: boolean;
  continuar: (e: EstadoDoConnect) => void;
  desafio: () => void;
  livre: () => void;
  quintal: () => void;
  verEstatisticas: () => void;
  config: () => void;
  comoJogar: () => void;
  sair: () => void;
}

const casasDe = (e: EstadoDoConnect) => `${situacao(faseDoEstado(e), e.caminhos).cheias} de ${e.n * e.n} casas`;

export function Abertura(p: Props) {
  const ativa = p.save?.[p.save.ativa] ?? null;
  const diario = p.save?.diario?.data === p.hoje ? p.save.diario : null;
  const feito = p.estatisticas.dias[p.hoje];
  const pisoFeito = feito && decodificar(feito.fase);
  const doDia = feito ?? sorteioDoDia(p.hoje);

  return (
    <div className="cn-tela cn-abertura">
      <header className="cn-barra">
        <button type="button" className="cn-botao-icone" aria-label="Sair para o catálogo" onClick={p.sair}>
          <Icone nome="voltar" />
        </button>
      </header>
      <div className="cn-marca">
        <img src={icone} alt="" width="74" height="74" />
        <h1>Connect</h1>
      </div>
      {p.descartou && (
        <p className="cn-aviso" role="status">
          A partida guardada não abriu e foi descartada.
        </p>
      )}
      {ativa && (
        <button type="button" className="cn-cartao cn-principal" onClick={() => p.continuar(ativa)}>
          <span>
            <strong>Continuar</strong>
            <small>
              {ativa.data ? `Desafio de ${ativa.data === p.hoje ? 'hoje' : diaEMes(ativa.data)}` : rotuloDaFase(ativa.n, ativa.nivel)} · {casasDe(ativa)}
            </small>
          </span>
          <PisoParado fase={faseDoEstado(ativa)} caminhos={ativa.caminhos} rotulo="" />
        </button>
      )}
      <button type="button" className={`cn-cartao${ativa ? '' : ' cn-principal'}`} disabled={!p.pronta} onClick={p.desafio}>
        <span>
          <strong>Desafio do dia</strong>
          <small>
            {diaPorExtenso(p.hoje)}
            <br />
            {doDia.n}×{doDia.n} · <NomeDoNivel nivel={doDia.nivel} />
          </small>
          {feito && <small>Pronto em {formatarTempo(feito.tempo)}</small>}
          {!feito && diario && <small>{casasDe(diario)}</small>}
        </span>
        {pisoFeito && <Miniatura n={pisoFeito.n} solucao={pisoFeito.solucao} rotulo="" />}
      </button>
      <button type="button" className="cn-cartao" onClick={p.livre}>
        <span>
          <strong>Jogo livre</strong>
          <small>Escolha o tamanho e o nível</small>
        </span>
      </button>
      <div className="cn-rodape cn-dois">
        <button type="button" className="cn-botao" onClick={p.quintal}>
          Meu quintal
        </button>
        <button type="button" className="cn-botao" onClick={p.verEstatisticas}>
          Estatísticas
        </button>
        <button type="button" className="cn-botao" onClick={p.config}>
          Config
        </button>
        <button type="button" className="cn-botao" onClick={p.comoJogar}>
          Como jogar
        </button>
      </div>
    </div>
  );
}
