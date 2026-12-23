/**
 * A grade de 6 linhas (design 3): as tentativas com as suas dicas, o trilho da vez e os pontos das
 * livres. Certas vizinhas se fundem; a linha inteira fundida é a palavra.
 *
 * Desenha sempre o estado final e, quando ele muda na frente da pessoa, pede a animação a efeitos.ts. As
 * peças são só desenho: para o leitor de tela, a grade é uma lista de 6 linhas de texto (anuncios.ts).
 */
import { memo, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { linhaFalada } from '../anuncios';
import { acenderAsOutras, apagarAsOutras, festejar, letraSai, revelarCasa, tremer } from '../efeitos';
import { LETRAS, TENTATIVAS, type Dica, type Lance } from '../motor/dicas';
import { grafia } from '../palavras/dicionario';
import { casaDaVez, letrasDe, type Rascunho } from '../rascunho';
import { DICA_MS, FAISCAS, RAPIDO } from '../roteiro';

const CASAS = Array.from({ length: LETRAS }, (_, i) => i);
const CLASSE_DA_DICA = ['pl-nada', 'pl-outro', 'pl-certo'];

/** A peça da casa `i` e, se a vizinha também está certa e já apareceu, a ponte até ela. */
export function classeDaPeca(dicas: readonly Dica[], i: number, mostradas = dicas.length): string {
  if (i >= mostradas) return '';
  const junta = dicas[i] === 2 && dicas[i + 1] === 2 && i + 1 < mostradas;
  return CLASSE_DA_DICA[dicas[i]] + (junta ? ' pl-ponte' : '');
}

/** Na corrida, a grafia vem do servidor: a lista deste celular pode ser antiga. */
type LanceNaGrade = Lance & { grafia?: string };

interface Props {
  lances: readonly LanceNaGrade[];
  /** Quantas casas de cada lance já mostram a dica. */
  mostradas: readonly number[];
  /** O palpite que está sendo escrito; null: ninguém escreve (a partida acabou). */
  rascunho: Rascunho | null;
  /** A última linha é a palavra: null até ela virar a barra; 'festa' enquanto salta; depois, 'barra'. */
  vitoria: null | 'festa' | 'barra';
  /** Cada recusa nova sacode o trilho. */
  recusas: number;
  reduzido: boolean;
  aoTocarCasa?: (casa: number) => void;
  /** Só na corrida: o palpite à espera do servidor. O que se escreve vai para a linha de baixo. */
  enviado?: string | null;
  /** Só na corrida: a festa curta, sem faíscas, e quem apaga as outras linhas é a grade que sai. */
  rapido?: boolean;
}

export const Grade = memo(function Grade({ lances, mostradas, rascunho, vitoria, recusas, reduzido, aoTocarCasa, enviado = null, rapido = false }: Props) {
  const grade = useRef<HTMLDivElement>(null);
  const vez = lances.length;

  const antes = useRef({ recusas, vitoria });
  useLayoutEffect(() => {
    const { recusas: jaTremeu, vitoria: era } = antes.current;
    antes.current = { recusas, vitoria };
    if (reduzido) return;
    const linhas = grade.current!.children;
    if (recusas > jaTremeu) tremer(linhas[vez]);
    if (vitoria === 'festa' && era === null) {
      festejar(linhas[vez - 1], rapido);
      if (!rapido) apagarAsOutras(linhas[vez - 1]);
    }
    if (vitoria === 'barra' && era === 'festa') acenderAsOutras(linhas[vez - 1]);
  }, [recusas, vitoria, vez, reduzido, rapido]);

  // Com um palpite no caminho, a linha de baixo só acende quando alguém escreve nela.
  const escrevendo = enviado === null ? vez : rascunho && letrasDe(rascunho) ? vez + 1 : -1;

  return (
    <div
      ref={grade}
      role="list"
      aria-label="Tentativas"
      className={`pl-grade${vitoria === 'festa' && !reduzido && !rapido ? ' pl-festa' : ''}`}
      onPointerDown={(e) => {
        const casa = (e.target as Element).closest<HTMLElement>('.pl-atual [data-casa]');
        if (casa && e.button === 0) aoTocarCasa?.(Number(casa.dataset.casa));
      }}
    >
      {Array.from({ length: TENTATIVAS }, (_, i) => (
        <Linha
          key={i}
          n={i + 1}
          lance={lances[i]}
          ultima={i === vez - 1}
          mostradas={mostradas[i] ?? 0}
          enviado={i === vez ? enviado : null}
          rascunho={i === escrevendo ? rascunho : null}
          vitoria={i === vez - 1 ? vitoria : null}
          reduzido={reduzido}
          rapido={rapido}
        />
      ))}
    </div>
  );
});

interface PropsDaLinha {
  /** De 1 a 6. */
  n: number;
  lance: LanceNaGrade | undefined;
  /** O último palpite respondido. */
  ultima: boolean;
  mostradas: number;
  enviado: string | null;
  rascunho: Rascunho | null;
  vitoria: Props['vitoria'];
  reduzido: boolean;
  rapido: boolean;
}

const Linha = memo(function Linha({ n, lance, ultima, mostradas, enviado, rascunho, vitoria, reduzido, rapido }: PropsDaLinha) {
  const linha = useRef<HTMLDivElement>(null);
  // A que acertou guarda o trilho até a barra tomar o lugar dele.
  const acertou = lance?.dicas.every((d) => d === 2) ?? false;
  const casas = () => linha.current!.querySelectorAll('.pl-casa');

  // As dicas que acabaram de aparecer. A linha que já nasce pronta (partida retomada) não anima.
  const vistas = useRef(mostradas);
  useLayoutEffect(() => {
    const de = vistas.current;
    vistas.current = mostradas;
    if (reduzido || !lance) return;
    for (let i = de; i < mostradas; i++) revelarCasa(casas()[i], lance.dicas[i], lance.dicas[i] === 2 && lance.dicas[i - 1] === 2, rapido && acertou ? RAPIDO.dica : DICA_MS);
  }, [mostradas, lance, reduzido, rapido, acertou]);

  const letras = lance ? [...lance.letras] : enviado ? [...enviado] : rascunho?.casas;
  const comGrafia = lance && { ...lance, grafia: lance.grafia ?? grafia(lance.letras) };
  const certas = [...(comGrafia?.grafia ?? '')];
  const vez = rascunho && casaDaVez(rascunho);
  const revelando = lance !== undefined && mostradas < LETRAS;

  const classeDaCasa = (i: number) => {
    if (vitoria) return '';
    if (lance) return classeDaPeca(lance.dicas, i, mostradas);
    if (enviado) return '';
    if (letras?.[i]) return rascunho?.tocada === i ? 'pl-tocada' : '';
    return i === vez ? 'pl-vazia pl-cursor' : 'pl-vazia';
  };

  const classe = `${rascunho ? ' pl-atual' : ''}${enviado ? ' pl-enviada' : ''}${ultima ? ' pl-ultima' : ''}${vitoria ? ' pl-venceu' : ''}`;
  return (
    <div ref={linha} role="listitem" className={`pl-linha${classe}`}>
      <span className="pl-so-leitor">{linhaFalada(n, comGrafia, enviado, rascunho)}</span>
      {(rascunho || enviado || revelando || (acertou && !vitoria)) && <i className={`pl-trilho${revelando && !acertou ? ' pl-some' : ''}`} />}
      {vitoria && (
        <>
          <i className="pl-brilho" />
          <i className="pl-barra">{vitoria === 'festa' && !reduzido && <i className="pl-luz" />}</i>
        </>
      )}
      {CASAS.map((i) => (
        <Casa key={i} casa={i} classe={classeDaCasa(i)} letra={((i < mostradas ? certas[i] : letras?.[i]) ?? '').toUpperCase()} some={!reduzido && rascunho !== null} />
      ))}
      {vitoria === 'festa' && !reduzido && !rapido && <Faiscas />}
    </div>
  );
});

/** Paradas e invisíveis, no lugar de onde saem: quem as solta é `festejar`. */
export function Faiscas() {
  return FAISCAS.map((f, i) => <i key={i} className={`pl-faisca pl-faisca-${f.tipo}`} style={lugarDaFaisca(f)} />);
}

const lugarDaFaisca = ({ x, y, lado }: (typeof FAISCAS)[number]): CSSProperties => ({ left: `${x}%`, top: `${y}%`, width: lado, height: lado });

/** `some`: aqui se escreve, e a letra apagada se despede. */
const Casa = memo(function Casa({ casa, classe, letra, some }: { casa: number; classe: string; letra: string; some: boolean }) {
  const elemento = useRef<HTMLSpanElement>(null);
  const antes = useRef(letra);
  useLayoutEffect(() => {
    if (some && !letra && antes.current) letraSai(elemento.current!, antes.current);
    antes.current = letra;
  }, [letra, some]);
  return (
    <span ref={elemento} className={`pl-casa ${classe}`} data-casa={casa} aria-hidden="true">
      {/* A chave refaz a letra trocada: ela entra crescendo, como as outras. */}
      {letra && (
        <span key={letra} className="pl-letra">
          {letra}
        </span>
      )}
    </span>
  );
});
