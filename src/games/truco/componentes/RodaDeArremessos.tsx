/**
 * A roda dos arremessos e a fileira de carinhas ([16]), abertas pela partida:
 * - **A roda:** tocar na plaquinha de quem está sentado (menos a minha) abre em volta dela tomate ·
 *   ovo · flor · chinelo · beijo, cada um um alvo de 48 px, num arco virado para o meio da mesa;
 *   para quem assiste, também **Pedir o lugar** ([14]). Tocar num objeto lança na hora e fecha a
 *   roda; tocar fora, o "voltar" do celular ou Esc fecham sem lançar, e o painel da resposta ou da
 *   onze que chega também fecha (Partida.tsx). Se a mesa mexe com a roda aberta (a faixa do pedido),
 *   a roda acompanha a plaquinha.
 * - **A fileira:** o 😀 da barra do polegar (ou tocar na minha plaquinha) abre as 6 carinhas: rindo
 *   · susto · fogo · olhos · palmas · chorando.
 * - **A espera** (um arremesso a cada 3 s, uma carinha a cada 2 s): o objeto, a carinha e o 😀
 *   mostram um anel enchendo, e tocar não faz nada. Sem conexão, nada lança (o canal some).
 *
 * - **O ícone de som** (etapa 11), também de 48 px: no fim do arco, quando os seis cabem sem
 *   encostar; senão (a plaquinha do lado), um pouco além do arco, como o "Pedir o lugar". Liga e
 *   desliga o som dos arremessos e das carinhas, o mesmo "Sem arremessos" da Config ([18]); com o
 *   Som desligado de todo, tocar liga o Som. Não fecha a roda.
 *
 * Os desenhos são os de arremessos/desenhos.ts, nunca o emoji do sistema.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { meuPedidoDeLugar } from '../anuncios';
import {
  EMOJIS,
  INTERVALO_DA_CARINHA_MS,
  INTERVALO_DO_ARREMESSO_MS,
  OBJETOS,
  TAMANHO_NA_RODA,
  esperaParaMandar,
  posicaoDoPedido,
  posicoesDaRoda,
  type Caixa,
  type Desenho,
  type Emoji,
  type Objeto,
  type Ponto,
} from '../arremessos';
import { DESENHOS, idDoDesenho } from '../arremessos/desenhos';
import { garantirDesenhosDaZoeira } from '../arremessos/naPagina';
import { nomeDoLugar, podePedirOLugar, semConexao } from '../consultas';
import { useFechaNoVoltar, useFocoDeVolta, useTruco } from '../contexto';
import { alternarSomDosArremessos, somDosArremessos } from '../preferencias';
import { NOME_DA_CARINHA, TEXTO_CARINHAS, TEXTO_ESPERE_UM_POUCO, TEXTO_PEDIR_O_LUGAR, textoJogarEm, textoRodaDe, textoSomDosArremessos } from '../textos';

/** A largura do "Pedir o lugar" na roda (a do botão pequeno com o texto), para não sair da tela. */
const LARGURA_DO_PEDIDO = 136;

/** Um desenho da zoeira (objeto ou carinha), pelo `<symbol>` posto uma vez na página. */
export function DesenhoDaZoeira({ desenho, className }: { desenho: Desenho; className?: string }) {
  useLayoutEffect(garantirDesenhosDaZoeira, []);
  return (
    <svg className={className} viewBox={DESENHOS[desenho].viewBox} aria-hidden="true" focusable="false">
      <use href={`#${idDoDesenho(desenho)}`} />
    </svg>
  );
}

/** A espera para mandar de novo: quando foi o último e quanto falta (ms; 0, pode). */
export interface Espera {
  ultimo: number | null;
  falta: number;
}

/** Quanto falta para mandar de novo, desde `ultimo` (Date.now()); a tela redesenha quando acaba. */
export function useEspera(ultimo: number | null, intervalo: number): Espera {
  const falta = esperaParaMandar(ultimo, Date.now(), intervalo);
  const [, redesenhar] = useState(0);
  useEffect(() => {
    const resta = esperaParaMandar(ultimo, Date.now(), intervalo);
    if (resta <= 0) return;
    const t = setTimeout(() => redesenhar((n) => n + 1), resta + 20);
    return () => clearTimeout(t);
  }, [ultimo, intervalo]);
  return { ultimo, falta };
}

/**
 * O anel que enche na espera ([16], 4.20): duas metades que giram (só `transform`), a da direita
 * na primeira metade do tempo e a da esquerda na segunda. Começa já no ponto em que a espera está.
 */
export function AnelDeEspera({ total, falta }: { total: number; falta: number }) {
  const estilo = { '--tc-espera': `${total}ms`, '--tc-espera-atraso': `${Math.round(falta - total)}ms` } as CSSProperties;
  return (
    <span className="tc-espera" style={estilo} aria-hidden="true">
      <span className="tc-espera-lado tc-espera-lado--direita">
        <i />
      </span>
      <span className="tc-espera-lado tc-espera-lado--esquerda">
        <i />
      </span>
    </span>
  );
}

/** Onde está o avatar de um lugar e o meio da mesa, na caixa do tampo (o palco). */
function medirRoda(palco: HTMLElement | null, lugar: number): { centro: Ponto; mesa: Ponto; caixa: Caixa } | null {
  const avatar = palco?.querySelector(`[data-lugar="${lugar}"] .tc-plaquinha-avatar`);
  const mesa = palco?.querySelector('.tc-mesa');
  if (!palco || !avatar || !mesa) return null;
  const t = palco.getBoundingClientRect();
  const a = avatar.getBoundingClientRect();
  const m = mesa.getBoundingClientRect();
  return {
    centro: { x: a.left + a.width / 2 - t.left, y: a.top + a.height / 2 - t.top },
    mesa: { x: m.left + m.width / 2 - t.left, y: m.top + m.height / 2 - t.top },
    caixa: { largura: t.width, altura: t.height },
  };
}

type Medida = ReturnType<typeof medirRoda>;

/**
 * Onde ficam os 5 objetos e o ícone de som: os seis no arco, se cabem sem encostar um no outro;
 * senão, os 5 no arco e o ícone um pouco além dele (como o "Pedir o lugar").
 */
function lugaresDaRoda({ centro, mesa, caixa }: NonNullable<Medida>): { posicoes: Ponto[]; som: Ponto } {
  const seis = posicoesDaRoda(centro, mesa, caixa, OBJETOS.length + 1);
  const separados = seis.every((p, i) => seis.every((q, j) => j <= i || Math.hypot(p.x - q.x, p.y - q.y) >= TAMANHO_NA_RODA));
  if (separados) return { posicoes: seis.slice(0, OBJETOS.length), som: seis[OBJETOS.length]! };
  const posicoes = posicoesDaRoda(centro, mesa, caixa, OBJETOS.length);
  return { posicoes, som: posicaoDoPedido(centro, posicoes, caixa, TAMANHO_NA_RODA) };
}

/** A mesma medida (meio pixel de folga): a roda não redesenha à toa. */
function mesmaMedida(a: Medida, b: Medida): boolean {
  if (a === null || b === null) return a === b;
  const perto = (x: number, y: number) => Math.abs(x - y) < 0.5;
  return (
    perto(a.centro.x, b.centro.x) &&
    perto(a.centro.y, b.centro.y) &&
    perto(a.mesa.x, b.mesa.x) &&
    perto(a.mesa.y, b.mesa.y) &&
    perto(a.caixa.largura, b.caixa.largura) &&
    perto(a.caixa.altura, b.caixa.altura)
  );
}

/** Põe o foco no primeiro botão quando ele aparece (e devolve ao fechar: `useFocoDeVolta`). */
function useFocoNoPrimeiro(pronto: boolean) {
  const primeiro = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (pronto) primeiro.current?.focus({ preventScroll: true });
  }, [pronto]);
  return primeiro;
}

export function RodaDeArremessos({
  lugar,
  palco,
  espera,
  aoJogar,
  fechar,
}: {
  lugar: number;
  /** O tampo: a roda fica dentro dele, em volta do avatar. */
  palco: RefObject<HTMLDivElement | null>;
  espera: Espera;
  aoJogar: (objeto: Objeto) => void;
  fechar: () => void;
}) {
  const { visao, jogadores, enviar, status, ajusteDoRelogio, preferencias, mudarPreferencias } = useTruco();
  useFechaNoVoltar(true, fechar);
  useFocoDeVolta();
  const [medida, setMedida] = useState(() => medirRoda(palco.current, lugar));
  // A mesa pode mexer com a roda aberta (a faixa do pedido chega e as plaquinhas descem 32 px, a
  // janela muda de tamanho): mede de novo a cada desenho e na mudança de tamanho, e só troca se mudou.
  useLayoutEffect(() => {
    const nova = medirRoda(palco.current, lugar);
    setMedida((antes) => (mesmaMedida(antes, nova) ? antes : nova));
  });
  useLayoutEffect(() => {
    const medir = () => setMedida(medirRoda(palco.current, lugar));
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [palco, lugar]);
  const primeiro = useFocoNoPrimeiro(medida !== null);

  const travada = semConexao(status);
  const nome = nomeDoLugar(visao, jogadores, lugar);
  const esperando = espera.falta > 0;
  // O "Pedir o lugar" de quem assiste ([14]): apagado sem conexão, enquanto o meu pedido para este
  // lugar espera a resposta e nos 30 s depois de "Continuar jogando".
  const pedir = podePedirOLugar(visao, lugar);
  const meu = pedir ? meuPedidoDeLugar(visao, jogadores, Date.now() + ajusteDoRelogio) : null;
  const pedidoApagado = travada || meu?.tipo === 'recusado' || (meu?.tipo === 'esperando' && meu.lugar === lugar);

  const { posicoes, som } = medida ? lugaresDaRoda(medida) : { posicoes: [], som: null };
  const comSom = somDosArremessos(preferencias);
  const ondePedir = medida && pedir ? posicaoDoPedido(medida.centro, som ? [...posicoes, som] : posicoes, medida.caixa, LARGURA_DO_PEDIDO) : null;
  return (
    <div className="tc-roda">
      <div className="tc-roda-fundo" onClick={fechar} aria-hidden="true" />
      <div role="group" aria-label={textoRodaDe(nome)}>
        {medida &&
          OBJETOS.map((objeto, i) => (
            <button
              key={objeto}
              ref={i === 0 ? primeiro : undefined}
              type="button"
              className={`tc-roda-objeto${esperando || travada ? ' tc-roda-objeto--esperando' : ''}`}
              style={{ left: posicoes[i]!.x, top: posicoes[i]!.y, animationDelay: `${i * 25}ms` }}
              aria-label={esperando ? `${textoJogarEm(objeto, nome)} (${TEXTO_ESPERE_UM_POUCO})` : textoJogarEm(objeto, nome)}
              aria-disabled={esperando || travada || undefined}
              onClick={() => {
                if (!esperando && !travada) aoJogar(objeto);
              }}
            >
              <DesenhoDaZoeira desenho={objeto} />
              {esperando && <AnelDeEspera key={espera.ultimo} total={INTERVALO_DO_ARREMESSO_MS} falta={espera.falta} />}
            </button>
          ))}
        {som && (
          <button
            type="button"
            role="switch"
            aria-checked={comSom}
            className={`tc-roda-objeto tc-roda-som${comSom ? '' : ' tc-roda-som--mudo'}`}
            style={{ left: som.x, top: som.y, animationDelay: `${OBJETOS.length * 25}ms` }}
            aria-label={textoSomDosArremessos(comSom)}
            onClick={() => mudarPreferencias({ som: alternarSomDosArremessos(preferencias.som) })}
          >
            <IconeDeSom ligado={comSom} />
          </button>
        )}
        {ondePedir && (
          <button
            type="button"
            className="tc-botao tc-botao--pequeno tc-roda-pedido"
            style={{ left: ondePedir.x, top: ondePedir.y }}
            disabled={pedidoApagado}
            onClick={() => {
              enviar({ tipo: 'pedirLugar', lugar });
              fechar();
            }}
          >
            {TEXTO_PEDIR_O_LUGAR}
          </button>
        )}
      </div>
    </div>
  );
}

/** O alto-falante do som dos arremessos: com as ondas, ligado; com o risco, mudo. */
function IconeDeSom({ ligado }: { ligado: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path className="tc-roda-som-corpo" d="M5 12h6l7-6v20l-7-6H5z" />
      {ligado ? <path className="tc-roda-som-traco" d="M22 11c2 1.5 3 3.2 3 5s-1 3.5-3 5M25 7.5c3.3 2.3 5 5.1 5 8.5s-1.7 6.2-5 8.5" /> : <path className="tc-roda-som-traco" d="M22 12l8 8M30 12l-8 8" />}
    </svg>
  );
}

/** As 6 carinhas, numa fileira acima da barra do polegar. */
export function FileiraDeCarinhas({ espera, aoMandar, fechar }: { espera: Espera; aoMandar: (emoji: Emoji) => void; fechar: () => void }) {
  const { status } = useTruco();
  useFechaNoVoltar(true, fechar);
  useFocoDeVolta();
  const primeiro = useFocoNoPrimeiro(true);
  const travada = semConexao(status);
  const esperando = espera.falta > 0;
  return (
    <div className="tc-roda">
      <div className="tc-roda-fundo" onClick={fechar} aria-hidden="true" />
      <div className="tc-fileira" role="group" aria-label={TEXTO_CARINHAS}>
        {EMOJIS.map((emoji, i) => (
          <button
            key={emoji}
            ref={i === 0 ? primeiro : undefined}
            type="button"
            className={`tc-roda-objeto tc-fileira-carinha${esperando || travada ? ' tc-roda-objeto--esperando' : ''}`}
            style={{ animationDelay: `${i * 25}ms` }}
            aria-label={esperando ? `${NOME_DA_CARINHA[emoji]} (${TEXTO_ESPERE_UM_POUCO})` : NOME_DA_CARINHA[emoji]}
            aria-disabled={esperando || travada || undefined}
            onClick={() => {
              if (!esperando && !travada) aoMandar(emoji);
            }}
          >
            <DesenhoDaZoeira desenho={emoji} />
            {esperando && <AnelDeEspera key={espera.ultimo} total={INTERVALO_DA_CARINHA_MS} falta={espera.falta} />}
          </button>
        ))}
      </div>
    </div>
  );
}

/** O 😀 da barra do polegar (à esquerda, para todo mundo): abre e fecha a fileira de carinhas. */
export function BotaoDasCarinhas({ aberto, espera, aoTocar }: { aberto: boolean; espera: Espera; aoTocar: () => void }) {
  return (
    <button type="button" className="tc-botao-carinhas" aria-label={TEXTO_CARINHAS} aria-expanded={aberto} onClick={aoTocar}>
      <DesenhoDaZoeira desenho="rindo" />
      {espera.falta > 0 && <AnelDeEspera key={espera.ultimo} total={INTERVALO_DA_CARINHA_MS} falta={espera.falta} />}
    </button>
  );
}
