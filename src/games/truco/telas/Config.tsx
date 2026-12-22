/**
 * [18] Config pessoal: só vale para este celular e fica salva no aparelho (preferencias.ts). Pouca
 * coisa, só o que importa no meio do jogo, numa folha só, sem rolar, que sobe da base como o menu
 * [17] (aberta por ele, no lobby e na mesa); a mesa continua à vista por cima dela. Cada escolha
 * vale na hora:
 *
 * - **Mesa:** Feltro verde / Madeira, com uma prévia pequena de cada (a mesa, o verso e a lousa,
 *   2.3). "Só no seu celular."
 * - **Som:** Ligado / Sem arremessos / Desligado. "Desligado também tira a vibração."
 * - **Manilhas:** Naipe vivo / Carta rara (2.6), com o zap parado de cada estilo. "Como a manilha
 *   aparece quando você abre a mão. Só no seu celular." Escolher a Carta rara já baixa o pedaço
 *   dela, para estar pronto antes da 1ª abertura.
 *
 * - **Mostrar a mão sem segurar** (Acessibilidade, etapa 12): um interruptor, desligado de início.
 *   Ligado, a mão fica à vista (tocar levanta, tocar de novo joga), os gritos saem com um toque e
 *   confirmação e quem assiste vê as mãos sem segurar. O texto avisa que o vizinho vai ver as cartas.
 *
 * O "voltar" do celular e Esc fecham (4.20: volta para onde estava).
 */
import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { Carta } from '../componentes/Carta';
import { carregarEstilo } from '../componentes/manilhas/estilos';
import { useFechaNoVoltar, useFocoDeVolta, useTruco } from '../contexto';
import type { EstiloDasManilhas } from '../manilhas/roteiro';
import type { EstiloDeMesa, ModoDoSom } from '../preferencias';
import {
  TEXTO_ACESSIBILIDADE,
  TEXTO_APOIO_DA_MAO_SEM_SEGURAR,
  TEXTO_APOIO_DA_MESA,
  TEXTO_APOIO_DAS_MANILHAS,
  TEXTO_APOIO_DO_SOM,
  TEXTO_CONFIG,
  TEXTO_FECHAR,
  TEXTO_MAO_SEM_SEGURAR,
  NOME_DA_MESA,
  NOME_DAS_MANILHAS,
  NOME_DO_SOM,
} from '../textos';

/** Uma escolha entre opções (`role="radiogroup"`): cada opção é um botão com `aria-checked`. */
function Escolha<T extends string>({
  rotulo,
  valor,
  opcoes,
  mudar,
  apoio,
  className,
  primeiro,
}: {
  rotulo: string;
  valor: T;
  opcoes: readonly { valor: T; texto: string; previa?: ReactNode }[];
  mudar: (valor: T) => void;
  apoio: string;
  className?: string;
  primeiro?: Ref<HTMLButtonElement>;
}) {
  const id = `tc-config-${rotulo.toLowerCase()}`;
  return (
    <section className="tc-config-grupo" aria-labelledby={id}>
      <h3 id={id} className="tc-config-rotulo">
        {rotulo}
      </h3>
      <div className={`tc-config-opcoes${className ? ` ${className}` : ''}`} role="radiogroup" aria-labelledby={id} aria-describedby={`${id}-apoio`}>
        {opcoes.map((o) => (
          <button
            key={o.valor}
            ref={o.valor === valor ? primeiro : undefined}
            type="button"
            role="radio"
            aria-checked={o.valor === valor}
            className={`tc-config-opcao${o.valor === valor ? ' tc-config-opcao--escolhida' : ''}`}
            onClick={() => mudar(o.valor)}
          >
            {o.previa}
            <span className="tc-config-opcao-texto">{o.texto}</span>
          </button>
        ))}
      </div>
      <p id={`${id}-apoio`} className="tc-config-apoio">
        {apoio}
      </p>
    </section>
  );
}

/** A prévia de uma mesa (2.3): o tampo com a borda, uma carta de costas e a lousa, nas cores dela. */
function PreviaDaMesa({ estilo }: { estilo: EstiloDeMesa }) {
  return (
    <span className={`tc-previa-mesa tc-fundo-mesa tc-mesa-${estilo}`} aria-hidden="true">
      <span className="tc-previa-lousa" />
      <Carta carta="virada" largura={22} rotulo={null} />
    </span>
  );
}

/** A prévia de um estilo de manilha: o zap no estado parado dele (2.6). */
function PreviaDaManilha({ estilo }: { estilo: EstiloDasManilhas }) {
  return (
    <span className="tc-previa-manilha" aria-hidden="true">
      <Carta carta="Kp" manilha estiloDaManilha={estilo} largura={30} rotulo={null} />
    </span>
  );
}

const MESAS: readonly EstiloDeMesa[] = ['feltro', 'madeira'];
const SONS: readonly ModoDoSom[] = ['ligado', 'semArremessos', 'desligado'];
const MANILHAS: readonly EstiloDasManilhas[] = ['naipe-vivo', 'carta-rara'];

export function Config({ fechar }: { fechar: () => void }) {
  const { preferencias: p, mudarPreferencias } = useTruco();
  useFechaNoVoltar(true, fechar);
  const fundo = useRef<HTMLDivElement>(null);
  useFocoDeVolta(fundo);
  const primeiro = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    primeiro.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="tc-folha-fundo tc-folha-fundo--config" ref={fundo} onClick={fechar}>
      <div className="tc-folha tc-config" role="dialog" aria-modal="true" aria-labelledby="tc-config-titulo" onClick={(e) => e.stopPropagation()}>
        <h2 id="tc-config-titulo" className="tc-config-titulo">
          {TEXTO_CONFIG}
        </h2>
        <Escolha<EstiloDeMesa>
          rotulo="Mesa"
          valor={p.mesa}
          opcoes={MESAS.map((m) => ({ valor: m, texto: NOME_DA_MESA[m], previa: <PreviaDaMesa estilo={m} /> }))}
          mudar={(mesa) => mudarPreferencias({ mesa })}
          apoio={TEXTO_APOIO_DA_MESA}
          className="tc-config-opcoes--previa"
          primeiro={primeiro}
        />
        <Escolha<ModoDoSom>
          rotulo="Som"
          valor={p.som}
          opcoes={SONS.map((s) => ({ valor: s, texto: NOME_DO_SOM[s] }))}
          mudar={(som) => mudarPreferencias({ som })}
          apoio={TEXTO_APOIO_DO_SOM}
        />
        <Escolha<EstiloDasManilhas>
          rotulo="Manilhas"
          valor={p.manilhas}
          opcoes={MANILHAS.map((m) => ({ valor: m, texto: NOME_DAS_MANILHAS[m], previa: <PreviaDaManilha estilo={m} /> }))}
          mudar={(manilhas) => {
            // O pedaço da Carta rara chega antes da 1ª abertura da mão.
            void carregarEstilo(manilhas);
            mudarPreferencias({ manilhas });
          }}
          apoio={TEXTO_APOIO_DAS_MANILHAS}
          className="tc-config-opcoes--previa"
        />
        <section className="tc-config-grupo" aria-labelledby="tc-config-acessibilidade">
          <h3 id="tc-config-acessibilidade" className="tc-config-rotulo tc-config-rotulo--so-leitor">
            {TEXTO_ACESSIBILIDADE}
          </h3>
          <button
            type="button"
            role="switch"
            aria-checked={p.maoSemSegurar}
            aria-describedby="tc-config-acessibilidade-apoio"
            className="tc-interruptor tc-interruptor--config"
            onClick={() => mudarPreferencias({ maoSemSegurar: !p.maoSemSegurar })}
          >
            <span>{TEXTO_MAO_SEM_SEGURAR}</span>
            <span className="tc-interruptor-trilho" aria-hidden="true">
              <span className="tc-interruptor-bolinha" />
            </span>
          </button>
          <p id="tc-config-acessibilidade-apoio" className="tc-config-apoio">
            {TEXTO_APOIO_DA_MAO_SEM_SEGURAR}
          </p>
        </section>
        <button type="button" className="tc-folha-item tc-folha-item--fechar" onClick={fechar}>
          {TEXTO_FECHAR}
        </button>
      </div>
    </div>
  );
}
