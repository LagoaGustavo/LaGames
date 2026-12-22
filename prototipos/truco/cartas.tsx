/**
 * Página de conferência das cartas e da identidade do Truco (docs/fase-5-truco.md, etapa 4).
 * Abre pelo Vite (`npx vite` → /prototipos/truco/cartas.html) e usa os componentes de verdade de
 * src/games/truco/: as manilhas (o PA na mão, as 4 lado a lado, o estado parado na mesa e sem PA),
 * as 40 faces, os 2 versos, os gritos com as letras desenhadas e a tinta falhada, o selo com os
 * olhos e o logo, nas duas mesas (feltro verde e madeira).
 *
 * A mão de demonstração faz o papel da Mao.tsx (etapa 6): posiciona as vagas no leque, segura e
 * solta, repassa o dedo e chama a fachada das manilhas (CartaNaMao, tocarPA, criarMemoriaDoPA)
 * como a mão vai chamar. Os dois estilos: o Naipe vivo (o padrão) e a Carta rara (a opção da
 * Config, baixada só quando escolhida).
 */
import { StrictMode, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import { CARTAS, FORCA_DA_MANILHA, NAIPES, POSTOS, lerCarta, type Naipe } from '../../src/games/truco/cartas/pecas';
import { BlocoDeCarimbo, type Grito } from '../../src/games/truco/componentes/BlocoDeCarimbo';
import { Carta, type Dupla } from '../../src/games/truco/componentes/Carta';
import { Forma } from '../../src/games/truco/componentes/Forma';
import { CartaNaMao, CeuDoPA, FundoDoPA } from '../../src/games/truco/componentes/manilhas/CartaNaMao';
import { carregarEstilo } from '../../src/games/truco/componentes/manilhas/estilos';
import { tocarPA, type PalcoDoPA, type PararPA } from '../../src/games/truco/componentes/manilhas/pa';
import { Palavra } from '../../src/games/truco/componentes/Palavra';
import { SeloAssistindo } from '../../src/games/truco/componentes/SeloAssistindo';
import { registrarFontes } from '../../src/games/truco/fontes';
import logoCompleto from '../../src/games/truco/logo-completo.svg';
import logoSimbolo from '../../src/games/truco/logo-simbolo.svg';
import { NIVEIS } from '../../src/games/truco/manilhas/cartaRara';
import {
  ESTILO_PADRAO,
  ESTILOS_DAS_MANILHAS,
  criarMemoriaDoPA,
  receitaDoPA,
  type EstiloDasManilhas,
  type ForcaDaManilha,
  type TipoDePA,
} from '../../src/games/truco/manilhas/roteiro';
import '../../src/games/truco/truco.css';
import './cartas.css';

registrarFontes();

const NOME_DO_NAIPE: Record<Naipe, string> = { o: 'ouros', e: 'espadas', c: 'copas', p: 'paus' };
const GRITOS: { grito: Grito; nome?: string; dupla?: Dupla; giro?: number }[] = [
  { grito: 'TRUCO!', nome: 'Caio', dupla: 'laranja', giro: -6 },
  { grito: 'SEIS!', nome: 'Ana', dupla: 'azul', giro: 5 },
  { grito: 'NOVE!', nome: 'Duda', dupla: 'laranja', giro: -3 },
  { grito: 'DOZE!', nome: 'Bia', dupla: 'azul', giro: 0 },
  { grito: 'ACEITO!', nome: 'Caio', dupla: 'laranja', giro: 3 },
  { grito: 'CORRO', nome: 'Bia', dupla: 'azul', giro: -2 },
  { grito: 'CORREU', nome: 'Maximiliano Gonçalves', dupla: 'laranja', giro: 2 },
  { grito: 'MÃO DE ONZE' },
  { grito: 'MÃO DE FERRO' },
];

/* ================================================================== Manilhas */

/** Vira 4 → as manilhas são os 5 (no jogo, quem diz é o motor). */
function forcaNaMao(carta: string): ForcaDaManilha | 0 {
  const lida = lerCarta(carta);
  return lida && lida.posto === '5' ? FORCA_DA_MANILHA[lida.naipe] : 0;
}

const NOME_DO_ESTILO: Record<EstiloDasManilhas, string> = { 'naipe-vivo': 'Naipe vivo', 'carta-rara': 'Carta rara' };

const MAOS: { id: string; rotulo: string; cartas: string[] }[] = [
  { id: 'pica', rotulo: 'Pica-fumo', cartas: ['7p', '5o', 'Qc'] },
  { id: 'espadilha', rotulo: 'Espadilha', cartas: ['5e', 'Ko', '6c'] },
  { id: 'copas', rotulo: 'Copas', cartas: ['Jp', '3o', '5c'] },
  { id: 'zap', rotulo: 'Zap', cartas: ['6o', '5p', 'Ae'] },
  { id: 'nada', rotulo: 'Sem manilha', cartas: ['Kp', '7c', '2o'] },
  { id: 'copas-zap', rotulo: 'Copas + Zap', cartas: ['5c', 'Jo', '5p'] },
];
const AS_QUATRO = ['5o', '5e', '5c', '5p'];
const NOME_DA_MANILHA = ['Pica-fumo ♦', 'Espadilha ♠', 'Copas ♥', 'Zap ♣'];

/** O leque aberto do design [7]: 1,1× em telas de até 360 px, passo de 0,62× a largura. */
const CRESCE = 1.1;
const PASSO = 0.62;

const segundos = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR')} s`;

/**
 * Só desta página (no jogo há uma mão só, sempre à vista): os laços calmos do CSS de um painel que
 * saiu da tela param. Sem isto, as 4 da fileira seguiam animando fora da vista enquanto se testava a mão.
 */
function usePausarForaDaTela(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) delete el.dataset.fora;
      else el.dataset.fora = '';
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

function usePrefereMenosMovimento(): boolean {
  const consulta = '(prefers-reduced-motion: reduce)';
  const [prefere, setPrefere] = useState(() => matchMedia(consulta).matches);
  useEffect(() => {
    const mq = matchMedia(consulta);
    const mudou = () => setPrefere(mq.matches);
    mq.addEventListener('change', mudou);
    return () => mq.removeEventListener('change', mudou);
  }, []);
  return prefere;
}

interface Ajustes {
  estilo: EstiloDasManilhas;
  madeira: boolean;
  reduzido: boolean;
}

/** As camadas do palco (céu, fundo, tremor), pelos refs de quem monta a tela. */
function usePalco() {
  const tremor = useRef<HTMLDivElement>(null);
  const fundo = useRef<HTMLDivElement>(null);
  const ceu = useRef<HTMLDivElement>(null);
  const palco = (): PalcoDoPA | null => (ceu.current ? { ceu: ceu.current, fundo: fundo.current, tremor: tremor.current } : null);
  return { tremor, fundo, ceu, palco };
}

/**
 * A mão de demonstração (no jogo é a Mao.tsx, etapa 6): segure para ver. A 1ª abertura de cada mão
 * toca o PA completo; reabrir, o curto; "Nova mão" volta ao completo.
 */
function MaoDeDemonstracao({
  cartas,
  mao,
  tela: larguraDaTela,
  ajustes,
  aoAbrir,
}: {
  cartas: string[];
  mao: number;
  tela: 320 | 360;
  ajustes: Ajustes;
  aoAbrir: (pa: TipoDePA) => void;
}) {
  const { estilo, reduzido } = ajustes;
  const [aberta, setAberta] = useState(false);
  const abertaRef = useRef(false);
  const parar = useRef<PararPA | null>(null);
  const [proximoPA] = useState(criarMemoriaDoPA);
  const vagas = useRef<(HTMLDivElement | null)[]>([]);
  const tela = useRef<HTMLDivElement>(null);
  const { tremor, fundo, ceu, palco } = usePalco();
  usePausarForaDaTela(tela);
  const grande = larguraDaTela === 360;
  const W = grande ? 104 : 84; // --tc-carta-mao: 104 px em 360, 84 px em 320
  const w = W * CRESCE;
  const passo = PASSO * w;
  const x0 = (larguraDaTela - (w + (cartas.length - 1) * passo)) / 2;
  const centros = cartas.map((_, j) => x0 + w / 2 + j * passo);
  const topo = grande ? 136 : 118;

  useEffect(() => () => parar.current?.(), []);

  /** Abre a mão; `x`, `y`: onde o dedo encostou (o reflexo da Carta rara já nasce do lado dele). */
  const abrir = (x: number, y: number) => {
    const p = palco();
    if (abertaRef.current || !p) return;
    abertaRef.current = true;
    setAberta(true);
    const pa = proximoPA(mao);
    aoAbrir(pa);
    parar.current = tocarPA({
      estilo,
      vagas: vagas.current,
      forcas: cartas.map(forcaNaMao),
      palco: p,
      pa,
      vibrar: true,
      reduzido,
      leque: { centros, largura: w, escala: CRESCE, larguraDoPalco: larguraDaTela },
    });
    parar.current.dedo(x, y);
  };
  const fechar = () => {
    if (!abertaRef.current) return;
    abertaRef.current = false;
    setAberta(false);
    parar.current?.();
    parar.current = null;
  };
  const aoApertar = (ev: PointerEvent<HTMLDivElement>) => {
    if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    ev.preventDefault();
    abrir(ev.clientX, ev.clientY);
  };
  /** Só o primeiro dedo conta; a Carta rara inclina a carta e move o reflexo do metal com ele. */
  const aoMover = (ev: PointerEvent<HTMLDivElement>) => {
    if (ev.isPrimary && abertaRef.current) parar.current?.dedo(ev.clientX, ev.clientY);
  };
  const teclaDesce = (ev: KeyboardEvent<HTMLDivElement>) => {
    if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) {
      ev.preventDefault();
      const r = ev.currentTarget.getBoundingClientRect();
      abrir(r.left + r.width / 2, r.top + r.height / 2);
    }
  };
  const teclaSobe = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === ' ' || ev.key === 'Enter') fechar();
  };

  return (
    <div
      ref={tela}
      className={`tc celular tc-fundo-mesa${ajustes.madeira ? ' tc-mesa-madeira' : ''}${reduzido ? ' reduzido' : ''}`}
      style={{ '--tela-w': `${larguraDaTela}px`, '--tela-h': `${grande ? 780 : 600}px`, '--mao-h': `${grande ? 330 : 280}px` } as CSSProperties}
    >
      <div className="tremor" ref={tremor}>
        <div className="centro-da-mesa">
          <Carta carta="4c" largura={grande ? 64 : 56} rotulo="Vira: quatro de copas" />
          <div className="rotulo-vira">
            <b>Vira 4</b>
            <br />
            manilhas: os 5
          </div>
        </div>
        <FundoDoPA estilo={estilo} ref={fundo} />
        <div className={`mao-demo${aberta ? ' aberta' : ''}`}>
          {cartas.map((carta, j) => (
            <div
              key={j}
              className={`vaga${aberta ? ' aberta' : ''}`}
              ref={(el) => {
                vagas.current[j] = el;
              }}
              style={
                {
                  left: centros[j]! - W / 2,
                  top: topo,
                  zIndex: j + 1,
                  '--vaga-w': `${W}px`,
                  '--vaga-giro': `${(j - 1) * 5}deg`,
                  '--vaga-ergue': `${-18 + Math.abs(j - 1) * 6}px`,
                } as CSSProperties
              }
            >
              <CartaNaMao carta={carta} forca={forcaNaMao(carta)} aberta={aberta} largura={W} estilo={estilo} reduzido={reduzido} />
            </div>
          ))}
          <div
            className="toque"
            role="button"
            tabIndex={0}
            aria-label="Segure para ver suas cartas"
            onPointerDown={aoApertar}
            onPointerMove={aoMover}
            onPointerUp={fechar}
            onPointerLeave={fechar}
            onPointerCancel={fechar}
            onContextMenu={(ev) => ev.preventDefault()}
            onKeyDown={teclaDesce}
            onKeyUp={teclaSobe}
            onBlur={fechar}
          />
          <div className="dica" aria-hidden="true">
            Segure para ver
          </div>
        </div>
        <CeuDoPA ref={ceu} />
      </div>
    </div>
  );
}

/** As 4 lado a lado: uma de cada vez, da mais fraca à mais forte, e depois as 4 juntas. */
function QuatroLadoALado({ ajustes }: { ajustes: Ajustes }) {
  const { estilo, reduzido } = ajustes;
  const [abertas, setAbertas] = useState([false, false, false, false]);
  const vagas = useRef<(HTMLDivElement | null)[]>([]);
  /** O que desliga o PA de cada carta (as 4 juntas dividem um só). */
  const paradas = useRef<(PararPA | undefined)[]>([]);
  const relogios = useRef<number[]>([]);
  const faixa = useRef<HTMLDivElement>(null);
  const { tremor, fundo, ceu, palco } = usePalco();
  usePausarForaDaTela(faixa);
  const TODAS = [0, 1, 2, 3];

  const parar = (quais: number[]) =>
    quais.forEach((i) => {
      paradas.current[i]?.();
      paradas.current[i] = undefined;
    });
  const pararRelogios = () => {
    relogios.current.forEach((r) => window.clearTimeout(r));
    relogios.current = [];
  };
  useEffect(
    () => () => {
      pararRelogios();
      parar(TODAS);
    },
    [],
  );

  const pa = (quais: number[]) => {
    const p = palco();
    if (!p) return;
    parar(quais);
    const fim = tocarPA({
      estilo,
      vagas: quais.map((i) => vagas.current[i] ?? null),
      forcas: quais.map((i) => (i + 1) as ForcaDaManilha),
      palco: p,
      pa: 'completo',
      vibrar: true,
      reduzido,
      juntas: quais.length > 1,
    });
    quais.forEach((i) => {
      paradas.current[i] = fim;
    });
  };
  const revelar = () => {
    pararRelogios();
    parar(TODAS);
    setAbertas([false, false, false, false]);
    const em = (ms: number, fazer: () => void) => relogios.current.push(window.setTimeout(fazer, ms));
    let t = 350;
    TODAS.forEach((i) => {
      em(t, () => {
        setAbertas((a) => a.map((v, j) => v || j === i));
        pa([i]);
      });
      t += receitaDoPA(estilo, (i + 1) as ForcaDaManilha, 'completo').duracao + 420;
    });
    t += 700;
    em(t, () => {
      parar(TODAS);
      setAbertas([false, false, false, false]);
    });
    em(t + 300, () => {
      setAbertas([true, true, true, true]);
      pa(TODAS);
    });
  };
  const tocarUma = (i: number) => {
    pararRelogios();
    setAbertas((a) => a.map((v, j) => v || j === i));
    pa([i]);
  };
  /** O mouse (ou o dedo) passando por cima: o reflexo da Carta rara segue. */
  const aoMover = (ev: PointerEvent<HTMLDivElement>) => new Set(paradas.current).forEach((p) => p?.dedo(ev.clientX, ev.clientY));

  return (
    <div className="rolagem">
      <div ref={faixa} className={`tc fileira tc-fundo-mesa${ajustes.madeira ? ' tc-mesa-madeira' : ''}`} onPointerMove={aoMover}>
        <div className="tremor fileira-tremor" ref={tremor}>
          <FundoDoPA estilo={estilo} ref={fundo} />
          {AS_QUATRO.map((carta, i) => (
            <div className="fileira-item" key={carta}>
              <div
                className="fileira-vaga"
                ref={(el) => {
                  vagas.current[i] = el;
                }}
                role="button"
                tabIndex={0}
                aria-label={`Repetir o PA: ${NOME_DA_MANILHA[i]}`}
                onClick={() => tocarUma(i)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    tocarUma(i);
                  }
                }}
              >
                <CartaNaMao carta={carta} forca={(i + 1) as ForcaDaManilha} aberta={abertas[i]!} largura={104} estilo={estilo} reduzido={reduzido} />
              </div>
              <div className="fileira-nome">
                {i + 1}. {NOME_DA_MANILHA[i]}
                <small>
                  {estilo === 'carta-rara' ? `${NIVEIS[(i + 1) as ForcaDaManilha].metal} · ` : ''}PA de {segundos(receitaDoPA(estilo, (i + 1) as ForcaDaManilha, 'completo').duracao)}
                </small>
              </div>
            </div>
          ))}
          <CeuDoPA ref={ceu} />
        </div>
      </div>
      <button type="button" className="botao botao--forte botao-revelar" onClick={revelar}>
        Revelar as 4
      </button>
    </div>
  );
}

function SecaoManilhas() {
  const [estilo, setEstilo] = useState<EstiloDasManilhas>(ESTILO_PADRAO);
  const [madeira, setMadeira] = useState(false);
  const [simulado, setSimulado] = useState(false);
  const sistema = usePrefereMenosMovimento();
  const [tela, setTela] = useState<360 | 320>(360);
  const [maoId, setMaoId] = useState('zap');
  const [mao, setMao] = useState(1);
  const [ultimoPA, setUltimoPA] = useState<TipoDePA | null>(null);
  const reduzido = simulado || sistema;
  const ajustes: Ajustes = { estilo, madeira, reduzido };
  const escolhida = MAOS.find((m) => m.id === maoId) ?? MAOS[0]!;
  const novaMao = (id = maoId) => {
    setMaoId(id);
    setMao((n) => n + 1);
    setUltimoPA(null);
  };

  return (
    <section className="secao-manilhas" aria-label="Manilhas">
      <h2>Manilhas</h2>
      <p className="nota">
        Na primeira vez que a mão abre, a manilha dá o seu <b>PA!</b> (de 0,6 s na pica-fumo a 1,4 s no zap); depois fica viva enquanto o dedo segura.
        Reabrir na mesma mão toca o PA curto; uma mão nova, o completo de novo. Com a mão escondida, nada aparece. Sem som (contaria à mesa); vibração só
        no Android. Dois estilos: <b>Naipe vivo</b> (o padrão) e <b>Carta rara</b> (a opção da Config: a manilha salta do leque e assenta com uma moldura
        de raridade, bronze, prata, ouro e lendária; o reflexo do metal segue o dedo; o zap sem fogo). Tudo aqui vem de src/games/truco/ (CartaNaMao,
        tocarPA e o roteiro).
      </p>

      <div className="chaves">
        <div className="par" role="radiogroup" aria-label="Estilo das manilhas">
          <span>Estilo:</span>
          {ESTILOS_DAS_MANILHAS.map((e) => (
            // Como a Config vai fazer (etapa 11): o pedaço do estilo começa a baixar quando a pessoa
            // chega perto do botão ou escolhe, antes de a mão abrir.
            <button
              key={e}
              type="button"
              className="botao"
              role="radio"
              aria-checked={estilo === e}
              onPointerEnter={() => void carregarEstilo(e)}
              onFocus={() => void carregarEstilo(e)}
              onClick={() => {
                void carregarEstilo(e);
                setEstilo(e);
              }}
            >
              {NOME_DO_ESTILO[e]}
              {e === ESTILO_PADRAO ? ' (padrão)' : ' (opção)'}
            </button>
          ))}
        </div>
        <div className="par" role="radiogroup" aria-label="Mesa">
          <span>Mesa:</span>
          <button type="button" className="botao" role="radio" aria-checked={!madeira} onClick={() => setMadeira(false)}>
            Feltro
          </button>
          <button type="button" className="botao" role="radio" aria-checked={madeira} onClick={() => setMadeira(true)}>
            Madeira
          </button>
        </div>
        <label className="chave">
          <input type="checkbox" checked={reduzido} disabled={sistema} onChange={(ev) => setSimulado(ev.target.checked)} />
          Simular movimento reduzido{sistema ? ' (ligado no sistema)' : ''}
        </label>
        <label className="chave">
          Celular
          <select value={tela} onChange={(ev) => setTela(Number(ev.target.value) === 320 ? 320 : 360)}>
            <option value={360}>360 × 780</option>
            <option value={320}>320 × 600</option>
          </select>
        </label>
      </div>

      <div className="manilhas-grade">
        <div className="coluna-celular">
          <MaoDeDemonstracao key={`${tela}-${estilo}-${reduzido}`} cartas={escolhida.cartas} mao={mao} tela={tela} ajustes={ajustes} aoAbrir={setUltimoPA} />
          <div className="status" aria-live="polite">
            {ultimoPA === null ? (
              <>
                Mão nova: a 1ª abertura toca o <b>PA completo</b>
              </>
            ) : ultimoPA === 'completo' ? (
              <>
                1ª abertura desta mão: <b>PA completo</b>. Reabra para ver o curto.
              </>
            ) : (
              <>
                Reabriu nesta mão: <b>PA curto</b>. "Nova mão" volta ao completo.
              </>
            )}
          </div>
        </div>

        <div className="coluna-controles">
          <h3>Mão (vira 4, manilhas 5)</h3>
          <div className="botoes" role="group" aria-label="Escolher a mão">
            {MAOS.map((m) => (
              <button key={m.id} type="button" className="botao" aria-pressed={m.id === maoId} onClick={() => novaMao(m.id)}>
                {m.rotulo}
              </button>
            ))}
            <button type="button" className="botao botao--forte" onClick={() => novaMao()}>
              Nova mão
            </button>
          </div>
          <p className="nota">
            Segure a mão (dedo, mouse ou Espaço). Solte no meio do PA: tudo some na hora e as cartas voltam à ordem. Na Carta rara, deslize para os lados: o
            reflexo e a inclinação seguem o dedo.
          </p>

          <h3>Na mesa (64 px): o estado parado, com o anel da dupla e o filete de tinta</h3>
          <div className={`tc mesa-demo tc-fundo-mesa${madeira ? ' tc-mesa-madeira' : ''}`}>
            {AS_QUATRO.map((carta, i) => (
              <span className="rotulo" key={carta}>
                <Carta carta={carta} manilha estiloDaManilha={estilo} largura={64} dupla={i % 2 ? 'laranja' : 'azul'} />
                {NOME_DA_MANILHA[i]!.split(' ')[0]}
              </span>
            ))}
            <span className="rotulo">
              <Carta carta="5p" manilha estiloDaManilha={estilo} largura={64} dupla="azul" />
              zap azul
            </span>
            <span className="rotulo">
              <Carta carta="Kc" largura={64} dupla="laranja" />
              ao lado de uma laranja
            </span>
            <span className="rotulo">
              <Carta carta="5c" manilha estiloDaManilha={estilo} largura={64} dupla="laranja" />
              copas laranja
            </span>
            <span className="rotulo">
              <Carta carta="7o" largura={64} dupla="azul" />
              comum, azul
            </span>
          </div>

          <h3>Sem PA (o parceiro na mão de onze, o espectador): o mesmo estado parado</h3>
          <div className={`tc mesa-demo tc-fundo-mesa${madeira ? ' tc-mesa-madeira' : ''}`}>
            {AS_QUATRO.map((carta) => (
              <Carta key={carta} carta={carta} onde="mao" manilha estiloDaManilha={estilo} largura={48} />
            ))}
            <Carta carta="7e" onde="mao" largura={48} />
            {AS_QUATRO.map((carta) => (
              <Carta key={`g-${carta}`} carta={carta} onde="mao" manilha estiloDaManilha={estilo} largura={84} />
            ))}
          </div>
        </div>
      </div>

      <h3>As 4 lado a lado</h3>
      <p className="nota">
        Uma de cada vez, da mais fraca à mais forte, e depois as 4 juntas (dividindo o teto de 30 partículas). Toque numa carta para repetir o PA dela. Na
        Carta rara, passe o mouse (ou o dedo) por cima: o reflexo segue.
      </p>
      <QuatroLadoALado key={`${estilo}-${reduzido}`} ajustes={ajustes} />
    </section>
  );
}

/* ================================================================== As mesas */

function Painel({ mesa }: { mesa: 'feltro' | 'madeira' }) {
  const outra = mesa === 'feltro' ? 'madeira' : 'feltro';
  return (
    <section className={`tc painel tc-fundo-mesa${mesa === 'madeira' ? ' tc-mesa-madeira' : ''}`}>
      <h2>{mesa === 'feltro' ? 'Feltro verde (padrão)' : 'Madeira'}</h2>
      <p className="nota">Tudo abaixo está sobre esta mesa.</p>

      <h3>Versos</h3>
      <div className="grade">
        <span className="rotulo">
          <Carta carta="virada" largura={104} />
          verso desta mesa
        </span>
        <span className="rotulo">
          <Carta carta="virada" largura={64} />
          na mesa (64 px)
        </span>
        <span className="rotulo">
          <Carta carta="virada" largura={64} dupla="azul" />
          coberta, dupla azul
        </span>
        <span className="rotulo">
          <Carta carta="virada" largura={64} dupla="laranja" />
          coberta, dupla laranja
        </span>
        <span className={`rotulo${outra === 'madeira' ? ' tc-mesa-madeira' : ''}`} style={outra === 'feltro' ? ({ '--tc-verso': '#6b1e2a' } as CSSProperties) : undefined}>
          <Carta carta="virada" largura={64} />
          {outra === 'feltro' ? 'verso do feltro' : 'verso da madeira'} (comparar)
        </span>
      </div>

      <h3>As 40 faces, na mão (104 px)</h3>
      {POSTOS.map((posto) => (
        <div className="linha-posto" key={posto}>
          {NAIPES.map((naipe) => (
            <Carta key={naipe} carta={`${posto}${naipe}`} onde="mao" largura={104} />
          ))}
        </div>
      ))}

      <h3>As 40 faces, na mesa (64 px)</h3>
      <div className="grade">
        {CARTAS.map((carta) => (
          <Carta key={carta} carta={carta} largura={64} />
        ))}
      </div>

      <h3>Índices a 48 px</h3>
      <div className="grade">
        {POSTOS.map((posto) => (
          <Carta key={posto} carta={`${posto}${NAIPES[POSTOS.indexOf(posto) % 4]}`} largura={48} />
        ))}
      </div>

      <h3>Gritos: letras desenhadas e tinta falhada</h3>
      <div className="carimbos">
        {GRITOS.map((g) => (
          <BlocoDeCarimbo key={g.grito} {...g} />
        ))}
      </div>

      <h3>Palavras soltas (botões)</h3>
      <div className="grade" style={{ color: 'var(--tc-mostarda)', gap: 18 }}>
        <Palavra texto="TRUCO!" altura={36} />
        <Palavra texto="SEIS!" altura={36} />
        <Palavra texto="ACEITO" altura={28} />
        <span style={{ color: 'var(--tc-texto)' }}>
          <Palavra texto="ZAP" altura={22} /> <Palavra texto="ESPADILHA" altura={22} /> <Palavra texto="PICA-FUMO" altura={22} />
        </span>
      </div>

      <h3>Selo "N assistindo" e duplas</h3>
      <div className="canto-selo">
        <SeloAssistindo quantos={1} />
        <SeloAssistindo quantos={3} />
        <SeloAssistindo quantos={2} curto />
        <span className="lousa-demo">
          <span className="tc-dupla-azul">
            <Forma dupla="azul" /> Ana·Bia
          </span>
          <span className="tc-dupla-laranja">
            <Forma dupla="laranja" /> Caio·Duda
          </span>
        </span>
      </div>

      <h3>Logo Carimbo</h3>
      <div className="logos">
        <img src={logoSimbolo} width={192} height={192} alt="Truco" />
        <img src={logoSimbolo} width={96} height={96} alt="" />
        <img src={logoSimbolo} width={48} height={48} alt="" />
        <img src={logoCompleto} height={96} alt="" />
      </div>
    </section>
  );
}

function Conferencia() {
  const [cinza, setCinza] = useState(false);
  return (
    <>
      <header className="topo">
        <h1>Truco — conferência das cartas</h1>
        <label>
          <input
            type="checkbox"
            checked={cinza}
            onChange={(e) => {
              setCinza(e.target.checked);
              document.body.classList.toggle('cinza', e.target.checked);
            }}
          />
          Escala de cinza (manilhas sem depender de cor)
        </label>
        <span style={{ fontSize: 13, opacity: 0.75 }}>{`40 cartas · naipes: ${NAIPES.map((n) => NOME_DO_NAIPE[n]).join(', ')}`}</span>
      </header>
      <SecaoManilhas />
      <div className="mesas">
        <Painel mesa="feltro" />
        <Painel mesa="madeira" />
      </div>
    </>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Conferencia />
  </StrictMode>,
);
