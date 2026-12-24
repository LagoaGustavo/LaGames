import { Pagina } from '../componentes/Comuns';
import { RodaVazia } from '../componentes/Desenhos';
import { LETRAS, MENOS_PALAVRAS, maisPalavras, type Letras } from '../motor/acervo';
import { quantasCom } from '../preferencias';
import type { Partida } from '../regras';

const ATALHOS = [4, 6, 8, 12];

interface Props {
  letras: Letras;
  /** A escolha guardada: pode passar do limite destas letras. */
  quantas: number;
  guardada: Partida | null;
  escolher: (letras: Letras, quantas: number) => void;
  continuar: () => void;
  jogar: () => void;
  voltar: () => void;
}

export function JogoLivre({ letras, quantas, guardada, escolher, continuar, jogar, voltar }: Props) {
  const q = quantasCom(letras, quantas);
  const maximo = maisPalavras(letras);
  return (
    <Pagina titulo="Jogo livre" voltar={voltar}>
      <h2 id="cz-letras">Letras na roda</h2>
      <div className="cz-letras" role="group" aria-labelledby="cz-letras">
        {LETRAS.map((n) => (
          <button key={n} type="button" className="cz-chip" aria-pressed={n === letras} aria-label={`${n} letras`} onClick={() => escolher(n, quantas)}>
            <RodaVazia letras={n} />
            {n}
          </button>
        ))}
      </div>
      <h2 id="cz-palavras">Palavras na grade</h2>
      <div className="cz-conta">
        <button type="button" aria-label="Menos uma palavra" aria-disabled={q <= MENOS_PALAVRAS} onClick={() => escolher(letras, Math.max(q - 1, MENOS_PALAVRAS))}>
          −
        </button>
        <b role="status">{q} palavras</b>
        <button type="button" aria-label="Mais uma palavra" aria-disabled={q >= maximo} onClick={() => escolher(letras, Math.min(q + 1, maximo))}>
          +
        </button>
      </div>
      <div className="cz-atalhos" role="group" aria-labelledby="cz-palavras">
        {ATALHOS.filter((n) => n <= maximo).map((n) => (
          <button key={n} type="button" className="cz-chip" aria-pressed={n === q} aria-label={`${n} palavras`} onClick={() => escolher(letras, n)}>
            {n}
          </button>
        ))}
      </div>
      <div className="cz-embaixo">
        {guardada && (
          <button type="button" className="cz-bt cz-claro" onClick={continuar}>
            Continuar a guardada · {guardada.achadas.length} de {guardada.quantas}
          </button>
        )}
        <button type="button" className="cz-bt cz-cheio" onClick={jogar}>
          Jogar
        </button>
      </div>
    </Pagina>
  );
}
