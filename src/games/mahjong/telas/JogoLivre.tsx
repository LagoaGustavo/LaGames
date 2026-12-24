import type { CSSProperties } from 'react';
import { Barra, BotaoLargo, Tela } from '../componentes/Comuns';
import { PAPEL, type Tema } from '../folheto';
import { formacaoPorId } from '../motor/formacoes';
import { TAMANHOS, type Formacao, type Tamanho } from '../motor/geometria';
import { NIVEIS, type Nivel } from '../motor/niveis';
import { NOME_DO_NIVEL, NOME_DO_TAMANHO, SOBRE_O_NIVEL, SOBRE_O_TAMANHO } from '../textos';

interface Props {
  tamanho: Tamanho;
  nivel: Nivel;
  tema: Tema;
  mudar: (escolha: { ultimoTamanho?: Tamanho; ultimoNivel?: Nivel }) => void;
  jogar: () => void;
  voltar: () => void;
}

const EXEMPLO: Readonly<Record<Tamanho, Formacao>> = { curta: formacaoPorId('curta-pipa')!, media: formacaoPorId('media-ilha')! };

/** A formação vista de cima, peça por peça. */
function Planta({ formacao: f }: { formacao: Formacao }) {
  const deBaixoParaCima = [...f.pos].sort((a, b) => a.z - b.z);
  return (
    <svg className="mj-planta" viewBox={`-1 -1 ${f.largura + 2} ${f.altura * 1.25 + 2}`} aria-hidden="true">
      {deBaixoParaCima.map(({ x, y, z }) => (
        <rect key={`${x} ${y} ${z}`} className={`mj-camada${z}`} x={x - z * 0.25 + 0.1} y={(y - z * 0.25) * 1.25 + 0.1} width="1.8" height="2.3" rx=".3" />
      ))}
    </svg>
  );
}

export function JogoLivre({ tamanho, nivel, tema, mudar, jogar, voltar }: Props) {
  return (
    <Tela nome="Jogo livre">
      <Barra titulo="Jogo livre" voltar={voltar} />
      <div className="mj-corpo-tela mj-livre">
        <h2 id="mj-tamanho">Tamanho</h2>
        <div className="mj-tamanhos" role="group" aria-labelledby="mj-tamanho">
          {TAMANHOS.map((t) => (
            <button key={t} type="button" aria-pressed={t === tamanho} onClick={() => mudar({ ultimoTamanho: t })}>
              <Planta formacao={EXEMPLO[t]} />
              <b>{NOME_DO_TAMANHO[t]}</b>
              <small>{SOBRE_O_TAMANHO[t]}</small>
            </button>
          ))}
        </div>
        <h2 id="mj-nivel">Nível</h2>
        <div className="mj-niveis" role="group" aria-labelledby="mj-nivel">
          {NIVEIS.map((n) => (
            <button key={n} type="button" aria-pressed={n === nivel} style={{ '--papel': PAPEL[n][tema] } as CSSProperties} onClick={() => mudar({ ultimoNivel: n })}>
              <b>{NOME_DO_NIVEL[n]}</b>
            </button>
          ))}
        </div>
        <p className="mj-explica" aria-live="polite">
          {SOBRE_O_NIVEL[nivel]}
        </p>
        <BotaoLargo titulo="Jogar" principal aoTocar={jogar} />
      </div>
    </Tela>
  );
}
