/**
 * A fachada visual das manilhas para a mão (etapa 6), sem saber qual estilo está ativo:
 *
 * - `CartaNaMao`: cada carta da própria mão, manilha ou não. Vira de face quando `aberta` (120 ms;
 *   fecha em 80 ms, design [7]) e já traz MONTADAS as camadas do efeito do estilo, invisíveis com a
 *   mão fechada (montar na hora de abrir engasgava o PA). Com a mão fechada, só o verso, idêntico
 *   com ou sem manilha. A `forca` de cada carta sai de `forcaNaMao(carta, vira)` (manilhas/roteiro.ts).
 * - `FundoDoPA` (atrás da mão) e `CeuDoPA` (por cima de tudo): as camadas do palco que o PA usa.
 * - O movimento é o `tocarPA` de pa.ts, chamado pela mão quando ela abre (com o `criarMemoriaDoPA`
 *   de manilhas/roteiro.ts dizendo se é o completo ou o curto); o que ele devolve desliga tudo.
 * - `carregarEstilo` (estilos.ts): a pré-carga do estilo opcional (a Carta rara), na Config.
 * O que cada estilo desenha vem do módulo dele (estilos.ts).
 *
 * Onde não há PA (a carta da mesa, a mão do parceiro na mão de onze, o espectador), quem desenha é
 * a própria `Carta`, no estado parado do estilo (`estiloDaManilha`). A mão do parceiro na decisão
 * da mão de onze usa a mesma `CartaNaMao` com `parada` (o leque e a virada iguais aos da minha,
 * sem as camadas do PA): fechada, o mesmo verso.
 */
import { memo, type CSSProperties, type Ref } from 'react';
import { ESTILO_PADRAO, type EstiloDasManilhas, type ForcaDaManilha } from '../../manilhas/roteiro';
import { Carta } from '../Carta';
import { useModuloDoEstilo } from './estilos';
import './manilhas.css';

export interface PropsDaCartaNaMao {
  /** `'7c'`, `'Ap'`… */
  carta: string;
  /** Força da manilha nesta mão (quem sabe é a vira); 0 = carta comum. */
  forca: ForcaDaManilha | 0;
  /** A mão está aberta (o dedo segura). */
  aberta: boolean;
  /** Largura da carta em px, sem o crescimento do leque aberto. */
  largura: number;
  estilo?: EstiloDasManilhas;
  /** Movimento reduzido: a carta vira sem animação e a manilha fica no estado parado. */
  reduzido?: boolean;
  /** Rótulo da carta aberta para o leitor de tela; padrão: o nome da carta (com o apelido da manilha). */
  rotulo?: string | null;
  /** A carta não é minha (a mão do parceiro na decisão da mão de onze): a manilha no estado parado, sem PA. */
  parada?: boolean;
}

/** O verso e a face, com a virada (as camadas de cada estilo a recebem como `children`). */
function LadosDaCarta({
  carta,
  forca,
  largura,
  aberta,
  rotulo,
  parada,
}: Pick<PropsDaCartaNaMao, 'carta' | 'forca' | 'largura' | 'aberta' | 'rotulo'> & { parada: EstiloDasManilhas | null }) {
  return (
    <span className="tc-mn-virar">
      <span className="tc-mn-lado tc-mn-lado--verso">
        <Carta carta="virada" onde="mao" largura={largura} rotulo={aberta ? null : undefined} />
      </span>
      <span className="tc-mn-lado tc-mn-lado--face" aria-hidden={!aberta}>
        <Carta carta={carta} onde="mao" manilha={forca > 0} estiloDaManilha={parada} largura={largura} rotulo={aberta ? rotulo : null} />
      </span>
    </span>
  );
}

export const CartaNaMao = memo(function CartaNaMao({ carta, forca, aberta, largura, estilo = ESTILO_PADRAO, reduzido = false, rotulo, parada = false }: PropsDaCartaNaMao) {
  const modulo = useModuloDoEstilo(estilo);
  const Camadas = parada ? undefined : modulo?.Camadas;
  const classes = ['tc-mn', `tc-mn--${estilo}`];
  if (aberta) classes.push('tc-mn--aberta');
  if (reduzido) classes.push('tc-mn--reduzido');
  const medidas = { '--tc-mn-w': `${largura}px`, '--tc-mn-e': largura / 104 } as CSSProperties;
  const lados = <LadosDaCarta carta={carta} forca={forca} largura={largura} aberta={aberta} rotulo={rotulo} parada={parada ? estilo : null} />;
  return (
    <div className={classes.join(' ')} style={medidas}>
      {Camadas ? (
        <Camadas carta={carta} forca={forca} largura={largura}>
          {lados}
        </Camadas>
      ) : (
        lados
      )}
    </div>
  );
});

/**
 * Atrás da mão, do tamanho do palco: o que acende (ou escurece) a mesa no PA. No Naipe vivo, o
 * clarão do zap; na Carta rara, o véu que escurece a mesa e as auras que ficam atrás da manilha.
 */
export function FundoDoPA({ estilo = ESTILO_PADRAO, ref }: { estilo?: EstiloDasManilhas; ref?: Ref<HTMLDivElement> }) {
  const Fundo = useModuloDoEstilo(estilo)?.Fundo;
  return (
    <div className="tc-mn-fundo" ref={ref} aria-hidden="true">
      {Fundo && <Fundo />}
    </div>
  );
}

/** Por cima de tudo, do tamanho do palco: onde voam as partículas do PA. */
export function CeuDoPA({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return <div className="tc-mn-ceu" ref={ref} aria-hidden="true" />;
}
