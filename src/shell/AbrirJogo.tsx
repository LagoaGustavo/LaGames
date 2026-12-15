import { useEffect } from 'react';
import { buscarJogo } from '../core/catalogo';
import { MODOS, modosDoJogo, textoJogadores, type Manifesto, type Modo } from '../core/jogo';
import { irPara, linkPara } from '../core/rotas';
import { Hospedeiro } from './Hospedeiro';
import { Selos } from './Selos';
import { Tela } from './Tela';

/**
 * Fluxo ao abrir um jogo (docs/PLANO.md, seção 2):
 *   não lançado ainda → página "Em breve"
 *   suporta só um modo → vai direto para ele
 *   suporta os dois   → pergunta "Um celular ou vários?"
 *   vários celulares  → cria sala (Fase 1)
 */
export function AbrirJogo({ id, modo }: { id: string; modo?: Modo }) {
  const jogo = buscarJogo(id);
  const modos = jogo ? modosDoJogo(jogo) : [];
  const lancado = Boolean(jogo?.carregar);

  // Modo ausente ou inválido na URL: escolhe sozinho quando só existe um.
  const modoValido = modo !== undefined && modos.includes(modo);
  const redirecionarPara = lancado && !modoValido ? (modos.length === 1 ? modos[0] : undefined) : undefined;
  const limparModoInvalido = lancado && modo !== undefined && !modoValido && modos.length > 1;

  useEffect(() => {
    if (redirecionarPara) irPara({ tela: 'jogo', id, modo: redirecionarPara }, { substituir: true });
    else if (limparModoInvalido) irPara({ tela: 'jogo', id }, { substituir: true });
  }, [id, redirecionarPara, limparModoInvalido]);

  if (!jogo) {
    return (
      <Tela titulo="Jogo não encontrado">
        <p className="aviso">Esse jogo não existe (ou mudou de nome).</p>
      </Tela>
    );
  }

  if (!jogo.carregar) return <EmBreve jogo={jogo} />;
  if (!modoValido) return modos.length > 1 ? <EscolherModo jogo={jogo} /> : null;

  if (modo === 'varios-aparelhos') {
    return (
      <Tela titulo={jogo.nome}>
        <p className="aviso">As salas online chegam na próxima versão. Por enquanto, jogue em um celular.</p>
      </Tela>
    );
  }

  return <Hospedeiro jogo={jogo} modo={modo} carregar={jogo.carregar} />;
}

function Apresentacao({ jogo }: { jogo: Manifesto }) {
  return (
    <section className="apresentacao">
      <span className="apresentacao-emoji" aria-hidden>
        {jogo.emoji}
      </span>
      <p>{jogo.descricao}</p>
      <p className="jogadores">{textoJogadores(jogo.jogadores)}</p>
      <Selos jogo={jogo} />
    </section>
  );
}

function EmBreve({ jogo }: { jogo: Manifesto }) {
  return (
    <Tela titulo={jogo.nome}>
      <Apresentacao jogo={jogo} />
      <p className="aviso">Este jogo ainda está sendo feito. Em breve!</p>
    </Tela>
  );
}

function EscolherModo({ jogo }: { jogo: Manifesto }) {
  return (
    <Tela titulo={jogo.nome}>
      <Apresentacao jogo={jogo} />
      <h2 className="pergunta">Um celular ou vários?</h2>
      <div className="opcoes-modo">
        {modosDoJogo(jogo).map((modo) => (
          <a key={modo} className="opcao-modo" href={linkPara({ tela: 'jogo', id: jogo.id, modo })}>
            <span className="opcao-titulo">
              {MODOS[modo].emoji} {MODOS[modo].nome}
            </span>
            <span className="opcao-descricao">{jogo.modos[modo]}</span>
          </a>
        ))}
      </div>
    </Tela>
  );
}
