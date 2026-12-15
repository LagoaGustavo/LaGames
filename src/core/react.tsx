import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import type { Kit, ModuloDoJogo } from './jogo';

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
          <Jogo kit={kit} />
        </StrictMode>,
      );
      // Adiado: o shell desmonta o jogo durante a própria atualização do React,
      // e desmontar outra árvore no meio dela gera aviso (e pode falhar).
      return () => queueMicrotask(() => raiz.unmount());
    },
  };
}
