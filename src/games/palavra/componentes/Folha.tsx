/**
 * A folha do resultado (design, telas [4] e [5]): sobe no lugar do teclado, e a grade fica inteira à
 * vista. A cor do acerto não aparece aqui: a palavra que não saiu vem só no contorno.
 */
import { useFoco, useSurdez } from '../ganchos';
import { grafia } from '../palavras/dicionario';
import { FOLHA_SURDA_MS } from '../roteiro';
import type { Partida } from '../solo/regras';
import { A_PALAVRA_ERA, fraseDoAcerto, fraseDoNaoDeu, PROXIMA, tituloDoAcerto, type Quando } from '../textos';

interface Props {
  partida: Partida;
  /** A data do celular agora: a do dia pode ter terminado depois da meia-noite. */
  hoje: string;
  jogarDia: () => void;
  /** O jogo livre: continua a que está no meio ou começa outra. */
  jogarLivre: () => void;
  compartilhar: () => void;
  irParaOInicio: () => void;
}

export function FolhaDoResultado({ partida, hoje, jogarDia, jogarLivre, compartilhar, irParaOInicio }: Props) {
  const quando: Quando = partida.data === undefined ? 'livre' : partida.data < hoje ? 'ontem' : 'hoje';
  // O foco vem para a folha, e não para um botão: um Enter a mais do teclado físico não começa outra.
  const folha = useFoco<HTMLElement>();
  // Os botões sobem para onde estava o TENTAR: o segundo toque de quem tocou duas vezes não é deles.
  const surda = useSurdez(FOLHA_SURDA_MS);

  return (
    <section ref={folha} className="pl-folha" tabIndex={-1} aria-label="Resultado" {...surda}>
      {partida.fim === 'acertou' ? (
        <div>
          <h2>{tituloDoAcerto(partida.palpites.length)}</h2>
          <p>{fraseDoAcerto(partida.palpites.length, quando)}</p>
        </div>
      ) : (
        <>
          <div>
            <p>
              {A_PALAVRA_ERA} <span className="pl-so-leitor">{grafia(partida.secreta).toUpperCase()}</span>
            </p>
            <p className="pl-linha pl-revelada" aria-hidden="true">
              {[...grafia(partida.secreta).toUpperCase()].map((letra, i) => (
                <span key={i} className="pl-casa">
                  <span className="pl-letra">{letra}</span>
                </span>
              ))}
            </p>
          </div>
          <p>{fraseDoNaoDeu(quando)}</p>
        </>
      )}
      <div className="pl-botoes">
        <button type="button" className="pl-botao pl-cheio" onClick={quando === 'ontem' ? jogarDia : jogarLivre}>
          {PROXIMA[quando]}
        </button>
        {/* A livre que não deu não tem o que contar. */}
        {quando === 'livre' && partida.fim === 'naoDeu' ? (
          <button type="button" className="pl-botao" onClick={irParaOInicio}>
            Início
          </button>
        ) : (
          <button type="button" className="pl-botao" onClick={compartilhar}>
            Compartilhar
          </button>
        )}
      </div>
    </section>
  );
}
