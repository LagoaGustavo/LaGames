/**
 * [8] A folha de ajuda, no lugar das ferramentas e do teclado (o tabuleiro fica à vista).
 * "Fechada" antes da primeira ajuda da partida: três botões grandes e o aviso do recorde.
 * Depois, a dica em 3 degraus, com "Verificar agora" e "Preencher anotações" no pé, separados.
 */
import type { Dica } from '../motor/dicas';
import type { TextosDaDica } from '../textos';
import { Icone } from './Icone';

export interface AcoesDaAjuda {
  fechar: () => void;
  verificar: () => void;
  preencher: () => void;
}

interface PropsFechada extends AcoesDaAjuda {
  modo: 'fechada';
  mostrarDica: () => void;
}

interface PropsDaDica extends AcoesDaAjuda {
  modo: 'dica';
  dica: Dica;
  degrau: 1 | 2 | 3;
  textos: TextosDaDica;
  /** A anotação da casa esconde o número certo (só no degrau 3). */
  avisoDaAnotacao: string | null;
  /** "desfaz 6 jogadas", para o "Voltar até antes dele". */
  voltarQuanto: string | null;
  subir: () => void;
  aplicar: () => void;
  apagarErrado: () => void;
  voltarAoCerto: () => void;
  corrigirAnotacao: () => void;
}

function Topo({ titulo, fechar }: { titulo: string; fechar: () => void }) {
  return (
    <div className="sd-ajuda-topo">
      <span>{titulo}</span>
      <button type="button" className="sd-botao-icone" aria-label="Fechar a ajuda" onClick={fechar}>
        <Icone nome="fechar" />
      </button>
    </div>
  );
}

function Extras({ verificar, preencher }: AcoesDaAjuda) {
  return (
    <div className="sd-ajuda-extras">
      <button type="button" className="sd-botao" onClick={verificar}>
        Verificar agora
      </button>
      <button type="button" className="sd-botao" onClick={preencher}>
        Preencher anotações
      </button>
    </div>
  );
}

export function FolhaDeAjuda(p: PropsFechada | PropsDaDica) {
  if (p.modo === 'fechada') {
    return (
      <section className="sd-folha sd-ajuda" aria-label="Ajuda">
        <Topo titulo="Ajuda" fechar={p.fechar} />
        <div className="sd-ajuda-escolhas">
          <button type="button" className="sd-botao" onClick={p.mostrarDica}>
            Mostrar uma dica
          </button>
          <button type="button" className="sd-botao" onClick={p.verificar}>
            Verificar agora
          </button>
          <button type="button" className="sd-botao" onClick={p.preencher}>
            Preencher anotações
          </button>
        </div>
        <p className="sd-ajuda-nota">Usar uma ajuda tira esta partida do melhor tempo.</p>
      </section>
    );
  }

  const { dica, degrau, textos } = p;
  let acoes;
  if (degrau === 1) {
    acoes = (
      <button type="button" className="sd-botao sd-botao-principal" onClick={p.subir}>
        Mais uma pista
      </button>
    );
  } else if (degrau === 2) {
    acoes = (
      <button type="button" className="sd-botao sd-botao-principal" onClick={p.subir}>
        Mostrar
      </button>
    );
  } else if (dica.tipo === 'erro') {
    acoes = (
      <div className="sd-confirmacao-botoes">
        <button type="button" className="sd-botao" onClick={p.apagarErrado}>
          Apagar ele
        </button>
        <button type="button" className="sd-botao sd-botao-duplo" onClick={p.voltarAoCerto}>
          Voltar até antes dele
          {p.voltarQuanto && <small>{p.voltarQuanto}</small>}
        </button>
      </div>
    );
  } else {
    acoes = (
      <div className="sd-confirmacao-botoes">
        <button type="button" className="sd-botao" onClick={p.fechar}>
          Fechar
        </button>
        <button type="button" className="sd-botao sd-botao-principal" onClick={p.aplicar}>
          Aplicar
        </button>
      </div>
    );
  }

  return (
    <section className="sd-folha sd-ajuda" aria-label="Dica">
      <Topo titulo={`Dica · ${degrau} de 3`} fechar={p.fechar} />
      {p.avisoDaAnotacao && (
        <div className="sd-ajuda-aviso">
          <p>{p.avisoDaAnotacao}</p>
          <button type="button" className="sd-link" onClick={p.corrigirAnotacao}>
            Corrigir anotação
          </button>
        </div>
      )}
      {/* O texto é falado pela Partida (região aria-live dela), a cada degrau. */}
      <div className="sd-ajuda-texto">
        <p>{textos.degraus[degrau - 1]}</p>
        {degrau >= 2 && textos.tecnica && <p className="sd-ajuda-tecnica">{textos.tecnica}</p>}
      </div>
      {acoes}
      <hr className="sd-ajuda-linha" />
      <Extras fechar={p.fechar} verificar={p.verificar} preencher={p.preencher} />
    </section>
  );
}
