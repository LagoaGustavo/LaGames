/** A partida: hospeda a mesa (mesa.ts) e cuida da pausa, do cartão do fim e da tela acesa. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { liberarTela, manterTelaAcesa } from '../../../core/telaAcesa';
import { placar } from '../anuncios';
import { Folha, Icone } from '../componentes/Comuns';
import { Flor } from '../componentes/Desenhos';
import { CORES_DAS_FLORES, GUARDA } from '../festa';
import { criarMesa, type Mesa } from '../mesa';
import type { Partida as Estado } from '../regras';
import { VIRE_O_CELULAR, diaEMes, listaDeExtras, placarFinal } from '../textos';

interface Props {
  inicio: Estado;
  reduzido: boolean;
  /** Config ou Como jogar por cima. */
  coberta: boolean;
  aoMudar: (p: Estado) => void;
  definirVoltar: (f: (() => void) | null) => void;
  sair: () => void;
  config: () => void;
  comoJogar: () => void;
  proxima: (p: Estado) => void;
  livre: () => void;
}

export function Partida({ inicio, reduzido, coberta, aoMudar, definirVoltar, sair, ...p }: Props) {
  const [partida, setPartida] = useState(inicio);
  const atual = useRef(inicio);
  const [pausada, setPausada] = useState(false);
  const [cartao, setCartao] = useState(false);
  const tudo = useRef<HTMLDivElement>(null);
  const lugar = useRef<HTMLDivElement>(null);
  const mesa = useRef<Mesa | null>(null);
  const movimento = useRef(reduzido);

  const mudou = useCallback(
    (nova: Estado) => {
      atual.current = nova;
      setPartida(nova);
      aoMudar(nova);
    },
    [aoMudar],
  );
  useLayoutEffect(() => {
    const nova = criarMesa(lugar.current!, { partida: atual.current, medidas: tudo.current!, reduzido: movimento.current, aoMudar: mudou, aoTerminar: () => setCartao(true) });
    mesa.current = nova;
    return () => nova.encerrar();
  }, [mudou]);
  useLayoutEffect(() => {
    movimento.current = reduzido;
    mesa.current?.reduzir(reduzido);
  }, [reduzido]);
  const parada = coberta || pausada;
  useLayoutEffect(() => mesa.current?.cobrir(parada), [parada]);

  // A tela não apaga enquanto se joga. O navegador solta a trava quando o app sai da tela.
  const jogando = !parada && !cartao;
  useEffect(() => {
    if (!jogando) return;
    const acender = () => void (document.visibilityState === 'visible' && manterTelaAcesa());
    acender();
    document.addEventListener('visibilitychange', acender);
    window.addEventListener('pointerdown', acender, true);
    return () => {
      document.removeEventListener('visibilitychange', acender);
      window.removeEventListener('pointerdown', acender, true);
      liberarTela();
    };
  }, [jogando]);

  const voltar = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    voltar.current = () => {
      if (pausada || cartao) sair();
      else if (!mesa.current?.voltar()) setPausada(true);
    };
  });
  useEffect(() => {
    definirVoltar(() => voltar.current());
    return () => definirVoltar(null);
  }, [definirVoltar]);

  const conta = placar(partida);
  return (
    <div className="cz-partida" ref={tudo}>
      <main className="cz-jogo" inert={pausada || cartao}>
        <header className="cz-topo">
          <button type="button" className="cz-ic" aria-label="Pausa" disabled={partida.pronta} onClick={() => setPausada(true)}>
            <Icone nome="pausa" />
          </button>
          <h1 tabIndex={-1}>{partida.data ? diaEMes(partida.data) : 'Jogo livre'}</h1>
          <span aria-hidden="true">{conta.texto}</span>
          <span className="cz-so-voz">{conta.voz}</span>
        </header>
        <div className="cz-lugar" ref={lugar} />
      </main>
      {pausada && (
        <Folha titulo="Pausa" fechar={() => setPausada(false)}>
          <button type="button" className="cz-bt cz-cheio" onClick={() => setPausada(false)}>
            Continuar
          </button>
          <button type="button" className="cz-bt cz-claro" onClick={p.config}>
            Config
          </button>
          <button type="button" className="cz-bt cz-claro" onClick={p.comoJogar}>
            Como jogar
          </button>
          <button type="button" className="cz-bt cz-claro" onClick={sair}>
            Sair e guardar
          </button>
        </Folha>
      )}
      {cartao && <Fim partida={partida} inicio={sair} proxima={() => p.proxima(partida)} livre={p.livre} />}
      <p className="cz-deitado">{VIRE_O_CELULAR}</p>
    </div>
  );
}

function Fim({ partida, inicio, proxima, livre }: { partida: Estado; inicio: () => void; proxima: () => void; livre: () => void }) {
  const { extras } = partida;
  return (
    <Folha titulo="Ciranda completa!" fechar={inicio} classe="cz-fim" veu={false} guarda={GUARDA}>
      <p className="cz-flores" aria-hidden="true">
        <Flor cor={CORES_DAS_FLORES[2]} lado={30} />
        <Flor cor="var(--acao)" lado={44} />
        <Flor cor={CORES_DAS_FLORES[1]} lado={30} />
      </p>
      <p>{placarFinal(partida.quantas, extras.length, partida.dicas)}</p>
      {extras.length > 0 && (
        <p>
          <small>Extras: {listaDeExtras(extras, 6)}</small>
        </p>
      )}
      <div className="cz-dois">
        <button type="button" className="cz-bt cz-claro" onClick={inicio}>
          Início
        </button>
        <button type="button" className="cz-bt cz-cheio" onClick={partida.data ? livre : proxima}>
          {partida.data ? 'Jogo livre' : 'Próxima'}
        </button>
      </div>
    </Folha>
  );
}
