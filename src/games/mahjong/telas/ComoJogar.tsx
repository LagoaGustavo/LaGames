/** Três cartões: o par, as livres e o folheto. As figuras são enfeite: o texto diz tudo. */
import { useMemo, useState, type ReactNode } from 'react';
import { BotaoLargo, Tela } from '../componentes/Comuns';
import { RAIOS } from '../componentes/peca';
import { PecaSolta } from '../componentes/PecaSolta';
import { useTranca } from '../componentes/tranca';
import { folheto, type Tema } from '../folheto';
import { COMO_JOGAR, diaEMes } from '../textos';

const FILEIRA = [
  { id: 'peixe', livre: true },
  { id: 'caju', livre: false },
  { id: 'lua', livre: false },
  { id: 'viola', livre: true },
] as const;

/** Um folheto de exemplo. */
const DESENHOS_DO_EXEMPLO = [
  'jangada', 'caranguejo', 'abacaxi', 'triangulo', 'sol', 'carta', 'pipa', 'galo', 'sombrinha', 'moringa', 'beijaflor', 'borboleta',
  'sanfona', 'bandeirinhas', 'caju', 'piao', 'flor', 'milho', 'coracao', 'chave', 'roda', 'concha', 'peixe', 'zabumba',
];

function FiguraDoPar() {
  return (
    <div className="mj-fig mj-fig-par">
      <i className="mj-golpe mj-parado" dangerouslySetInnerHTML={{ __html: RAIOS }} />
      <PecaSolta id="galo" jeito="escolhida" />
      <PecaSolta id="galo" jeito="escolhida" />
    </div>
  );
}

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

function FiguraDoFolheto({ tema }: { tema: Tema }) {
  const papel = useMemo(() => ({ __html: folheto({ desenhos: DESENHOS_DO_EXEMPLO, nivel: 'facil', titulo: diaEMes('2026-12-20'), tema }) }), [tema]);
  return <div className="mj-fig mj-fig-folheto" dangerouslySetInnerHTML={papel} />;
}

/** `terminar`: Pular, Pronto e o "voltar" do celular fazem o mesmo. */
export function ComoJogar({ tema, terminar }: { tema: Tema; terminar: () => void }) {
  const [cartao, setCartao] = useState(0);
  const { trancar, guarda } = useTranca(true);
  /** Um toque duplo passa um cartão só: não há como voltar ao que foi pulado. */
  const proximo = () => {
    trancar();
    setCartao(cartao + 1);
  };
  const figuras: readonly ReactNode[] = [<FiguraDoPar />, <FiguraDasLivres />, <FiguraDoFolheto tema={tema} />];
  const { titulo, texto } = COMO_JOGAR[cartao];
  const ultimo = cartao === COMO_JOGAR.length - 1;
  return (
    <Tela nome="Como jogar" guarda={guarda}>
      <div className="mj-como">
        <button type="button" className="mj-pular" onClick={terminar}>
          Pular
        </button>
        <div key={cartao} className="mj-lugar-da-fig" aria-hidden="true">
          {figuras[cartao]}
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
