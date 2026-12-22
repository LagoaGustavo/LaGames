/**
 * Carta rara, o módulo do estilo opcional (estilos.ts; baixado só por quem escolhe na Config): as
 * camadas daqui, o movimento de paDaCartaRara.ts e o CSS de carta-rara.css. Decisão do dono de
 * 21/12/2026: "carta rara como opção", sem fogo no zap.
 *
 * A carta de verdade fica no meio (`children`, o verso e a face). Por cima dela, a moldura de
 * raridade (bronze, prata, ouro e a lendária do zap: ouro vivo, diamantes, fio e reflexo de
 * prisma), o reflexo do metal que segue o dedo e a coluna de 1 a 4 brilhos sob o índice; atrás
 * dela, o lampejo do PA. Atrás da mão inteira (o `Fundo`, dentro do FundoDoPA), o véu que escurece
 * a mesa e uma aura por força, que o PA põe atrás da manilha: luz que respira e, no copas e no
 * zap, raios girando. Tudo montado desde já e escondido com a mão fechada: abrir não cria nada.
 */
import { memo, useLayoutEffect } from 'react';
import {
  CINTILAS,
  DIAMANTES,
  ESTRELA,
  GRADIENTES,
  METAL,
  MOLDURA,
  QUINAS,
  RADIAIS,
  TACHAS,
  TINTA_DA_BORDA,
  Y_DA_ESTRELA,
  caixa,
  cantoneira,
  fioInterno,
  losango,
  raios,
} from '../../manilhas/cartaRara';
import type { ForcaDaManilha } from '../../manilhas/roteiro';
import type { ModuloDoEstilo, PropsDasCamadas } from './estilos';
import { PA_DA_CARTA_RARA } from './paDaCartaRara';
import './carta-rara.css';

const TINTA = '#1b1b1b';
const FORCAS: readonly ForcaDaManilha[] = [1, 2, 3, 4];

/* ================================================================== Os gradientes, uma vez na página */

const ID_DAS_DEFS = 'tc-cr-defs';

/** O texto das `<defs>`: os metais (`tc-cr-g-<nome>`) e as luzes (`tc-cr-r-<nome>`). */
function marcacaoDasDefs(): string {
  const paradas = (lista: readonly (readonly [number, string, number?])[]) =>
    lista.map(([o, cor, op]) => `<stop offset="${o}" stop-color="${cor}"${op === undefined ? '' : ` stop-opacity="${op}"`}/>`).join('');
  const lineares = Object.entries(GRADIENTES).map(
    ([nome, g]) => `<linearGradient id="tc-cr-g-${nome}" x1="0" y1="0" x2="${g.ate[0]}" y2="${g.ate[1]}">${paradas(g.paradas)}</linearGradient>`,
  );
  // Os raios (ouro, creme) vão do centro da caixa −50..50 até a ponta; as cintilas, na caixa de cada uma.
  const radiais = Object.entries(RADIAIS).map(([nome, lista]) => {
    const caixaDosRaios = nome === 'ouro' || nome === 'creme' ? ' cx="0" cy="0" r="50" gradientUnits="userSpaceOnUse"' : '';
    return `<radialGradient id="tc-cr-r-${nome}"${caixaDosRaios}>${paradas(lista)}</radialGradient>`;
  });
  return `<defs>${lineares.join('')}${radiais.join('')}</defs>`;
}

/**
 * Põe os gradientes num `<svg>` escondido, uma vez só (como os símbolos das cartas em
 * cartas/naPagina.ts): as molduras, os brilhos e os raios de todas as cartas usam por id.
 */
function garantirDefsRaras(): void {
  if (typeof document === 'undefined' || document.getElementById(ID_DAS_DEFS)) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = ID_DAS_DEFS;
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
  svg.innerHTML = marcacaoDasDefs();
  document.body.prepend(svg);
}

/* ================================================================== Desenhos */

const RAIOS_12 = raios(12, 0.42);
const RAIOS_16 = raios(16, 0.4);
/** Os fachos finos e compridos da coroa do zap (giram ao contrário dos raios largos). */
const RAIOS_FINOS = raios(8, 0.13);

/** Raios de luz: 12 de ouro (copas); 16 de ouro e creme alternados (zap); `finos`, os 8 fachos da coroa do zap. */
function Raios({ forca, finos = false }: { forca: 3 | 4; finos?: boolean }) {
  const lista = finos ? RAIOS_FINOS : forca === 4 ? RAIOS_16 : RAIOS_12;
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      {lista.map((d, i) => (
        <path key={i} d={d} fill={finos || (forca === 4 && i % 2) ? 'url(#tc-cr-r-creme)' : 'url(#tc-cr-r-ouro)'} />
      ))}
    </svg>
  );
}

/**
 * Os diamantes da moldura do zap, na borda: o grande no alto e um menor embaixo, sob a faixa do
 * apelido. Quatro facetas de luz (creme, branco, mostarda e ouro claro) e o contorno de tinta.
 */
function Diamantes({ viva }: { viva: boolean }) {
  return (
    <g>
      {DIAMANTES.map(([y, rx, ry]) => {
        const contorno = `M50 ${y - ry}L${50 + rx} ${y}L50 ${y + ry}L${50 - rx} ${y}Z`;
        if (viva) return <path key={y} d={contorno} fill="url(#tc-cr-g-clara-4)" />;
        const facetas: [string, string][] = [
          [`M50 ${y - ry}L${50 - rx} ${y}L50 ${y}Z`, '#FFF6D8'],
          [`M50 ${y - ry}L${50 + rx} ${y}L50 ${y}Z`, '#FFFFFF'],
          [`M50 ${y + ry}L${50 - rx} ${y}L50 ${y}Z`, '#F2BF2E'],
          [`M50 ${y + ry}L${50 + rx} ${y}L50 ${y}Z`, '#FFE07A'],
        ];
        return (
          <g key={y}>
            {facetas.map(([d, cor]) => (
              <path key={cor} d={d} fill={cor} />
            ))}
            <path d={contorno} fill="none" stroke={TINTA} strokeWidth="0.8" strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
}

/**
 * A moldura de raridade, desenhada na caixa da carta (100 × 140) com folga de 6 por fora:
 * 1 bronze: um fio · 2 prata: dois fios e tachas · 3 ouro: aro por fora e cantoneiras ·
 * 4 lendária: ouro vivo, aro mais grosso, cantoneiras de ponta de lança, diamantes no alto e
 * embaixo e o fio de dentro em prisma (dentro do contorno). Nunca encosta no índice (x, y ≥ 6).
 * `viva`: a cópia clara que pulsa por cima no laço (copas devagar, zap mais vivo).
 */
function Moldura({ forca, viva = false }: { forca: ForcaDaManilha; viva?: boolean }) {
  const metal = viva ? `url(#tc-cr-g-clara-${forca})` : `url(#tc-cr-g-${METAL[forca]})`;
  const m = MOLDURA[forca];
  const contorno = viva ? 'none' : TINTA;
  return (
    <svg className={viva ? 'tc-cr-moldura-viva' : 'tc-cr-moldura'} viewBox="-6 -6 112 152" aria-hidden="true" focusable="false">
      {m.aro && (
        <>
          {!viva && <rect {...caixa(m.aro.tinta)} fill="none" stroke={TINTA} strokeWidth={m.aro.tintaLargura} />}
          <rect {...caixa(m.aro.recuo)} fill="none" stroke={metal} strokeWidth={m.aro.largura} />
        </>
      )}
      <rect {...caixa(2.1)} fill="none" stroke={metal} strokeWidth={m.fio} />
      {!viva && <rect {...caixa(2.1 + m.fio / 2 + 0.25)} fill="none" stroke={TINTA_DA_BORDA[forca]} strokeOpacity="0.5" strokeWidth="0.45" />}
      {m.interno && !(forca === 4 && viva) && (
        <path d={fioInterno(m.interno.recuo)} fill="none" stroke={forca === 4 ? 'url(#tc-cr-g-prisma)' : metal} strokeWidth={m.interno.largura} strokeLinecap="round" />
      )}
      {forca === 2 && !viva && TACHAS.map(([x, y]) => <path key={`${x}-${y}`} d={losango(x, y, 2.1)} fill={metal} stroke={TINTA_DA_BORDA[2]} strokeWidth="0.5" />)}
      {m.cantos &&
        QUINAS.map((t) => {
          const { braco: L, fora: o, dentro: d } = m.cantos!;
          const meio = (o + d) / 2;
          return (
            <g key={t} transform={t || undefined}>
              <path d={cantoneira(L, o, d)} fill={metal} stroke={contorno} strokeWidth="0.7" strokeLinejoin="round" />
              {forca === 3 ? (
                <>
                  <circle cx={L + 1.7} cy={meio} r="1.8" fill={metal} stroke={contorno} strokeWidth="0.6" />
                  <circle cx={meio} cy={L + 1.7} r="1.8" fill={metal} stroke={contorno} strokeWidth="0.6" />
                </>
              ) : (
                <>
                  <path d={`M${L} ${o}L${L + 5.5} ${meio}L${L} ${d}Z`} fill={metal} stroke={contorno} strokeWidth="0.6" strokeLinejoin="round" />
                  <path d={`M${o} ${L}L${meio} ${L + 5.5}L${d} ${L}Z`} fill={metal} stroke={contorno} strokeWidth="0.6" strokeLinejoin="round" />
                </>
              )}
            </g>
          );
        })}
      {forca === 4 && <Diamantes viva={viva} />}
    </svg>
  );
}

/** Tudo o que fica por cima da carta aberta da manilha. */
const Raridade = memo(function Raridade({ forca }: { forca: ForcaDaManilha }) {
  return (
    <div className="tc-cr-fx tc-cr-raridade" aria-hidden="true">
      <Moldura forca={forca} />
      {forca >= 3 && <Moldura forca={forca} viva />}
      <div className="tc-cr-brilho">
        <span className="tc-cr-reflexo-tinta" />
      </div>
      {forca === 4 && (
        // O reflexo de prisma: uma faixa já pintada que só anda (transform), presa no creme da
        // carta: dentro do aro de ouro (rosa sobre ouro dava salmão), acima da faixa do apelido e
        // fora do canto do índice.
        <div className="tc-cr-brilho tc-cr-brilho--prisma">
          <span className="tc-cr-prisma" />
        </div>
      )}
      <div className="tc-cr-brilho tc-cr-brilho--luz">
        <span className="tc-cr-reflexo-luz" />
        <span className="tc-cr-relampago" />
      </div>
      {Array.from({ length: forca }, (_, i) => (
        <svg key={i} className="tc-cr-estrela" style={{ top: `${(((Y_DA_ESTRELA(i) - 6.25) / 140) * 100).toFixed(3)}%` }} viewBox="-12 -12 24 24" focusable="false">
          <path d={ESTRELA} fill={`url(#tc-cr-g-${METAL[forca]})`} stroke={TINTA} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ))}
      {forca >= 2 &&
        CINTILAS[forca as 2 | 3 | 4].map((c, i) => (
          <svg
            key={i}
            className={`tc-cr-cintila${forca === 4 ? ' tc-cr-cintila--astro' : ''}`}
            style={{ left: `${c.x}%`, top: `${((c.y / 140) * 100).toFixed(2)}%`, animationDelay: `${c.atraso}s` }}
            viewBox="-12 -12 24 24"
            focusable="false"
          >
            <circle r="11" fill={forca === 4 ? 'url(#tc-cr-r-astro)' : 'url(#tc-cr-r-cintila)'} />
            {forca === 4 ? (
              <path d={ESTRELA} fill="url(#tc-cr-g-lendaria)" stroke={TINTA} strokeWidth="1.2" strokeLinejoin="round" transform="scale(.8)" />
            ) : (
              <path d={ESTRELA} fill={forca === 3 ? '#FFF3C2' : '#FFFFFF'} />
            )}
          </svg>
        ))}
    </div>
  );
});

/** O lampejo atrás da carta (só no PA): clarão, anéis e, no copas e no zap, raios de rótulo antigo. */
const Explosao = memo(function Explosao({ forca }: { forca: ForcaDaManilha }) {
  return (
    <div className="tc-cr-fx tc-cr-explosao" aria-hidden="true">
      {forca >= 3 && (
        <div className="tc-cr-raios-pa">
          <Raios forca={forca as 3 | 4} />
        </div>
      )}
      <div className="tc-cr-flash" />
      <div className="tc-cr-anel" />
      {forca >= 3 && <div className="tc-cr-anel" />}
    </div>
  );
});

/**
 * A aura de uma força, atrás da mão: luz que respira e, no copas e no zap, raios girando devagar.
 * O zap ganha a coroa de raios de luz (16 largos de ouro e creme e, por cima, 8 fachos finos
 * girando ao contrário) e a onda que corre na batida. O PA põe a aura atrás da manilha.
 */
const Aura = memo(function Aura({ forca }: { forca: ForcaDaManilha }) {
  return (
    <div className={`tc-cr-aura tc-cr-f${forca}`} data-forca={forca}>
      <div className="tc-cr-aura-in">
        {forca >= 3 && (
          <div className="tc-cr-aura-raios">
            <Raios forca={forca as 3 | 4} />
          </div>
        )}
        {forca === 4 && (
          <div className="tc-cr-aura-raios tc-cr-aura-raios--contra">
            <Raios forca={4} finos />
          </div>
        )}
        <div className="tc-cr-aura-luz" />
      </div>
      {forca === 4 && <div className="tc-cr-onda" />}
    </div>
  );
});

/* ================================================================== O módulo */

const CamadasDaCartaRara = memo(function CamadasDaCartaRara({ forca, children }: PropsDasCamadas) {
  useLayoutEffect(garantirDefsRaras, []);
  if (!forca) return <>{children}</>;
  return (
    <div className={`tc-cr tc-cr-f${forca}`}>
      <div className="tc-cr-salto">
        <Explosao forca={forca} />
        <div className="tc-cr-inclina">
          {children}
          <Raridade forca={forca} />
        </div>
      </div>
    </div>
  );
});

/**
 * O que a Carta rara põe atrás da mão: o véu que escurece a mesa (só a manilha mais forte, no copas
 * e no zap) e as 4 auras, uma por força (cada naipe tem uma manilha só), escondidas até o PA.
 */
function FundoDaCartaRara() {
  useLayoutEffect(garantirDefsRaras, []);
  return (
    <>
      <i className="tc-cr-veu" />
      {FORCAS.map((f) => (
        <Aura key={f} forca={f} />
      ))}
    </>
  );
}

export const CARTA_RARA: ModuloDoEstilo = { Camadas: CamadasDaCartaRara, Fundo: FundoDaCartaRara, pa: PA_DA_CARTA_RARA };
