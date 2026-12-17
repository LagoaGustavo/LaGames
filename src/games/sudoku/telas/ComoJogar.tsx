/**
 * [2] Como jogar: 3 cartões, um por vez, com um mini-tabuleiro e 2 linhas de texto. Aparece
 * sozinho na primeira partida (cobre o tempo de preparo; o último botão espera o puzzle) e
 * quando o jogador pede, na abertura e na pausa. "Voltar" do celular = Pular.
 * A cada cartão o foco vai para o título (o leitor de tela lê o cartão novo; o Tab segue dali).
 */
import { useEffect, useRef, useState } from 'react';
import { Icone } from '../componentes/Icone';

interface Props {
  /** Na primeira partida: o último botão é "Jogar" e espera o puzzle ficar pronto. */
  primeira: boolean;
  /** O puzzle já chegou (só importa na primeira). */
  pronto: boolean;
  terminar: () => void;
}

const CARTOES = [
  {
    titulo: 'A regra é uma só',
    texto: 'Cada linha, coluna e caixa tem os números de 1 a 9, sem repetir. Alguns já vêm escritos.',
  },
  {
    titulo: 'Dois jeitos de jogar',
    texto: 'Toque numa casa e depois no número. Ou segure um número para ver onde ele pode ir e pintar várias casas.',
  },
  {
    titulo: 'Anote e peça ajuda',
    texto: 'O lápis escreve possibilidades pequenininhas. Travou? A dica mostra onde olhar e explica o porquê. Não existe limite de erros.',
  },
] as const;

export function ComoJogar({ primeira, pronto, terminar }: Props) {
  const [k, setK] = useState(0);
  const ultimo = k === CARTOES.length - 1;
  const esperando = primeira && ultimo && !pronto;
  const cartao = CARTOES[k];
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
  }, [k]);
  return (
    <div className="sd-tela sd-como">
      <div className="sd-como-cartao" key={k}>
        <MiniTabuleiro cartao={k} />
        <h1 className="sd-como-titulo" ref={titulo} tabIndex={-1}>
          <span className="sd-so-leitor">
            Como jogar, {k + 1} de {CARTOES.length}:{' '}
          </span>
          {cartao.titulo}
        </h1>
        <p>{cartao.texto}</p>
      </div>
      <div className="sd-como-pontos" aria-hidden="true">
        {CARTOES.map((_, i) => (
          <span key={i} data-atual={i === k || undefined} />
        ))}
      </div>
      <button type="button" className="sd-botao sd-botao-principal" onClick={ultimo ? terminar : () => setK(k + 1)} disabled={esperando}>
        {esperando ? 'Preparando…' : ultimo ? (primeira ? 'Jogar' : 'Entendi') : 'Próximo'}
      </button>
      {!ultimo && (
        <button type="button" className="sd-link" onClick={terminar}>
          Pular
        </button>
      )}
    </div>
  );
}

/** O mini-tabuleiro de cada cartão (só desenho). */
function MiniTabuleiro({ cartao }: { cartao: number }) {
  if (cartao === 2) {
    return (
      <div className="sd-mini-casa" aria-hidden="true">
        {[1, 0, 3, 0, 0, 0, 0, 8, 0].map((d, i) => (
          <span key={i}>{d || ''}</span>
        ))}
        <span className="sd-mini-dica">
          <Icone nome="dica" />
        </span>
      </div>
    );
  }
  // Cartão 1: uma linha, uma coluna e uma caixa acesas. Cartão 2: uma casa e a tecla.
  const aceso = (i: number) => {
    const l = Math.floor(i / 9);
    const c = i % 9;
    if (cartao === 0) return l === 1 || c === 6 || (l >= 6 && c < 3);
    return false;
  };
  const NUMEROS: Record<number, number> = { 0: 5, 4: 3, 12: 7, 20: 1, 30: 9, 41: 4, 47: 2, 55: 8, 64: 6, 73: 5, 79: 2 };
  return (
    <div className="sd-mini" aria-hidden="true">
      <div className="sd-mini-grade">
        {Array.from({ length: 81 }, (_, i) => (
          <span key={i} data-aceso={aceso(i) || undefined} data-sel={(cartao === 1 && i === 40) || undefined}>
            {NUMEROS[i] ?? (cartao === 1 && i === 40 ? 6 : '')}
          </span>
        ))}
      </div>
      {cartao === 1 && (
        <div className="sd-mini-teclas">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <span key={d} data-apertada={d === 6 || undefined}>
              {d}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
