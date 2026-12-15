import { Component, StrictMode, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { EstadoDaSala, Kit, ModuloDoJogo, Sala } from './jogo';
import type { EstadoDaPartidaLocal, PartidaLocal } from './partida-local';

/** O estado atual da sala; re-renderiza o componente a cada mudança. */
export function useSala<Visao>(sala: Sala<Visao>): EstadoDaSala<Visao> {
  return useSyncExternalStore(sala.assinar, () => sala.atual);
}

/** O estado atual de uma partida local (modo um aparelho); re-renderiza a cada mudança. */
export function usePartidaLocal<Estado>(partida: PartidaLocal<Estado>): EstadoDaPartidaLocal<Estado> {
  return useSyncExternalStore(partida.assinar, () => partida.atual);
}

/**
 * Atalho para jogos feitos em React: transforma um componente num
 * ModuloDoJogo. Cada jogo ganha sua própria árvore React, isolada do shell.
 *
 *   export default comReact(MeuJogo);
 */
export function comReact(Jogo: ComponentType<{ kit: Kit }>): ModuloDoJogo {
  return {
    montar(espaco, kit) {
      const raiz = createRoot(espaco);
      raiz.render(
        <StrictMode>
          <RedeDeSeguranca sair={kit.sair}>
            <Jogo kit={kit} />
          </RedeDeSeguranca>
        </StrictMode>,
      );
      // Adiado: o shell desmonta o jogo durante a própria atualização do React,
      // e desmontar outra árvore no meio dela gera aviso (e pode falhar).
      return () => queueMicrotask(() => raiz.unmount());
    },
  };
}

/** Se o jogo quebrar, mostra uma saída em vez de uma tela em branco. */
class RedeDeSeguranca extends Component<{ sair: () => void; children: ReactNode }, { quebrou: boolean }> {
  state = { quebrou: false };

  static getDerivedStateFromError() {
    return { quebrou: true };
  }

  componentDidCatch(erro: unknown) {
    console.error('O jogo quebrou:', erro);
  }

  render() {
    if (!this.state.quebrou) return this.props.children;
    return (
      <div className="tela">
        <main className="tela-conteudo">
          <p className="aviso">O jogo encontrou um erro e precisou parar.</p>
          <button className="botao botao-principal" type="button" onClick={() => window.location.reload()}>
            Tentar de novo
          </button>
          <button className="botao" type="button" onClick={this.props.sair}>
            Sair do jogo
          </button>
        </main>
      </div>
    );
  }
}
