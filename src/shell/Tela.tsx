import type { ReactNode } from 'react';
import { linkPara, voltar } from '../core/rotas';

/** Moldura padrão das telas do shell: cabeçalho com "voltar" e conteúdo. */
export function Tela({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="tela">
      <header className="tela-topo">
        <a
          className="botao-voltar"
          href={linkPara({ tela: 'catalogo' })}
          aria-label="Voltar"
          onClick={(evento) => {
            // Volta no histórico em vez de empilhar uma tela nova.
            evento.preventDefault();
            voltar();
          }}
        >
          ←
        </a>
        <h1>{titulo}</h1>
      </header>
      <main className="tela-conteudo">{children}</main>
    </div>
  );
}
