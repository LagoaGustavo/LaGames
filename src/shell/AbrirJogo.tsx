import { useEffect } from 'react';
import { buscarJogo } from '../core/catalogo';
import { MODOS, modosDoJogo, textoJogadores, type Kit, type Manifesto, type Modo } from '../core/jogo';
import { capturarVoltar, irPara, linkPara, sairParaCatalogo } from '../core/rotas';
import { saveDoJogo } from '../core/saves';
import { criarSala } from '../net/api';
import { salvarIdentidade } from '../net/identidade';
import { corDaBarra } from './barra';
import { Hospedeiro } from './Hospedeiro';
import { PedirNome } from './PedirNome';
import { IconeDoJogo } from './IconeDoJogo';
import { Selos } from './Selos';
import { Tela } from './Tela';

/**
 * Fluxo ao abrir um jogo (docs/PLANO.md, seção 2):
 *   não lançado ainda → página "Em breve"
 *   suporta só um modo → vai direto para ele
 *   suporta os dois   → pergunta "Um celular ou vários?"
 *   vários celulares  → pede o nome e cria a sala (docs/fase-1-salas.md, 1)
 */
export function AbrirJogo({ id, modo }: { id: string; modo?: Modo }) {
  const jogo = buscarJogo(id);
  // Só os modos já prontos (os "em breve" aparecem no catálogo, mas não abrem).
  const modos = jogo ? modosDoJogo(jogo).filter((m) => !jogo.emBreve?.includes(m)) : [];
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

  if (modo === 'varios-aparelhos') return <CriarSala jogo={jogo} />;

  return <Hospedeiro jogo={jogo} kit={kitUmAparelho(jogo.id)} carregar={jogo.carregar} />;
}

/** Um kit por jogo, criado uma vez (o kit precisa ser estável: trocá-lo remonta o jogo). */
const kits = new Map<string, Kit>();
function kitUmAparelho(jogo: string): Kit {
  let kit = kits.get(jogo);
  if (!kit) {
    kit = { modo: 'um-aparelho', sair: sairParaCatalogo, aoVoltar: capturarVoltar, corDaBarra, save: saveDoJogo(jogo, 'um-aparelho') };
    kits.set(jogo, kit);
  }
  return kit;
}

/** Vários celulares: pede o nome, cria a sala e entra nela. */
function CriarSala({ jogo }: { jogo: Manifesto }) {
  async function criar(nome: string) {
    const codigo = await criarSala(jogo.id);
    salvarIdentidade(codigo, nome);
    // Substitui esta tela: o "voltar" de dentro da sala não volta para cá.
    irPara({ tela: 'sala', codigo }, { substituir: true });
  }

  return (
    <Tela titulo={jogo.nome}>
      <Apresentacao jogo={jogo} />
      <p className="explicacao">Você cria a sala e recebe um código. Os outros entram com ele, cada um no seu celular.</p>
      <PedirNome textoDoBotao="Criar sala" confirmar={criar} />
    </Tela>
  );
}

function Apresentacao({ jogo }: { jogo: Manifesto }) {
  return (
    <section className="apresentacao">
      <IconeDoJogo jogo={jogo} className="apresentacao-emoji" />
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
        {modosDoJogo(jogo)
          .filter((modo) => !jogo.emBreve?.includes(modo))
          .map((modo) => (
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
