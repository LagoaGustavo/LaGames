/** Três cartões: o par, as livres e o espaço. As figuras são enfeite: o texto diz tudo. */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { BotaoLargo, Tela } from '../componentes/Comuns';
import { RAIOS } from '../componentes/peca';
import { PecaSolta } from '../componentes/PecaSolta';
import { useTranca } from '../componentes/tranca';
import { ESPACOS } from '../regras';
import { COMO_JOGAR } from '../textos';

interface Atriz {
  id: string;
  /** A coluna dela na mesa e a posição no espaço. */
  mesa: number;
  vaga: number;
  /** A cena que ela faz, em mahjong.css. */
  cena?: string;
}

const PAR: readonly Atriz[] = [
  { id: 'peixe', mesa: 1, vaga: -1 },
  { id: 'lua', mesa: 2, vaga: -1 },
  { id: 'galo', mesa: 0, vaga: 0, cena: 'primeira' },
  { id: 'galo', mesa: 3, vaga: 0, cena: 'segunda' },
];
const CHEIO: readonly Atriz[] = [
  { id: 'sol', mesa: -1, vaga: 0 },
  { id: 'caju', mesa: -1, vaga: 1 },
  { id: 'galo', mesa: -1, vaga: 3 },
  { id: 'lua', mesa: -1, vaga: 2, cena: 'sai' },
  { id: 'peixe', mesa: 1, vaga: -1, cena: 'nao-cabe' },
  { id: 'lua', mesa: 2, vaga: 2, cena: 'entra' },
];

/** O espaço em cima, a mesa embaixo, e as peças que vão de um para a outra. */
function Palco({ nome, atrizes, children }: { nome: string; atrizes: readonly Atriz[]; children?: ReactNode }) {
  return (
    <div className={`mj-fig mj-palco mj-${nome}`}>
      <div className="mj-vagas">
        {Array.from({ length: ESPACOS }, (_, k) => (
          <i key={k} />
        ))}
      </div>
      {children}
      {atrizes.map(({ id, mesa, vaga, cena }, k) => (
        <span
          key={k}
          className={`mj-atriz${cena ? ` mj-${cena}` : mesa < 0 ? ' mj-guardada' : ''}`}
          style={{ '--mesa': mesa, '--vaga': vaga } as CSSProperties}
        >
          <PecaSolta id={id} />
        </span>
      ))}
    </div>
  );
}

const FILEIRA = [
  { id: 'peixe', livre: true },
  { id: 'caju', livre: false },
  { id: 'lua', livre: false },
  { id: 'viola', livre: true },
] as const;

/** Quatro em fila e uma por cima das duas do meio. */
function FiguraDasLivres() {
  return (
    <div className="mj-fig mj-fig-livres">
      {FILEIRA.map(({ id, livre }, coluna) => (
        <PecaSolta key={id} id={id} em={[coluna, 0]} jeito={livre ? undefined : 'presa'} />
      ))}
      <PecaSolta id="sol" em={[1.385, -0.5]} />
      <p>
        {FILEIRA.map(({ id, livre }) => (
          <span key={id}>{livre ? 'livre' : 'presa'}</span>
        ))}
      </p>
    </div>
  );
}

const FIGURAS: readonly ReactNode[] = [
  <Palco nome="fig-par" atrizes={PAR}>
    <i className="mj-golpe" dangerouslySetInnerHTML={{ __html: RAIOS }} />
  </Palco>,
  <FiguraDasLivres />,
  <Palco nome="fig-cheio" atrizes={CHEIO} />,
];

/** `terminar`: Pular, Pronto e o "voltar" do celular fazem o mesmo. */
export function ComoJogar({ terminar }: { terminar: () => void }) {
  const [cartao, setCartao] = useState(0);
  const { trancar, guarda } = useTranca(true);
  /** Um toque duplo passa um cartão só: não há como voltar ao que foi pulado. */
  const proximo = () => {
    trancar();
    setCartao(cartao + 1);
  };
  const { titulo, texto } = COMO_JOGAR[cartao];
  const ultimo = cartao === COMO_JOGAR.length - 1;
  return (
    <Tela nome="Como jogar" guarda={guarda}>
      <div className="mj-como">
        <button type="button" className="mj-pular" onClick={terminar}>
          Pular
        </button>
        <div key={cartao} className="mj-lugar-da-fig" aria-hidden="true">
          {FIGURAS[cartao]}
        </div>
        <div className="mj-texto" aria-live="polite">
          <div key={cartao}>
            <h1>{titulo}</h1>
            <p>{texto}</p>
          </div>
        </div>
        <p className="mj-pontos" role="img" aria-label={`Cartão ${cartao + 1} de ${COMO_JOGAR.length}`}>
          {COMO_JOGAR.map((c, k) => (
            <i key={c.titulo} className={k === cartao ? 'mj-aqui' : undefined} />
          ))}
        </p>
        <BotaoLargo titulo={ultimo ? 'Pronto' : 'Próximo'} principal aoTocar={ultimo ? terminar : proximo} />
      </div>
    </Tela>
  );
}
