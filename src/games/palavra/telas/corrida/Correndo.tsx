/**
 * [11] a [13] A corrida: a tela da partida com o progresso rumo à meta no alto, a fita no lugar do recado
 * e o Pular. O que acontece mora em corrida/andamento.ts.
 *
 * A palavra que acaba e a seguinte ficam uma sobre a outra por menos de 1 s: a de cima se despede, e a
 * de baixo já recebe as letras.
 */
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import type { Sala } from '../../../../core/jogo';
import { Falado } from '../../componentes/Falado';
import { Fita } from '../../componentes/Fita';
import { Grade } from '../../componentes/Grade';
import { ListaDoPlacar } from '../../componentes/ListaDoPlacar';
import { Progresso } from '../../componentes/Progresso';
import { Recado } from '../../componentes/Recado';
import { Teclado } from '../../componentes/Teclado';
import { Topo } from '../../componentes/Topo';
import { criarAndamentoDaCorrida, podeTentar, recadoDaCorrida, situacaoDoPular, type GradeNaTela } from '../../corrida/andamento';
import type { VisaoDaCorrida } from '../../corrida/tipos';
import { deixarSo, entrar, sumir, voar } from '../../efeitos';
import { useFoco, useTecladoFisico } from '../../ganchos';
import { LETRAS } from '../../motor/dicas';
import { dicasDasTeclas } from '../../motor/teclado';
import { letrasDe, type Rascunho } from '../../rascunho';
import { som } from '../../som';

interface Props {
  sala: Sala<VisaoDaCorrida>;
  meta: number;
  eu: string;
  nomeDe: (id: string) => string;
  reduzido: boolean;
  /** O placar por cima da grade: a próxima tecla fecha. */
  comPlacar: boolean;
  /** O menu ou a ajuda está por cima. */
  coberto: boolean;
  abrirMenu: () => void;
  abrirPlacar: () => void;
  /** Precisa ser sempre a mesma função. */
  fecharPlacar: () => void;
}

/** Outra corrida é outro componente: quem usa troca a `key`. */
export function Correndo({ sala, meta, eu, nomeDe, reduzido, comPlacar, coberto, abrirMenu, abrirPlacar, fecharPlacar }: Props) {
  const reduzidoAgora = useRef(reduzido);
  useLayoutEffect(() => void (reduzidoAgora.current = reduzido), [reduzido]);
  const [andamento] = useState(() =>
    criarAndamentoDaCorrida({ sala, eu, reduzido: () => reduzidoAgora.current, tocar: (nome, emMs) => som.tocar(nome, { emMs }), vibrar: som.vibrar }),
  );
  useEffect(() => andamento.ligar(), [andamento]);
  const agora = useSyncExternalStore(andamento.assinar, () => andamento.atual);
  const { grades, rascunho, meus, placar } = agora;
  const acabou = agora.acabou !== null;

  const escreveu = useRef(false);
  const tocar = useCallback(
    (tecla: string) => {
      escreveu.current = true;
      fecharPlacar();
      andamento.tecla(tecla);
    },
    [andamento, fecharPlacar],
  );
  const tocarCasa = useCallback((casa: number) => andamento.casa(casa), [andamento]);
  useTecladoFisico(tocar, !coberto);

  // A tecla só muda quando a dica dela aparece na grade; na palavra nova, todas voltam ao começo.
  const { lances, mostradas } = grades.at(-1)!;
  const dicas = useMemo(
    () => dicasDasTeclas(lances.map((lance, i) => ({ letras: lance.letras, dicas: lance.dicas.slice(0, mostradas[i]) }))),
    [lances, mostradas],
  );

  const cheio = useRef<HTMLElement>(null);
  const recado = recadoDaCorrida(agora);
  return (
    <main className={`pl-dentro${acabou ? ' pl-morta' : ''}`} inert={coberto}>
      <Topo titulo={<Progresso certas={meus} meta={meta} cheio={cheio} reduzido={reduzido} />} menu={abrirMenu} />
      <div className="pl-meio">
        {grades.map((grade, i) => {
          const vez = i === grades.length - 1;
          return (
            <Camada
              key={grade.palavra}
              grade={grade}
              rascunho={vez ? rascunho : null}
              enviado={vez ? agora.enviado : null}
              recusas={agora.recusas}
              reduzido={reduzido}
              cheio={cheio}
              aoTocarCasa={tocarCasa}
            />
          );
        })}
        {comPlacar && (
          <PorCima escreveu={escreveu} fechar={fecharPlacar}>
            <ListaDoPlacar placar={placar} meta={meta} eu={eu} nomeDe={nomeDe} />
          </PorCima>
        )}
      </div>
      {recado ? (
        <Recado texto={recado.texto} vez={recado.n} forte={recado.forte} />
      ) : (
        <Fita placar={placar} meta={meta} eu={eu} nomeDe={nomeDe} reduzido={reduzido} aberta={comPlacar} aoTocar={comPlacar ? fecharPlacar : abrirPlacar} />
      )}
      <Falado falado={agora.falado} />
      <Teclado
        dicas={dicas}
        completo={letrasDe(rascunho).length === LETRAS}
        coberto={acabou}
        aoTocar={tocar}
        pular={situacaoDoPular(agora)}
        // No fim, o teclado inteiro apaga por igual.
        parado={!acabou && !podeTentar(agora)}
      />
    </main>
  );
}

/** O placar inteiro no lugar da grade, com o foco. */
function PorCima({ escreveu, fechar, children }: { escreveu: RefObject<boolean>; fechar: () => void; children: ReactNode }) {
  // Fechado por uma tecla, o foco não volta para a fita: o Enter seguinte é do TENTAR.
  const placar = useFoco<HTMLDivElement>(() => !escreveu.current);
  useEffect(() => void (escreveu.current = false), [escreveu]);
  return (
    <div ref={placar} className="pl-por-cima" role="region" aria-label="Placar" tabIndex={-1} onClick={fechar}>
      {children}
    </div>
  );
}

interface PropsDaCamada {
  grade: GradeNaTela;
  rascunho: Rascunho | null;
  enviado: string | null;
  recusas: number;
  reduzido: boolean;
  cheio: RefObject<HTMLElement | null>;
  aoTocarCasa: (casa: number) => void;
}

/** A grade de uma palavra, com a entrada e a saída dela. */
const Camada = memo(function Camada({ grade, rascunho, enviado, recusas, reduzido, cheio, aoTocarCasa }: PropsDaCamada) {
  const { lances, mostradas, passo } = grade;
  const camada = useRef<HTMLDivElement>(null);
  const saindo = passo !== 'vez' && passo !== 'nova';
  const acertou = saindo && (lances.at(-1)?.dicas.every((d) => d === 2) ?? false);

  const antes = useRef(passo);
  useLayoutEffect(() => {
    const era = antes.current;
    antes.current = passo;
    if (era === passo || reduzido) return;
    const el = camada.current!;
    const ultima = () => el.querySelector('.pl-ultima')!;
    if (passo === 'vez') entrar(el);
    else if (passo === 'some') sumir(el);
    else if (passo === 'voa') voar(ultima(), cheio.current!);
    else if (passo === 'revela' && acertou) deixarSo(ultima());
  }, [passo, acertou, reduzido, cheio]);

  const classe = passo === 'nova' ? ' pl-nova' : saindo ? ` pl-velha${acertou ? ' pl-acertou' : ''}${passo === 'voa' ? ' pl-voou' : ''}${passo === 'some' ? ' pl-sumiu' : ''}` : '';
  return (
    <div ref={camada} className={`pl-camada${classe}`}>
      <Grade
        lances={lances}
        mostradas={mostradas}
        rascunho={rascunho}
        enviado={enviado}
        vitoria={passo === 'barra' || passo === 'voa' ? 'festa' : null}
        recusas={recusas}
        reduzido={reduzido}
        rapido
        aoTocarCasa={aoTocarCasa}
      />
    </div>
  );
});
