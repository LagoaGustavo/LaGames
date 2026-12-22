/**
 * Naipe vivo, o módulo do estilo padrão (estilos.ts): as camadas daqui, o movimento de
 * paDoNaipeVivo.ts e o CSS de naipe-vivo.css. A carta de verdade fica no meio (`children`, o verso
 * e a face); o efeito são camadas já desenhadas por baixo, por cima e em volta dela, montadas desde
 * já e escondidas com a mão fechada: abrir a mão não cria nada, só mostra. Cada naipe tem a sua
 * forma: estrelinhas e losangos de ouro (♦), lâmina de luz e aço (♠), coração que bate com ondas
 * (♥), fogo e brasas (♣).
 */
import { memo, type CSSProperties } from 'react';
import { BRASAS, LINGUAS } from '../../manilhas/naipeVivo';
import { Carta } from '../Carta';
import type { ModuloDoEstilo, PropsDasCamadas } from './estilos';
import { PA_DO_NAIPE_VIVO } from './paDoNaipeVivo';
import './naipe-vivo.css';

const CamadasDoNaipeVivo = memo(function CamadasDoNaipeVivo({ carta, forca, largura, children }: PropsDasCamadas) {
  return (
    <div className={`tc-nv-estrela${forca ? ` tc-nv-f${forca}` : ''}`}>
      <div className="tc-nv-pulo">
        {forca > 0 && <span className="tc-nv-fx tc-nv-aura" />}
        {forca === 3 && (
          <span className="tc-nv-fx tc-nv-ondas">
            {[0, 1, 2, 3].map((i) => (
              <i key={i} className={`tc-nv-onda tc-nv-onda--${i}`} />
            ))}
          </span>
        )}
        {forca === 4 && <span className="tc-nv-fx tc-nv-choque" />}
        {forca === 4 && (
          <span className="tc-nv-fx tc-nv-fogo">
            {LINGUAS.map((l, i) => (
              <i key={i} className="tc-nv-lingua" style={{ '--x': l.x, '--y': l.y, '--h': l.h, transform: `rotate(${l.r}deg)` } as CSSProperties} />
            ))}
          </span>
        )}
        {children}
        {forca === 2 && (
          // A carta partida ao meio pela lâmina (só no PA completo, por ~0,2 s).
          <span className="tc-nv-fx tc-nv-metades" aria-hidden="true">
            <span className="tc-nv-metade tc-nv-metade--a">
              <Carta carta={carta} onde="mao" manilha estiloDaManilha={null} largura={largura} rotulo={null} />
            </span>
            <span className="tc-nv-metade tc-nv-metade--b">
              <Carta carta={carta} onde="mao" manilha estiloDaManilha={null} largura={largura} rotulo={null} />
            </span>
          </span>
        )}
        {forca > 0 && forca !== 2 && (
          <span className="tc-nv-fx tc-nv-tinge">
            <i className="tc-nv-aro" />
            {forca >= 3 && <i className="tc-nv-calor" />}
          </span>
        )}
        {forca > 0 && (
          <span className="tc-nv-fx tc-nv-luz">
            {forca === 1 && ['a', 'b', 'c'].map((x) => <i key={x} className={`tc-nv-brilho tc-nv-brilho--${x}`} />)}
            {forca === 2 && (
              <>
                <i className="tc-nv-aco-borda" />
                <i className="tc-nv-aco-faixa" />
              </>
            )}
            {forca === 4 && <i className="tc-nv-incandescente" />}
          </span>
        )}
        {forca === 2 && (
          <>
            <span className="tc-nv-fx tc-nv-aco-aro">
              <i className="tc-nv-aco-aro-faixa" />
            </span>
            <span className="tc-nv-fx tc-nv-lamina">
              <i className="tc-nv-lamina-fio" />
            </span>
            <span className="tc-nv-fx tc-nv-glint">
              <i className="tc-nv-glint-estrela" />
            </span>
          </>
        )}
        {forca === 4 && (
          <span className="tc-nv-fx tc-nv-brasas">
            {BRASAS.map((b, i) => (
              <i
                key={i}
                className={`tc-nv-brasa${b.rubra ? ' tc-nv-brasa--rubra' : ''}`}
                style={{ '--x': b.x, '--dx': b.dx, '--sobe': b.sobe, '--t': b.t } as CSSProperties}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
});

/** O que o Naipe vivo põe atrás da mão: o clarão do zap, um disco de luz já desenhado. */
function FundoDoNaipeVivo() {
  return <i className="tc-nv-clarao" />;
}

export const NAIPE_VIVO: ModuloDoEstilo = { Camadas: CamadasDoNaipeVivo, Fundo: FundoDoNaipeVivo, pa: PA_DO_NAIPE_VIVO };
