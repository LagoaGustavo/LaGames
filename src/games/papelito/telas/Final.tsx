/**
 * Vitória (design, tela 20) e pausa (tela 21).
 * Em vários celulares: a revanche é do anfitrião; Sair deixa a sala (que continua).
 */
import { useEffect, useState } from 'react';
import { CORES_DOS_TIMES, Simbolo, classeDoTime, confete, liberarTela } from '../componentes';
import { FORMATOS, NOMES_DOS_TIMES, classificacao, premios } from '../consultas';
import { nomeNaSala, souAnfitriao, usePapelito } from '../contexto';
import { formatoDaRodada, type Fase } from '../regras';
import { tocar, vibrar } from '../som';
import { OpcoesDeSom } from './Preparacao';

/* ------------------------------------------------------------------ [20] Vitória */

export function Vitoria() {
  const contexto = usePapelito();
  const { estado, enviar, sair, preferencias, online, anfitriao } = contexto;
  const campeoes = (estado.fase as Extract<Fase, { tipo: 'vitoria' }>).campeoes;
  const ordem = [...classificacao(estado)].reverse(); // do último para o primeiro
  // Efeitos reduzidos: todos menos o campeão já aparecem; o campeão vem depois do rufar.
  const [revelados, setRevelados] = useState(preferencias.efeitos === 'reduzidos' ? ordem.length - 1 : 0);
  const [explodiu, setExplodiu] = useState(false);

  useEffect(() => {
    liberarTela();
    if (revelados < ordem.length - 1) {
      const t = setTimeout(() => {
        setRevelados((n) => n + 1);
        tocar('plop');
      }, 1100);
      return () => clearTimeout(t);
    }
    if (!explodiu) {
      tocar('rufar');
      const t = setTimeout(() => {
        setRevelados(ordem.length);
        setExplodiu(true);
        tocar('vitoria');
        vibrar('vitoria');
        void confete(campeoes.map((c) => CORES_DOS_TIMES[c]).concat('#fff3d6'), 'vitoria');
      }, 2000);
      return () => clearTimeout(t);
    }
  }, [revelados, explodiu, ordem.length, campeoes]);

  // Um toque adianta até o rufar (nunca volta atrás nem repete o rufar).
  const pular = () => {
    if (explodiu || revelados >= ordem.length - 1) return;
    setRevelados(ordem.length - 1);
  };

  return (
    <div className={`pp-sala ${campeoes.length === 1 ? classeDoTime(campeoes[0]) : ''}`} onClick={pular} style={{ justifyContent: 'flex-start' }}>
      {explodiu ? (
        <>
          <div style={{ fontSize: '6rem', display: 'flex', gap: 16 }}>
            {campeoes.map((c) => (
              <span key={c} className={`pp-entrar pp-pula ${classeDoTime(c)}`} style={{ color: 'var(--time)' }}>
                <Simbolo time={c} />
              </span>
            ))}
          </div>
          <h1 className="pp-titulo pp-entrar">
            {campeoes.length === 1 ? `${NOMES_DOS_TIMES[campeoes[0]]} venceu!` : `${campeoes.map((c) => NOMES_DOS_TIMES[c]).join(' e ')} dividem o título!`}
          </h1>
        </>
      ) : (
        <h1 className="pp-titulo">{revelados >= ordem.length - 1 ? 'E o campeão é…' : 'Placar final'}</h1>
      )}

      <div className="pp-placar">
        {/* Revela do último para o primeiro, mas mostra como pódio: o campeão em cima. */}
        {ordem.slice(0, revelados).reverse().map(({ time, pontos }) => (
          <div key={time} className={`pp-barra pp-entrar ${classeDoTime(time)}`}>
            <Simbolo time={time} />
            <span>{NOMES_DOS_TIMES[time]}</span>
            <span>{pontos}</span>
          </div>
        ))}
      </div>

      {explodiu && (
        <>
          <div style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 420, textAlign: 'left' }}>
            {premios(estado).map((p, i) => (
              <div key={p.titulo} className="pp-mini pp-entrar" style={{ animationDelay: `${300 + i * 200}ms` }}>
                <span>
                  🏅 {p.titulo}
                  <small>{p.descricao}</small>
                </span>
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 420 }}>
            {souAnfitriao(contexto) ? (
              <button type="button" className="pp-botao pp-botao-principal" onClick={() => enviar({ tipo: 'revanche' })}>
                Revanche (mesmos times, palavras novas)
              </button>
            ) : (
              <p className="pp-subtitulo">Revanche? Esperando {nomeNaSala(contexto, anfitriao)} (anfitrião) chamar.</p>
            )}
            <button type="button" className="pp-botao" onClick={sair}>
              {online ? 'Sair da sala' : 'Sair'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ [21] Pausa */

/** `encerrar` só no modo um celular (na sala não existe encerrar a partida de todos). */
export function Pausa({ fechar, encerrar }: { fechar: () => void; encerrar?: () => void }) {
  const { estado, sair, preferencias, mudarPreferencias, online } = usePapelito();
  const [opcoes, setOpcoes] = useState(false);
  const emJogo = estado.rodada > 0 && estado.fase.tipo !== 'vitoria';
  const regra = emJogo ? FORMATOS[formatoDaRodada(estado)] : null;
  // Na sala, o menu só é "pausa" quando o turno está parado (para todos).
  const turnoParado = estado.fase.tipo === 'chamada' && estado.fase.retomar !== undefined;

  return (
    <div className="pp-sobreposicao" role="dialog" aria-label={online && !turnoParado ? 'Menu da partida' : 'Partida pausada'}>
      <h1 className="pp-titulo">{online && !turnoParado ? 'Menu' : 'Pausado'}</h1>
      {online && turnoParado && <p className="pp-subtitulo">O turno parou para todos. Quem dá a dica segura para continuar.</p>}
      {regra && (
        <p className="pp-subtitulo">
          {regra.nome} · Pode: {regra.pode} · Proibido: {regra.proibido}
        </p>
      )}
      <button type="button" className="pp-botao pp-botao-principal" onClick={fechar}>
        Continuar
      </button>
      <button type="button" className="pp-botao" onClick={() => setOpcoes((v) => !v)}>
        Som e efeitos
      </button>
      {opcoes && <OpcoesDeSom preferencias={preferencias} mudar={mudarPreferencias} vibraAqui={'vibrate' in navigator} />}
      <button type="button" className="pp-botao" onClick={sair}>
        {online ? 'Sair (a sala continua)' : 'Sair (a partida fica salva)'}
      </button>
      {encerrar && (
        <button
          type="button"
          className="pp-link"
          onClick={() => {
            if (window.confirm('Encerrar partida? O placar será apagado.')) encerrar();
          }}
        >
          Encerrar partida
        </button>
      )}
    </div>
  );
}
