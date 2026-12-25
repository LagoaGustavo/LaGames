import { memo } from 'react';
import { Barra, BotaoLargo, Tela } from '../componentes/Comuns';
import { TAMANHOS, type Formacao } from '../motor/geometria';
import { ALGORITMO, regrasDaVersao } from '../motor/niveis';
import type { TamanhoLivre } from '../preferencias';
import { NOME_DO_TAMANHO, textoDosPares } from '../textos';

interface Props {
  tamanho: TamanhoLivre;
  mudar: (tamanho: TamanhoLivre) => void;
  jogar: () => void;
  /** Começa pela formação deste id. */
  escolher: (formacao: string) => void;
  voltar: () => void;
}

const ESCOLHAS: readonly TamanhoLivre[] = ['sortida', ...TAMANHOS];
const { formacoes } = regrasDaVersao(ALGORITMO);

/** A formação vista de cima, peça por peça. */
const Planta = memo(function Planta({ formacao: f }: { formacao: Formacao }) {
  const deBaixoParaCima = [...f.pos].sort((a, b) => a.z - b.z);
  return (
    <svg className="mj-planta" viewBox={`-1 -1 ${f.largura + 2} ${f.altura * 1.25 + 2}`} aria-hidden="true">
      {deBaixoParaCima.map(({ x, y, z }) => (
        <rect key={`${x} ${y} ${z}`} className={`mj-camada${z}`} x={x - z * 0.25 + 0.1} y={(y - z * 0.25) * 1.25 + 0.1} width="1.8" height="2.3" rx=".3" />
      ))}
    </svg>
  );
});

export function JogoLivre({ tamanho, mudar, jogar, escolher, voltar }: Props) {
  return (
    <Tela nome="Jogo livre">
      <Barra titulo="Jogo livre" voltar={voltar} />
      <div className="mj-corpo-tela mj-livre">
        <div className="mj-trio" role="group" aria-label="Tamanho">
          {ESCOLHAS.map((t) => (
            <button key={t} type="button" aria-pressed={t === tamanho} onClick={() => mudar(t)}>
              {NOME_DO_TAMANHO[t]}
            </button>
          ))}
        </div>
        <BotaoLargo titulo="Jogar" principal aoTocar={jogar} />
        <h2 id="mj-mesas">Ou escolha a mesa</h2>
        <div className="mj-mesas" role="group" aria-labelledby="mj-mesas">
          {TAMANHOS.flatMap((t) => formacoes[t]).map((f) => (
            <button key={f.id} type="button" onClick={() => escolher(f.id)}>
              <Planta formacao={f} />
              <b>{f.nome}</b>
              <small>{textoDosPares(f.n / 2)}</small>
            </button>
          ))}
        </div>
      </div>
    </Tela>
  );
}
