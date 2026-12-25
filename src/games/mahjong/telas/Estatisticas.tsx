import type { CSSProperties } from 'react';
import { Barra, Tela } from '../componentes/Comuns';
import { PAPEL, type Tema } from '../folheto';
import type { Historia, Marca } from '../historia';
import { TAMANHOS, type Tamanho } from '../motor/geometria';
import { NIVEIS, type Nivel } from '../motor/niveis';
import { formatarTempo } from '../regras';
import { NOME_DO_TAMANHO } from '../textos';

const HORA = 3_600_000;
/** Cada tamanho no seu papel. */
const COR: Readonly<Record<Tamanho, Nivel>> = { curta: 'facil', media: 'medio' };

/** As marcas de todos os níveis numa só. */
function juntar(porNivel: Readonly<Record<Nivel, Marca>>): Marca {
  const todas = NIVEIS.map((n) => porNivel[n]);
  const tempos = todas.map((m) => m.melhor).filter((t) => t !== null);
  return { limpas: todas.reduce((soma, m) => soma + m.limpas, 0), melhor: tempos.length ? Math.min(...tempos) : null };
}

export function Estatisticas({ marcas, tema, voltar }: { marcas: Historia['marcas']; tema: Tema; voltar: () => void }) {
  return (
    <Tela nome="Estatísticas">
      <Barra titulo="Estatísticas" voltar={voltar} />
      <div className="mj-corpo-tela mj-marcas">
        {TAMANHOS.map((t) => {
          const { limpas, melhor } = juntar(marcas[t]);
          return (
            <section key={t} style={{ '--papel': PAPEL[COR[t]][tema] } as CSSProperties}>
              <h2>{NOME_DO_TAMANHO[t]}</h2>
              <p>
                <b>{limpas}</b>
                <small>{limpas === 1 ? 'mesa limpa' : 'mesas limpas'}</small>
              </p>
              <p>
                <b className={melhor !== null && melhor >= HORA ? 'mj-comprido' : undefined}>{melhor === null ? '–' : formatarTempo(melhor)}</b>
                <small>melhor tempo</small>
              </p>
            </section>
          );
        })}
        <p className="mj-explica">O melhor tempo vale sem dica e sem embaralhar.</p>
      </div>
    </Tela>
  );
}
