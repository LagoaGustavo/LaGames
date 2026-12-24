import { useEffect, useRef } from 'react';
import { Pagina } from '../componentes/Comuns';
import { Rodinha } from '../componentes/Desenhos';

/** A roda do exemplo: M, A, C, A viram MAÇÃ. */
const LETRAS = 'AACM';
const casas = (texto: string, cheia: boolean) =>
  [...texto].map((l, i) => (
    <span key={i} className={cheia ? 'cz-casa cz-sim' : 'cz-casa'}>
      {l.trim()}
    </span>
  ));

const CARTOES = [
  {
    titulo: 'Ligue as letras',
    texto: 'Arraste o dedo de uma à outra e solte. Não ligue para acentos: A vale também Á, Â e Ã, e C vale Ç.',
    desenho: (
      <>
        <Rodinha letras={LETRAS} traco={[3, 0, 2, 1]} fala="As letras M, A, C e A, ligadas, formam maçã" />
        <div className="cz-exemplo" aria-hidden="true">
          {casas('MAÇÃ', true)}
        </div>
      </>
    ),
  },
  {
    titulo: 'Ou toque nelas',
    texto: 'Toque uma letra por vez, na ordem, e depois em Enviar.',
    desenho: (
      <>
        <div className="cz-meio" aria-hidden="true">
          <span className="cz-lado">Apagar</span>
          <span className="cz-fala">MA</span>
          <span className="cz-lado cz-forte">Enviar</span>
        </div>
        <Rodinha letras={LETRAS} traco={[3, 0]} fala="As letras M e A já tocadas" />
      </>
    ),
  },
  {
    titulo: 'Complete a grade',
    texto: 'Uma palavra que não está na grade conta como extra. Travou? A Dica abre uma letra, quantas vezes você quiser.',
    desenho: (
      <div className="cz-exemplo cz-cruzado" aria-hidden="true">
        {casas('MAÇÃ', true)}
        {casas('  ', false)}
      </div>
    ),
  },
];

interface Props {
  passo: number;
  /** Vem uma partida depois. */
  antesDeJogar: boolean;
  mudarPasso: (n: number) => void;
  /** A seta: um cartão para trás; no primeiro, a tela de onde veio. */
  voltar: () => void;
  terminar: () => void;
}

export function ComoJogar({ passo, antesDeJogar, mudarPasso, voltar, terminar }: Props) {
  const { titulo, texto, desenho } = CARTOES[passo];
  const ultimo = passo === CARTOES.length - 1;
  const h2 = useRef<HTMLHeadingElement>(null);
  const antes = useRef(passo);
  useEffect(() => {
    if (antes.current !== passo) {
      h2.current?.closest('.cz-pagina')?.scrollTo(0, 0); // a página é a mesma nos três cartões
      h2.current?.focus({ preventScroll: true });
    }
    antes.current = passo;
  }, [passo]);
  return (
    <Pagina titulo="Como jogar" voltar={voltar} classe="cz-como">
      <div className="cz-passo">
        {desenho}
        <h2 ref={h2} tabIndex={-1}>
          {titulo}
        </h2>
        <p>{texto}</p>
      </div>
      <div className="cz-pontos" role="img" aria-label={`Cartão ${passo + 1} de ${CARTOES.length}`}>
        {CARTOES.map((_, i) => (
          <i key={i} className={i === passo ? 'cz-on' : undefined} />
        ))}
      </div>
      <button type="button" className="cz-bt cz-cheio" onClick={() => (ultimo ? terminar() : mudarPasso(passo + 1))}>
        {!ultimo ? 'Próximo' : antesDeJogar ? 'Jogar' : 'Entendi'}
      </button>
      {!ultimo && (
        <button type="button" className="cz-bt" onClick={terminar}>
          Pular
        </button>
      )}
    </Pagina>
  );
}
