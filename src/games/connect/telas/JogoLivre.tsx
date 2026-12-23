import { useState } from 'react';
import { Barra, NomeDoNivel } from '../componentes/Comuns';
import { TAMANHOS, type Tamanho } from '../motor/geometria';
import { NIVEIS, niveisDe, type Nivel } from '../motor/niveis';
import { rotuloDaFase, type EstadoDoConnect } from '../regras';

interface Props {
  tamanho: Tamanho;
  nivel: Nivel;
  guardada: EstadoDoConnect | null;
  pronta: boolean;
  continuar: () => void;
  jogar: (n: Tamanho, nivel: Nivel) => void;
  voltar: () => void;
}

const FRASES: Readonly<Record<Nivel, string>> = {
  1: 'Uma saída leva à outra. Bom para relaxar.',
  2: 'De vez em quando, imagine o próximo passo.',
  3: 'Pense dois ou três trechos antes de riscar.',
  4: 'Estude o piso inteiro. Vai longe.',
};

export function JogoLivre({ tamanho, nivel, guardada, pronta, continuar, jogar, voltar }: Props) {
  const [n, setN] = useState(tamanho);
  const [querido, setQuerido] = useState(nivel);
  // No 5×5 só há dois níveis; voltando para um tamanho maior, a escolha da pessoa volta também.
  const niveis = niveisDe(n);
  const v = niveis.includes(querido) ? querido : niveis[niveis.length - 1];

  return (
    <div className="cn-tela">
      <Barra titulo="Jogo livre" voltar={voltar} />
      <div className="cn-tamanhos" role="group" aria-label="Tamanho">
        {TAMANHOS.map((t) => (
          <button key={t} type="button" aria-pressed={t === n} onClick={() => setN(t)}>
            <Grade n={t} />
            {t}×{t}
          </button>
        ))}
      </div>
      <div className="cn-niveis" role="group" aria-label="Nível">
        {NIVEIS.map((x) => (
          <button key={x} type="button" className="cn-cartao" aria-pressed={x === v} disabled={!niveis.includes(x)} onClick={() => setQuerido(x)}>
            <span>
              <strong>
                <NomeDoNivel nivel={x} />
              </strong>
              <small>{niveis.includes(x) ? FRASES[x] : 'A partir do 6×6.'}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="cn-rodape">
        {guardada && (
          <button type="button" className="cn-botao" onClick={continuar}>
            Continuar a guardada · {rotuloDaFase(guardada.n, guardada.nivel)}
          </button>
        )}
        <button type="button" className="cn-botao cn-principal cn-grande" disabled={!pronta} onClick={() => jogar(n, v)}>
          Jogar
        </button>
      </div>
    </div>
  );
}

/** O tamanho desenhado: quadradinhos de verdade, na mesma largura. */
function Grade({ n }: { n: number }) {
  return (
    <svg viewBox={`0 0 ${n} ${n}`} aria-hidden="true">
      {Array.from({ length: n * n }, (_, i) => (
        <rect key={i} x={(i % n) + 0.08} y={Math.floor(i / n) + 0.08} width="0.84" height="0.84" rx="0.14" />
      ))}
    </svg>
  );
}
