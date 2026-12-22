/**
 * [4] Como jogar: um cartão por vez, com o desenho animado em cima e 2 linhas embaixo, os pontinhos
 * de página, **Pular** e **Próximo** (no último, **Entendi**). Abre sozinho uma vez, no primeiro
 * lobby do aparelho, por cima do lobby (jogo.tsx, `primeiraVez.ts`), e quando pedem, pelo menu ([17],
 * também no ⋮ do lobby). Nunca no meio de uma mão sem ser pedido. O "voltar" do celular e Esc fazem
 * o mesmo que Pular (4.20).
 *
 * Os 4 cartões: "Ganhe 2 de 3." (três cartas caem, a maior acende), "A vira manda." (a vira gira e
 * as 4 manilhas sobem, da pica-fumo ao zap, no estado parado do estilo da Config), "Segure para ver,
 * suba para jogar." (o dedo segura, as cartas viram e uma sobe) e "Grite TRUCO!" (o anel enche e o
 * carimbo bate). Embaixo do último, a linha do leitor de tela ("Mostrar a mão sem segurar"). Com essa
 * opção ligada, o 3º e o 4º contam o jeito dela (textos.ts).
 *
 * O desenho é enfeite (o leitor de tela lê o título e as linhas); anima só `transform` e `opacity`,
 * uma vez por cartão, e no movimento reduzido fica parado no último quadro (truco.css). O foco fica no
 * botão de seguir (Próximo, depois Entendi): o cartão novo é lido pela região `aria-live`.
 */
import { useEffect, useRef, useState } from 'react';
import { BlocoDeCarimbo } from '../componentes/BlocoDeCarimbo';
import { Carta } from '../componentes/Carta';
import { Palavra } from '../componentes/Palavra';
import { useFechaNoVoltar, useFocoDeVolta, useTruco } from '../contexto';
import type { EstiloDasManilhas } from '../manilhas/roteiro';
import { TEXTO_COMO_JOGAR, TEXTO_COMO_JOGAR_LEITOR, TEXTO_ENTENDI, TEXTO_PROXIMO, TEXTO_PULAR, cartoesDoComoJogar, textoDoCartao } from '../textos';

/** As cartas que caem no 1º cartão: o 3 é a maior (sem manilha: a vira do 2º cartão é outra). */
const VAZA = ['5o', '3c', 'Qe'] as const;
/** A vira do 2º cartão e as 4 manilhas dela, da mais fraca à mais forte (pica-fumo, espadilha, copas, zap). */
const VIRA = 'Jo';
const MANILHAS = ['Ko', 'Ke', 'Kc', 'Kp'] as const;
/** A mão do 3º cartão. */
const MAO = ['7e', 'Ap', '2c'] as const;

export function ComoJogar({ fechar }: { fechar: () => void }) {
  const { preferencias } = useTruco();
  const semSegurar = preferencias.maoSemSegurar;
  const cartoes = cartoesDoComoJogar(semSegurar);
  const [numero, setNumero] = useState(0);
  const ultimo = numero === cartoes.length - 1;
  const cartao = cartoes[numero]!;
  useFechaNoVoltar(true, fechar);
  const fundo = useRef<HTMLDivElement>(null);
  useFocoDeVolta(fundo);
  const seguir = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    seguir.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="tc-cj-fundo" ref={fundo} role="dialog" aria-modal="true" aria-label={TEXTO_COMO_JOGAR}>
      <section className="tc-cj">
        {/* A chave remonta o desenho: a animação de cada cartão começa do começo. */}
        <div key={numero} className={`tc-cj-desenho tc-fundo-mesa tc-cj-desenho--${numero + 1}`} aria-hidden="true">
          <Desenho numero={numero} estilo={preferencias.manilhas} semSegurar={semSegurar} />
        </div>
        <div className="tc-cj-texto" aria-live="polite">
          <h2 className="tc-cj-titulo">{cartao.titulo}</h2>
          <p>{cartao.texto}</p>
          {ultimo && <p className="tc-cj-leitor">{TEXTO_COMO_JOGAR_LEITOR}</p>}
        </div>
        <div className="tc-cj-pontos" role="img" aria-label={textoDoCartao(numero + 1, cartoes.length)}>
          {cartoes.map((_, i) => (
            <span key={i} className={i === numero ? 'tc-cj-ponto tc-cj-ponto--atual' : 'tc-cj-ponto'} />
          ))}
        </div>
        <div className={`tc-cj-botoes${ultimo ? ' tc-cj-botoes--um' : ''}`}>
          {!ultimo && (
            <button type="button" className="tc-botao" onClick={fechar}>
              {TEXTO_PULAR}
            </button>
          )}
          <button ref={seguir} type="button" className="tc-botao tc-botao--principal" onClick={() => (ultimo ? fechar() : setNumero((n) => n + 1))}>
            {ultimo ? TEXTO_ENTENDI : TEXTO_PROXIMO}
          </button>
        </div>
      </section>
    </div>
  );
}

function Desenho({ numero, estilo, semSegurar }: { numero: number; estilo: EstiloDasManilhas; semSegurar: boolean }) {
  switch (numero) {
    case 0:
      // Ganhe 2 de 3: três cartas caem, a maior acende.
      return (
        <span className="tc-cj-vaza">
          {VAZA.map((carta, i) => (
            <span key={carta} className="tc-cj-cai" style={{ animationDelay: `${i * 220}ms` }}>
              <span className={carta === '3c' ? 'tc-cj-maior' : 'tc-cj-menor'}>
                <Carta carta={carta} largura={50} rotulo={null} />
              </span>
            </span>
          ))}
        </span>
      );
    case 1:
      // A vira manda: a vira gira e as 4 manilhas sobem, da pica-fumo ao zap.
      return (
        <span className="tc-cj-vira">
          <span className="tc-cj-gira">
            <Carta carta={VIRA} largura={48} rotulo={null} />
          </span>
          <span className="tc-cj-seta">›</span>
          {MANILHAS.map((carta, i) => (
            <span key={carta} className="tc-cj-sobe" style={{ animationDelay: `${500 + i * 200}ms` }}>
              <Carta carta={carta} manilha estiloDaManilha={estilo} largura={40} rotulo={null} />
            </span>
          ))}
        </span>
      );
    case 2:
      // Segure para ver, suba para jogar (sem segurar: tocar levanta, tocar de novo joga).
      return (
        <span className={`tc-cj-mao${semSegurar ? ' tc-cj-mao--a-vista' : ''}`}>
          {MAO.map((carta, i) => (
            <span key={carta} className={`tc-cj-carta-da-mao tc-cj-carta-da-mao--${i}`}>
              <span className="tc-cj-verso">
                <Carta carta="virada" largura={48} rotulo={null} />
              </span>
              <span className="tc-cj-face">
                <Carta carta={carta} largura={48} rotulo={null} />
              </span>
            </span>
          ))}
          <span className="tc-cj-dedo" />
        </span>
      );
    default:
      // Grite TRUCO!: o anel enche e o carimbo bate.
      return (
        <span className="tc-cj-grito">
          <span className="tc-cj-carimbo">
            <BlocoDeCarimbo grito="TRUCO!" nome="ANA" dupla="azul" giro={-6} semente={7} />
          </span>
          <span className="tc-cj-botao-truco">
            <span className="tc-cj-anel" />
            <Palavra texto="TRUCO!" rotulo={null} className="tc-cj-botao-truco-palavra" />
          </span>
        </span>
      );
  }
}
