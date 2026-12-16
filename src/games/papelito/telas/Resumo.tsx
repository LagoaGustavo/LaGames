/**
 * Depois do turno (design, telas 14, 15 e 16): primeiro o impacto (TEMPO! ou
 * ESVAZIOU!), depois o resumo: "+N", as palavras acertadas no papel de quem as
 * escreveu (com desmarcar), o placar e o VIROU!.
 *
 * Em vários celulares é igual para todos (o primeiro Seguir vale); só quem deu a dica
 * desmarca (decisão B).
 */
import { useEffect, useState } from 'react';
import { CORES_DOS_TIMES, Placar, Simbolo, classeDoTime, confete, estiloDoPapelito } from '../componentes';
import { NOMES_DOS_TIMES, acertos, jogador, nomesDosAutores, papelito, virou } from '../consultas';
import { usePapelito } from '../contexto';
import { turnoAtual, type Fase } from '../regras';
import { tocar } from '../som';

export function Resumo() {
  const { estado } = usePapelito();
  const fase = estado.fase as Extract<Fase, { tipo: 'resumo' }>;
  const turno = turnoAtual(estado)!;
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    if (fase.esvaziou) {
      tocar('esvaziou');
      void confete([CORES_DOS_TIMES[turno.time], '#fff3d6'], 'rodada');
    }
    const timer = setTimeout(() => setIntro(false), fase.esvaziou ? 2200 : 1500);
    return () => clearTimeout(timer);
  }, [fase.esvaziou, turno.time]);

  if (intro) {
    return (
      <div className={`pp-sala pp-tomada ${classeDoTime(turno.time)}`} onClick={() => setIntro(false)}>
        <Simbolo time={turno.time} tamanho="5rem" />
        <h1 className="pp-titulo pp-entrar" style={{ fontSize: 'clamp(3.5rem, 16vw, 6rem)' }}>
          {fase.esvaziou ? 'ESVAZIOU!' : 'TEMPO!'}
        </h1>
      </div>
    );
  }
  return <ConteudoDoResumo />;
}

function ConteudoDoResumo() {
  const { estado, enviar, papel } = usePapelito();
  const desmarca = papel === 'dica';
  const fase = estado.fase as Extract<Fase, { tipo: 'resumo' }>;
  const turno = turnoAtual(estado)!;
  const quem = jogador(estado, turno.jogador)!;
  const lances = turno.lances.filter((l) => l.resultado !== 'pulo');
  const pontos = acertos(turno).length;
  const [pronto, setPronto] = useState(false);
  const deuVirada = virou(estado);

  // Uma vez, ao abrir o resumo (desmarcar não repete a animação).
  const [quantosNaAbertura] = useState(lances.length);
  const [viradaNaAbertura] = useState(deuVirada);
  useEffect(() => {
    const timers = Array.from({ length: quantosNaAbertura }, (_, i) => setTimeout(() => tocar('plop'), 120 + i * 100));
    if (viradaNaAbertura) timers.push(setTimeout(() => tocar('virou'), 300 + quantosNaAbertura * 100));
    timers.push(setTimeout(() => setPronto(true), Math.min(2000, 400 + quantosNaAbertura * 100)));
    return () => timers.forEach(clearTimeout);
  }, [quantosNaAbertura, viradaNaAbertura]);

  const frase =
    fase.esvaziou && estado.pote.length === 0
      ? 'Rodada completa!'
      : pontos === 0
        ? 'Zerou… o pote venceu essa.'
        : pontos >= 5
          ? `${pontos} acertos: que turno!`
          : `${quem.nome} fez ${pontos}.`;

  return (
    <div className={`pp-sala ${classeDoTime(turno.time)}`} style={{ justifyContent: 'flex-start', gap: 14 }}>
      <h1 className="pp-titulo" style={{ color: 'var(--time)', fontSize: '4rem' }}>
        <Simbolo time={turno.time} /> +{pontos}
      </h1>
      <p className="pp-subtitulo">{frase}</p>
      {deuVirada && (
        <span className="pp-selo-time pp-entrar" style={{ fontSize: '1.4rem' }}>
          VIROU! {NOMES_DOS_TIMES[turno.time]} na frente
        </span>
      )}

      <div className="pp-lista-papelitos">
        {lances.map((l, i) => {
          const p = papelito(estado, l.papelito);
          // Na sala, só aparece o que a visão mostra (as acertadas foram ditas em voz alta).
          if (!p || p.oculto) return null;
          const desmarcado = l.resultado === 'desmarcado';
          return (
            <span key={l.papelito} className="pp-mini pp-entrar" data-desmarcado={desmarcado} style={{ ...estiloDoPapelito(estado, p), animationDelay: `${i * 100}ms` }}>
              <span>
                {p.texto}
                <small>de {nomesDosAutores(estado, p)}</small>
              </span>
              {desmarca && (
                <button
                  type="button"
                  aria-label={desmarcado ? `Remarcar ${p.texto}` : `Desmarcar ${p.texto} (acerto por engano)`}
                  onClick={() => enviar({ tipo: 'desmarcar', papelito: l.papelito })}
                >
                  {desmarcado ? '↺' : '✕'}
                </button>
              )}
            </span>
          );
        })}
      </div>
      {lances.length > 0 && desmarca && <p className="pp-subtitulo" style={{ fontSize: '0.85rem' }}>Acertou por engano? Toque no ✕: o ponto sai e a palavra volta ao pote.</p>}

      <Placar estado={estado} />
      {estado.pote.length > 0 && <p className="pp-subtitulo">Restam {estado.pote.length} papelitos nesta rodada</p>}

      {papel !== 'assiste' && (
        <div className="pp-rodape-fixo">
          <button type="button" className="pp-botao pp-botao-principal" style={{ width: '100%' }} disabled={!pronto} onClick={() => enviar({ tipo: 'seguir' })}>
            Seguir
          </button>
        </div>
      )}
    </div>
  );
}
