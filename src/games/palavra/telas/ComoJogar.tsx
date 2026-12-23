/**
 * [6] Como jogar: as três dicas e a barra, com as peças de verdade, e o resto em itens que abrem ao tocar.
 * Abre sozinha na primeira vez.
 */
import { classeDaPeca } from '../componentes/Grade';
import { Topo } from '../componentes/Topo';
import { LETRAS, TENTATIVAS, type Dica } from '../motor/dicas';
import { ACENTOS, LETRAS_REPETIDAS, NA_CORRIDA } from '../textos';

const DICAS: readonly { letra: string; dica: Dica; nome: string; quer: string }[] = [
  { letra: 'C', dica: 2, nome: 'No lugar', quer: 'Pode deixar onde está.' },
  { letra: 'A', dica: 1, nome: 'Em outro lugar', quer: 'Ela existe, mas em outra casa.' },
  { letra: 'M', dica: 0, nome: 'Não está', quer: 'Pode esquecer essa.' },
];

const ITENS = [
  { nome: 'Letras repetidas', texto: LETRAS_REPETIDAS },
  { nome: 'Acentos', texto: ACENTOS },
  { nome: 'Corrida', texto: NA_CORRIDA },
];

export function ComoJogar({ coberta, fechar, verCreditos }: { coberta: boolean; fechar: () => void; verCreditos: () => void }) {
  return (
    <main className="pl-dentro pl-sobre" inert={coberta}>
      <Topo titulo="Como jogar" voltar={fechar} />
      <div className="pl-tela">
        <p>Escreva uma palavra de {LETRAS} letras e toque em TENTAR. O desenho de cada letra é a resposta:</p>
        <ul className="pl-dicas">
          {DICAS.map(({ letra, dica, nome, quer }) => (
            <li key={nome}>
              <Pecas palavra={letra} dicas={[dica]} />
              <span>
                <b>{nome}</b> {quer}
              </span>
            </li>
          ))}
        </ul>
        <p>
          Letras certas vizinhas se juntam. As {LETRAS} numa barra só: você achou. São até {TENTATIVAS} tentativas.
        </p>
        <div className="pl-exemplo">
          <Pecas palavra="TANTO" dicas={[0, 2, 2, 2, 2]} />
          <Pecas palavra="CANTO" dicas={[2, 2, 2, 2, 2]} />
        </div>
        <div>
          {ITENS.map(({ nome, texto }) => (
            <details key={nome} className="pl-mais">
              <summary>{nome}</summary>
              <p>{texto}</p>
            </details>
          ))}
        </div>
        <div className="pl-fim pl-botoes">
          <button type="button" className="pl-botao pl-cheio" onClick={fechar}>
            Entendi
          </button>
          <button type="button" className="pl-link" onClick={verCreditos}>
            Créditos
          </button>
        </div>
      </div>
    </main>
  );
}

/** Um pedaço de linha da grade, parado. É só desenho: o texto ao lado diz o mesmo. */
function Pecas({ palavra, dicas }: { palavra: string; dicas: readonly Dica[] }) {
  return (
    <span className="pl-linha" aria-hidden="true">
      {[...palavra].map((letra, i) => (
        <span key={i} className={`pl-casa ${classeDaPeca(dicas, i)}`}>
          <span className="pl-letra">{letra}</span>
        </span>
      ))}
    </span>
  );
}
