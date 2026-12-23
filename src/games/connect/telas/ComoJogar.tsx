/** Três cartões. O terceiro ensina a regra que mais confunde: não deixar buraco no chão. */
import { useState } from 'react';
import { PisoParado } from '../componentes/PisoParado';
import { faseDe, type Caminho } from '../motor/geometria';

const N = 6;
// Uma fase de verdade e um jeito de ligar tudo que deixa quatro casas vazias.
const SOLUCAO: readonly Caminho[] = [
  [6, 0, 1, 2, 3, 4, 5, 11, 17],
  [30, 24, 18, 12, 13, 7, 8, 9, 10, 16, 22, 23, 29, 35, 34],
  [14, 15, 21],
  [25, 31, 32, 33, 27, 28],
  [19, 20, 26],
];
const COM_BURACO: readonly Caminho[] = [SOLUCAO[0], [30, 31, 32, 33, 34], SOLUCAO[2], [25, 24, 18, 12, 13, 7, 8, 9, 10, 16, 22, 28], SOLUCAO[4]];
const FASE = faseDe(N, SOLUCAO);
const usadas = new Set(COM_BURACO.flat());
const BURACOS = Array.from({ length: N * N }, (_, i) => i).filter((i) => !usadas.has(i));

const CARTOES: readonly { titulo: string; texto: string; desenho: string; caminhos: readonly Caminho[]; vazias?: readonly number[] }[] = [
  {
    titulo: 'Ligue as peças iguais',
    texto: 'Arraste o dedo de uma peça até a outra da mesma cor e do mesmo símbolo. Também dá para tocar na peça e depois numa casa em linha reta.',
    desenho: 'Duas peças da cor Telha, com uma bola, ligadas por um caminho.',
    caminhos: [SOLUCAO[0], [], [], [], []],
  },
  {
    titulo: 'Os caminhos não se cruzam',
    texto: 'Passar por cima de outra cor corta o caminho dela. Recuou o dedo sem soltar? Ele volta. E o Desfazer nunca acaba.',
    desenho: 'Quatro caminhos lado a lado, sem se cruzar.',
    caminhos: [SOLUCAO[0], [], SOLUCAO[2], SOLUCAO[3], SOLUCAO[4]],
  },
  {
    titulo: 'Não deixe buraco no chão',
    texto: 'Ligar todas as peças não basta: todas as casas precisam de piso. Se sobrar alguma, dê uma volta maior com um dos caminhos.',
    desenho: `Todas as peças ligadas, mas com ${BURACOS.length} casas vazias marcadas.`,
    caminhos: COM_BURACO,
    vazias: BURACOS,
  },
];

export function ComoJogar({ primeira, terminar }: { primeira: boolean; terminar: () => void }) {
  const [i, setI] = useState(0);
  const cartao = CARTOES[i];
  const ultimo = i === CARTOES.length - 1;
  return (
    <div className="cn-tela">
      <header className="cn-barra cn-barra-direita">
        <button type="button" className="cn-botao cn-pequeno" onClick={terminar}>
          {primeira ? 'Pular' : 'Fechar'}
        </button>
      </header>
      <div className="cn-lugar-do-piso">
        <PisoParado fase={FASE} caminhos={cartao.caminhos} vazias={cartao.vazias} rotulo={cartao.desenho} />
      </div>
      <section className="cn-folha cn-aula">
        <div aria-live="polite">
          <h1>{cartao.titulo}</h1>
          <p>{cartao.texto}</p>
        </div>
        <div className="cn-pontos" role="img" aria-label={`Cartão ${i + 1} de ${CARTOES.length}`}>
          {CARTOES.map((c, k) => (
            <i key={c.titulo} className={k === i ? 'cn-cheio' : undefined} />
          ))}
        </div>
        <div className={i ? 'cn-dois' : undefined}>
          {i > 0 && (
            <button type="button" className="cn-botao" onClick={() => setI(i - 1)}>
              Anterior
            </button>
          )}
          <button type="button" className="cn-botao cn-principal cn-largo" onClick={() => (ultimo ? terminar() : setI(i + 1))}>
            {!ultimo ? 'Próximo' : primeira ? 'Jogar' : 'Entendi'}
          </button>
        </div>
      </section>
    </div>
  );
}
