import { useEffect, useState } from 'react';
import { buscarJogo, filtrarCatalogo } from '../core/catalogo';
import { apagarSave, savesGuardados } from '../core/saves';
import { MODOS, TODOS_OS_MODOS, textoJogadores, type Modo } from '../core/jogo';
import { linkPara } from '../core/rotas';
import { esquecerUltimaSala, salvarIdentidade, ultimaSala } from '../net/identidade';
import { IconeDoJogo } from './IconeDoJogo';
import { Selos } from './Selos';

type Filtro = Modo | 'todos';

const CHAVE_FILTRO = 'lagames:filtro';

/** Lembra o filtro enquanto a aba estiver aberta (sobrevive a abrir e fechar um jogo). */
function lerFiltroSalvo(): Filtro {
  const salvo = sessionStorage.getItem(CHAVE_FILTRO);
  return salvo === 'um-aparelho' || salvo === 'varios-aparelhos' ? salvo : 'todos';
}

/** Depois de fechar o app no meio de uma sala: um toque e volta para ela (docs/fase-1-salas.md, 1). */
function VoltarParaSala() {
  const [sala, setSala] = useState(ultimaSala);
  if (!sala) return null;
  return (
    <div className="voltar-sala">
      <a
        className="voltar-sala-link"
        href={linkPara({ tela: 'sala', codigo: sala.codigo })}
        // Só este toque reaproveita o nome lembrado (retoma o lugar pelo nome). Um link
        // da sala aberto em outra aba pergunta o nome, em vez de entrar sozinho.
        onClick={() => salvarIdentidade(sala.codigo, sala.nome)}
      >
        <span className="voltar-sala-titulo">Voltar para a sala {sala.codigo}</span>
        <span className="voltar-sala-detalhe">como {sala.nome}</span>
      </a>
      <button
        className="voltar-sala-fechar"
        type="button"
        aria-label="Esquecer esta sala"
        onClick={() => {
          esquecerUltimaSala();
          setSala(null);
        }}
      >
        ×
      </button>
    </div>
  );
}

/** Partidas salvas (modo um aparelho): um toque e o jogo continua de onde parou. */
function ContinuarPartidas() {
  const [saves, setSaves] = useState(savesGuardados);
  const visiveis = saves.filter((save) => buscarJogo(save.jogo)?.carregar);
  if (visiveis.length === 0) return null;
  return (
    <>
      {visiveis.map((save) => {
        const jogo = buscarJogo(save.jogo)!;
        return (
          <div className="voltar-sala" key={save.jogo}>
            <a className="voltar-sala-link" href={linkPara({ tela: 'jogo', id: save.jogo, modo: save.modo })}>
              <span className="voltar-sala-titulo">
                <IconeDoJogo jogo={jogo} className="continuar-icone" /> Continuar partida
              </span>
              <span className="voltar-sala-detalhe">{save.resumo}</span>
            </a>
            <button
              className="voltar-sala-fechar"
              type="button"
              aria-label="Apagar a partida salva"
              onClick={() => {
                if (!window.confirm(`Apagar a partida salva de ${jogo.nome}?`)) return;
                apagarSave(save.jogo);
                setSaves(savesGuardados());
              }}
            >
              ×
            </button>
          </div>
        );
      })}
    </>
  );
}

export function Catalogo() {
  const [filtro, setFiltro] = useState<Filtro>(lerFiltroSalvo);
  useEffect(() => {
    sessionStorage.setItem(CHAVE_FILTRO, filtro);
  }, [filtro]);

  const jogos = filtrarCatalogo(filtro === 'todos' ? undefined : filtro);
  // Nome curto para quando o completo não cabe numa linha (tela estreita ou letra grande).
  const opcoes: { valor: Filtro; texto: string; curto: string }[] = [
    { valor: 'todos', texto: 'Todos', curto: 'Todos' },
    ...TODOS_OS_MODOS.map((modo) => ({
      valor: modo,
      texto: `${MODOS[modo].emoji} ${MODOS[modo].nome}`,
      curto: `${MODOS[modo].emoji} ${MODOS[modo].curto}`,
    })),
  ];

  return (
    <div className="tela">
      <header className="catalogo-topo">
        <h1 className="marca">LaGames</h1>
        <a className="botao botao-principal" href={linkPara({ tela: 'entrar' })}>
          Entrar em sala
        </a>
      </header>

      <main className="tela-conteudo">
        <VoltarParaSala />
        <ContinuarPartidas />

        <div className="filtros" role="radiogroup" aria-label="Filtrar jogos">
          {opcoes.map(({ valor, texto, curto }) => (
            <button
              key={valor}
              type="button"
              role="radio"
              aria-checked={filtro === valor}
              aria-label={texto}
              className="filtro"
              onClick={() => setFiltro(valor)}
            >
              <span className="rotulo-completo">{texto}</span>
              <span className="rotulo-curto">{curto}</span>
            </button>
          ))}
        </div>

        <ul className="lista-jogos">
          {jogos.map((jogo) => (
            <li key={jogo.id}>
              <a className="cartao-jogo" href={linkPara({ tela: 'jogo', id: jogo.id })}>
                <IconeDoJogo jogo={jogo} className="cartao-emoji" />
                <span className="cartao-texto">
                  <span className="cartao-nome">
                    {jogo.nome}
                    {!jogo.carregar && <span className="etiqueta">Em breve</span>}
                  </span>
                  <span className="cartao-descricao">{jogo.descricao}</span>
                  <span className="cartao-rodape">
                    <Selos jogo={jogo} />
                    <span className="jogadores">{textoJogadores(jogo.jogadores)}</span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        {jogos.length === 0 && <p className="vazio">Nenhum jogo neste filtro ainda.</p>}

        <footer className="versao">LaGames {__VERSAO__}</footer>
      </main>
    </div>
  );
}
