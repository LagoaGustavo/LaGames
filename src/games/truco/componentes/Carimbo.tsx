/**
 * Os carimbos dos gritos na mesa (design 2.7, [5] e [8]; 5.1 e 5.3), em todos os celulares ao
 * mesmo tempo: o grito (TRUCO! / SEIS! / NOVE! / DOZE!) quase do tamanho da mesa, com um véu escuro
 * atrás, o tremor e o pó de tinta, e embaixo a faixa "ANA PEDIU" na cor da dupla; depois de 1,2 s
 * ele encolhe para a faixa do pedido no alto da mesa (Mesa.tsx). Cada aumento bate por cima do
 * anterior (o bloco do SEIS! e do NOVE! já traz os carimbos de antes, meio apagados). As
 * respostas: ACEITO! ("Vale 3") e CORREU ("Ana e Bia levam 1"), curtos, sem tremor. E o carimbo
 * pequeno "Caio é o mão" da 1ª mão da partida, no alto da mesa, sem véu.
 *
 * Etapa 8: a abertura da mão de onze e da de ferro (a faixa MÃO DE ONZE / MÃO DE FERRO no alto da
 * mesa, com a luz caindo nas bordas; na de ferro, mais escura), o CORRERAM da onze, o carimbo
 * médio do fim da mão ("Ana e Bia levaram!" com o "+3" na cor da dupla, [10]) e os avisos
 * pequenos da decisão da onze e de quem senta pela fila (com a forma da dupla).
 *
 * Etapa 9: os avisos de lugar de quem caiu e voltou ([14]): "Edu entrou no lugar de Duda" e "Olha
 * quem voltou: Duda!" (do evento, quando devolvem o lugar; ou do aviso de volta que a sala manda,
 * `voltas`), e "Edu está assistindo" ([6]: quem passa a assistir com a partida andando, uma vez por
 * pessoa, comparando uma visão com a anterior). Os carimbos pequenos de fontes diferentes também
 * saem um depois do outro.
 *
 * Quais e quando vêm de anuncios.ts (puro): o efeito toca no ponto comum do relógio da sala
 * (`em + 250 ms`); quem chega muito atrasado (reconectou) não vê nada, a mesa já está certa. O
 * desenho do bloco é o da etapa 4 (BlocoDeCarimbo: letras desenhadas e tinta falhada); a entrada,
 * a saída, o tremor e o pó são de efeitos.ts. Nada aqui segura um toque (`pointer-events: none`).
 * O leitor de tela ouve o grito pela região aria-live.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import {
  ATRASO_COMUM_MS,
  AVISO_CURTO_MS,
  anuncioDaVolta,
  anunciosNovos,
  avisoDeQuemAssiste,
  chegaramParaAssistir,
  espalharAvisos,
  momentoDoEfeito,
  ultimoEvento,
  type AnuncioDoEvento,
} from '../anuncios';
import { COR_DA_DUPLA } from '../consultas';
import type { Dupla } from '../motor/placar';
import { useTruco } from '../contexto';
import type { TemposDosCarimbos } from '../arremessos';
import { ENTRADA_DO_CARIMBO_MS, SAIDA_DO_CARIMBO_MS, entrarCarimbo, poDeTinta, sairCarimbo, sumir, tremer } from '../efeitos';
import { LETRAS_DO_NOME_CURTO, LETRAS_NA_TELA_PEQUENA } from '../textos';
import type { VisaoDoTruco } from '../tipos';
import { BlocoDeCarimbo, type Grito } from './BlocoDeCarimbo';
import { Forma } from './Forma';

/** O grito fica 1,2 s depois de entrar (2.7 e 5.3), e então encolhe para a faixa do pedido. */
export const FICA_O_GRITO_MS = ENTRADA_DO_CARIMBO_MS + 1_200;
/** ACEITO! e CORREU: um carimbo curto (~1 s). */
export const FICA_A_RESPOSTA_MS = 1_000;
/** A faixa MÃO DE ONZE (a luz cai, 600 ms, e fica) e a MÃO DE FERRO (escurece mais, 800 ms): S3, até 2,5 s (5). */
export const FICA_A_ONZE_MS = 1_800;
export const FICA_O_FERRO_MS = 2_200;
/** O carimbo médio do fim da mão ([10]): sai antes da próxima mão (3 s depois do fim). */
export const FICA_O_FIM_MS = 1_400;

/** Depois da saída do carimbo, a tela ainda leva um instante para tirá-lo (o fim da animação, o React). */
const FOLGA_DA_SAIDA_MS = 120;

/**
 * Quanto os carimbos grandes ficam na mesa, do ponto comum até a saída: os arremessos e as carinhas
 * esperam eles acabarem ([16], arremessos.ts).
 */
export const TEMPOS_DOS_CARIMBOS: Readonly<TemposDosCarimbos> = {
  atraso: ATRASO_COMUM_MS,
  grito: FICA_O_GRITO_MS,
  resposta: FICA_A_RESPOSTA_MS,
  onze: FICA_A_ONZE_MS,
  ferro: FICA_O_FERRO_MS,
  saida: SAIDA_DO_CARIMBO_MS + FOLGA_DA_SAIDA_MS,
};

/** A largura do bloco na mesa: cada aumento bate maior (2.7); o DOZE! sangra para fora. */
const LARGURA: Readonly<Record<Grito, string>> = {
  'TRUCO!': '80%',
  'SEIS!': '88%',
  'NOVE!': '94%',
  'DOZE!': '112%',
  'ACEITO!': '62%',
  CORRO: '66%',
  CORREU: '66%',
  CORRERAM: '76%',
  'MÃO DE ONZE': '90%',
  'MÃO DE FERRO': '90%',
};

/** O giro do carimbo, pelo número do evento: o mesmo em todos os celulares, entre −`maximo` e +`maximo` graus. */
function giroDoEvento(n: number, maximo: number): number {
  const lados = 2 * maximo + 1;
  // Os anúncios que não são de evento têm número negativo.
  return ((((n * 7_919) % lados) + lados) % lados) - maximo;
}

/** O número dos anúncios de "Edu está assistindo": negativos e longe dos avisos de volta (que contam -1, -2…). */
const BASE_DOS_QUE_ASSISTEM = -1_000_000;

type AnuncioGrande = AnuncioDoEvento & { anuncio: { tipo: 'pedido' | 'resposta' | 'especial' } };
type AnuncioDoFim = AnuncioDoEvento & { anuncio: { tipo: 'fim' } };
type AnuncioPequeno = AnuncioDoEvento & { anuncio: { tipo: 'aviso' } };

function ehGrande(a: AnuncioDoEvento): a is AnuncioGrande {
  return a.anuncio.tipo === 'pedido' || a.anuncio.tipo === 'resposta' || a.anuncio.tipo === 'especial';
}

/** A camada dos carimbos, por cima da mesa (Partida.tsx monta dentro do tampo, que é o que treme). */
export function CamadaDosCarimbos({ palco, reduzido }: { palco: RefObject<HTMLDivElement | null>; reduzido: boolean }) {
  const { visao, jogadores, ajusteDoRelogio, telaPequena, voltas } = useTruco();
  const letras = telaPequena ? LETRAS_NA_TELA_PEQUENA : LETRAS_DO_NOME_CURTO;
  const [grande, setGrande] = useState<AnuncioGrande | null>(null);
  // O aumento (SEIS!, NOVE!, DOZE!) bate por cima do grito de antes, que fica meio apagado atrás (2.7).
  const [atras, setAtras] = useState<AnuncioGrande | null>(null);
  const grandeAgora = useRef<AnuncioGrande | null>(null);
  const ultimoGrito = useRef<AnuncioGrande | null>(null);
  useLayoutEffect(() => {
    grandeAgora.current = grande;
  });
  const [aviso, setAviso] = useState<AnuncioPequeno | null>(null);
  const [fim, setFim] = useState<AnuncioDoFim | null>(null);
  const [falado, setFalado] = useState('');

  // Os eventos novos entram numa fila; cada um sai no seu ponto comum (ou é pulado, se atrasado demais).
  // Os carimbos pequenos, de onde vierem, saem um depois do outro (`livre`: quando o lugar deles fica livre).
  const visto = useRef(0);
  const fila = useRef<AnuncioDoEvento[]>([]);
  const livre = useRef(-Infinity);
  const [versao, setVersao] = useState(0);
  const enfileirar = useCallback((novos: AnuncioDoEvento[]) => {
    if (novos.length === 0) return;
    const espalhados = espalharAvisos(novos, livre.current);
    livre.current = espalhados.livre;
    fila.current = [...fila.current, ...espalhados.anuncios];
    setVersao((v) => v + 1);
  }, []);
  // "Edu está assistindo": quem não estava na visão anterior (`vistos`: todos que esta mesa já viu assistindo).
  const visaoAntes = useRef<VisaoDoTruco | null>(null);
  const vistos = useRef(new Set<string>());
  const contaQueAssiste = useRef(0);
  useEffect(() => {
    const novos = anunciosNovos(visao, jogadores, visto.current, letras);
    visto.current = Math.max(visto.current, ultimoEvento(visao));
    const chegaram = chegaramParaAssistir(visaoAntes.current, visao, vistos.current);
    visaoAntes.current = visao;
    for (const id of visao.assistindo) vistos.current.add(id);
    const agoraNaSala = Date.now() + ajusteDoRelogio;
    for (const id of chegaram) {
      novos.push({ n: BASE_DOS_QUE_ASSISTEM - ++contaQueAssiste.current, em: agoraNaSala, anuncio: avisoDeQuemAssiste(id, jogadores, letras) });
    }
    enfileirar(novos);
  }, [visao, jogadores, letras, ajusteDoRelogio, enfileirar]);
  // "Olha quem voltou: Duda!", dos avisos de volta da sala (a regra de quando anunciar é de anuncios.ts).
  const voltaVista = useRef(0);
  const ultimaVisao = useRef(visao);
  useLayoutEffect(() => {
    ultimaVisao.current = visao;
  });
  useEffect(() => {
    const novas = voltas.filter((v) => v.n < voltaVista.current);
    if (novas.length === 0) return;
    voltaVista.current = Math.min(...novas.map((v) => v.n));
    enfileirar(novas.flatMap((v) => anuncioDaVolta(v, v.n, ultimaVisao.current, jogadores, letras) ?? []));
  }, [voltas, jogadores, letras, enfileirar]);
  useEffect(() => {
    const agora = Date.now() + ajusteDoRelogio;
    let proximo = Infinity;
    const restam: AnuncioDoEvento[] = [];
    for (const a of fila.current) {
      const momento = momentoDoEfeito(a.em, agora);
      if (momento.tipo === 'esperar') {
        restam.push(a);
        proximo = Math.min(proximo, momento.ms);
      } else {
        if (momento.tipo === 'agora') {
          // Um grito novo bate por cima do que estiver na mesa; o aumento deixa o grito de antes atrás.
          if (ehGrande(a)) {
            const aumento = a.anuncio.tipo === 'pedido' && a.anuncio.grito !== 'TRUCO!';
            setAtras(aumento ? ultimoGrito.current : null);
            grandeAgora.current = a;
            setGrande(a);
          } else if (a.anuncio.tipo === 'fim') setFim(a as AnuncioDoFim);
          else setAviso(a as AnuncioPequeno);
          // Um espaço a mais de vez em quando: a mesma frase de novo (outro "Ana pediu truco.") também é lida.
          setFalado(`${a.anuncio.falado}${a.n % 2 ? '\u00a0' : ''}`);
        }
        // O grito de antes, também o que passou sem carimbo (a tela estava apagada): o aumento seguinte
        // bate por cima dele, e não de um grito de outra mão.
        if (a.anuncio.tipo === 'pedido') ultimoGrito.current = a as AnuncioGrande;
      }
    }
    fila.current = restam;
    if (proximo === Infinity) return;
    const t = setTimeout(() => setVersao((v) => v + 1), proximo);
    return () => clearTimeout(t);
  }, [versao, ajusteDoRelogio]);

  const acabouOGrande = useCallback((n: number) => {
    if (grandeAgora.current?.n !== n) return;
    setGrande(null);
    setAtras(null);
  }, []);
  const acabouOAviso = useCallback((n: number) => setAviso((atual) => (atual?.n === n ? null : atual)), []);
  const acabouOFim = useCallback((n: number) => setFim((atual) => (atual?.n === n ? null : atual)), []);

  return (
    <>
      {grande && <CarimboGrande key={grande.n} anuncio={grande} atras={atras} palco={palco} reduzido={reduzido} aoAcabar={acabouOGrande} />}
      {fim && <CarimboDoFim key={fim.n} anuncio={fim} reduzido={reduzido} aoAcabar={acabouOFim} />}
      {aviso && (
        <CarimboPequeno
          key={aviso.n}
          n={aviso.n}
          texto={aviso.anuncio.texto}
          dupla={aviso.anuncio.dupla ?? null}
          ms={aviso.anuncio.ms ?? AVISO_CURTO_MS}
          reduzido={reduzido}
          aoAcabar={acabouOAviso}
        />
      )}
      <p className="tc-so-leitor" role="status">
        {falado}
      </p>
    </>
  );
}

/** O giro de cada carimbo: o DOZE! fica reto; os gritos até 8°, as respostas até 3°, as faixas da onze e do ferro até 2°. */
function giroDoCarimbo({ n, anuncio }: AnuncioGrande): number {
  if (anuncio.grito === 'DOZE!') return 0;
  return giroDoEvento(n, anuncio.tipo === 'pedido' ? 8 : anuncio.tipo === 'resposta' ? 3 : 2);
}

/** O bloco na mesa, na largura do grito: o carimbo da etapa 4 e, na resposta, a linha embaixo. */
function BlocoNaMesa({ anuncio: a, golpe }: { anuncio: AnuncioGrande; golpe?: RefObject<HTMLDivElement | null> }) {
  const { n, anuncio } = a;
  const dupla = anuncio.dupla === null ? undefined : COR_DA_DUPLA[anuncio.dupla];
  return (
    <div className="tc-carimbo-golpe" ref={golpe} style={{ '--tc-carimbo-largura': LARGURA[anuncio.grito] } as CSSProperties}>
      <BlocoDeCarimbo grito={anuncio.grito} nome={anuncio.faixa} dupla={dupla} giro={giroDoCarimbo(a)} semente={(n % 97) + 3} />
      {anuncio.tipo === 'resposta' && <span className="tc-carimbo-linha">{anuncio.linha}</span>}
    </div>
  );
}

/**
 * O carimbo de um grito ou de uma resposta: véu, bloco, faixa do nome e, na resposta, a linha
 * embaixo. Um aumento (`atras`) bate por cima do grito de antes, que fica meio apagado atrás.
 */
function CarimboGrande({
  anuncio: a,
  atras,
  palco,
  reduzido,
  aoAcabar,
}: {
  anuncio: AnuncioGrande;
  atras: AnuncioGrande | null;
  palco: RefObject<HTMLDivElement | null>;
  reduzido: boolean;
  aoAcabar: (n: number) => void;
}) {
  const lugarDeTras = useRef<HTMLDivElement>(null);
  const veu = useRef<HTMLDivElement>(null);
  const golpe = useRef<HTMLDivElement>(null);
  const { n, anuncio } = a;
  const pedido = anuncio.tipo === 'pedido';
  const especial = anuncio.tipo === 'especial';
  const grito: Grito = anuncio.grito;
  const fica = pedido ? FICA_O_GRITO_MS : !especial ? FICA_A_RESPOSTA_MS : grito === 'MÃO DE FERRO' ? FICA_O_FERRO_MS : FICA_A_ONZE_MS;

  useLayoutEffect(() => {
    const entrada = entrarCarimbo(golpe.current, reduzido);
    const tremor = pedido ? tremer(palco.current, grito === 'DOZE!' ? 9 : 6, reduzido) : null;
    const tirarOPo = pedido ? poDeTinta(golpe.current, n, reduzido) : () => {};
    const saidas: (Animation | null)[] = [];
    const t = setTimeout(
      () => {
        // O grito encolhe para a faixa do pedido (se ela ainda estiver na mesa); a resposta só some.
        const faixa = pedido ? palco.current?.querySelector('.tc-faixa-pedido') : null;
        const de = golpe.current?.getBoundingClientRect();
        const para = faixa?.getBoundingClientRect();
        const subir = de && para ? de.top + de.height / 2 - (para.top + para.height / 2) : null;
        const saida = sairCarimbo(golpe.current, subir, reduzido);
        saidas.push(saida, sumir(veu.current, reduzido), sumir(lugarDeTras.current, reduzido));
        if (saida) saida.finished.then(() => aoAcabar(n), () => {});
        else aoAcabar(n);
      },
      fica,
    );
    return () => {
      clearTimeout(t);
      entrada?.cancel();
      tremor?.cancel();
      saidas.forEach((s) => s?.cancel());
      tirarOPo();
    };
    // Um carimbo por evento: a chave (o `n`) remonta; nada aqui muda no meio.
  }, []);

  // O véu cobre o tampo inteiro; o carimbo fica no meio da mesa (a 1ª linha da grade do tampo). A
  // faixa da onze e do ferro fica no alto da mesa, com a luz caindo nas bordas (2.7, 5.3).
  const veuDoGrito = pedido ? '' : !especial ? ' tc-carimbo-veu--leve' : grito === 'MÃO DE FERRO' ? ' tc-carimbo-veu--ferro' : ' tc-carimbo-veu--onze';
  return (
    <>
      <div className={`tc-carimbo-veu${veuDoGrito}`} ref={veu} aria-hidden="true" />
      {atras && (
        <div className="tc-carimbo-lugar tc-carimbo-lugar--atras" ref={lugarDeTras} aria-hidden="true">
          <BlocoNaMesa anuncio={atras} />
        </div>
      )}
      <div className={`tc-carimbo-lugar${especial ? ' tc-carimbo-lugar--alto' : ''}`} aria-hidden="true">
        <BlocoNaMesa anuncio={a} golpe={golpe} />
      </div>
    </>
  );
}

/**
 * O carimbo médio do fim da mão ([10]), no meio da mesa, sem véu e sem tremor: o bloco de tinta com
 * "Ana e Bia levaram!" em creme e o "+3" grande na cor da dupla, com a forma; sem vencedor, só o
 * texto ("Ninguém marca.", "Melou tudo! Dando de novo.").
 */
function CarimboDoFim({ anuncio: a, reduzido, aoAcabar }: { anuncio: AnuncioDoFim; reduzido: boolean; aoAcabar: (n: number) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const { n, anuncio } = a;
  useLayoutEffect(() => {
    const entrada = entrarCarimbo(el.current, reduzido);
    let saida: Animation | null = null;
    const t = setTimeout(() => {
      saida = sumir(el.current, reduzido);
      if (saida) saida.finished.then(() => aoAcabar(n), () => {});
      else aoAcabar(n);
    }, FICA_O_FIM_MS);
    return () => {
      clearTimeout(t);
      entrada?.cancel();
      saida?.cancel();
    };
  }, []);
  const cor = anuncio.dupla === null ? '' : ` tc-dupla-${COR_DA_DUPLA[anuncio.dupla]}`;
  return (
    <div className="tc-carimbo-lugar" aria-hidden="true">
      <div className="tc-carimbo-fim-golpe" ref={el}>
        <div className={`tc-carimbo-fim${cor}`} style={{ '--tc-giro': `${giroDoEvento(n, 2)}deg` } as CSSProperties}>
          <span className="tc-carimbo-fim-texto">{anuncio.texto}</span>
          {anuncio.tentos !== null && anuncio.dupla !== null && (
            <span className="tc-carimbo-fim-tentos">
              <Forma dupla={COR_DA_DUPLA[anuncio.dupla]} />+{anuncio.tentos}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * O carimbo pequeno no alto da mesa ("Caio é o mão", "Ana e Bia jogam · vale 3", "Edu entrou no
 * lugar de Duda"): creme com borda de tinta, sem véu e sem tremor (2.7); com a forma da dupla
 * quando o aviso é de alguém.
 */
function CarimboPequeno({
  n,
  texto,
  dupla,
  ms,
  reduzido,
  aoAcabar,
}: {
  n: number;
  texto: string;
  dupla: Dupla | null;
  ms: number;
  reduzido: boolean;
  aoAcabar: (n: number) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const entrada = entrarCarimbo(el.current, reduzido);
    let saida: Animation | null = null;
    const t = setTimeout(() => {
      saida = sumir(el.current, reduzido);
      if (saida) saida.finished.then(() => aoAcabar(n), () => {});
      else aoAcabar(n);
    }, ms);
    return () => {
      clearTimeout(t);
      entrada?.cancel();
      saida?.cancel();
    };
  }, []);
  // O giro fica no de dentro: a entrada anima o `transform` do de fora.
  return (
    <div className="tc-carimbo-pequeno-lugar" aria-hidden="true">
      <div className="tc-carimbo-pequeno-golpe" ref={el}>
        <div className={`tc-carimbo-pequeno${dupla === null ? '' : ` tc-dupla-${COR_DA_DUPLA[dupla]}`}`} style={{ '--tc-giro': `${giroDoEvento(n, 3)}deg` } as CSSProperties}>
          {dupla !== null && <Forma dupla={COR_DA_DUPLA[dupla]} />}
          {texto}
        </div>
      </div>
    </div>
  );
}
