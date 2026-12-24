import type { CSSProperties } from 'react';
import { Barra, Tela } from '../componentes/Comuns';
import { PAPEL, type Tema } from '../folheto';
import type { Historia } from '../historia';
import { TAMANHOS } from '../motor/geometria';
import { NIVEIS } from '../motor/niveis';
import { formatarTempo } from '../regras';
import { NOME_DO_NIVEL, NOME_DO_TAMANHO } from '../textos';

const HORA = 3_600_000;

export function Estatisticas({ marcas, tema, voltar }: { marcas: Historia['marcas']; tema: Tema; voltar: () => void }) {
  return (
    <Tela nome="Estatísticas">
      <Barra titulo="Estatísticas" voltar={voltar} />
      <div className="mj-corpo-tela mj-marcas">
        {TAMANHOS.map((t) => {
          const total = NIVEIS.reduce((soma, n) => soma + marcas[t][n].limpas, 0);
          return (
            <section key={t}>
              <header>
                <h2>{NOME_DO_TAMANHO[t]}</h2>
                <p>
                  <b>{total}</b> {total === 1 ? 'mesa limpa' : 'mesas limpas'}
                </p>
              </header>
              <div className="mj-tempos">
                {NIVEIS.map((n) => {
                  const { limpas, melhor } = marcas[t][n];
                  return (
                    <div key={n} style={{ '--papel': PAPEL[n][tema] } as CSSProperties}>
                      <small>{NOME_DO_NIVEL[n]}</small>
                      <b className={melhor !== null && melhor >= HORA ? 'mj-comprido' : undefined}>{melhor === null ? '–' : formatarTempo(melhor)}</b>
                      <small>{limpas === 1 ? '1 mesa' : `${limpas} mesas`}</small>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
        <p className="mj-explica">O melhor tempo vale sem dica e sem rearranjar.</p>
      </div>
    </Tela>
  );
}
