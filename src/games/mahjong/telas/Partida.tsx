/**
 * A partida (design, seções 4 a 7): a mesa manda, e nada do que aparece em volta a tira do lugar.
 *
 * Cada jogada passa pelas regras (partida-local) e é salva. A Mesa e o Espaço dizem em que peça o dedo caiu; se ela cabe
 * no espaço, quem decide é a regra (oQueFaz), aqui. Os recados têm uma linha só deles, embaixo do espaço.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { criarPartidaLocal } from '../../../core/partida-local';
import { usePartidaLocal } from '../../../core/react';
import { liberarTela, manterTelaAcesa } from '../../../core/telaAcesa';
import { BotaoLargo } from '../componentes/Comuns';
import { Espaco, type ControleDoEspaco } from '../componentes/Espaco';
import { Folha } from '../componentes/Folha';
import { Icone } from '../componentes/Icone';
import { Mesa, type ControleDaMesa } from '../componentes/Mesa';
import { TEMPOS } from '../componentes/tempos';
import { useTranca } from '../componentes/tranca';
import { useVoz } from '../componentes/voz';
import { DESENHOS } from '../desenhos';
import { focoPerdido } from '../foco';
import type { Preferencias } from '../preferencias';
import {
  carimbosDe,
  dicaDe,
  ESPACOS,
  formatarTempo,
  mesaDe,
  oQueFaz,
  paresQueFaltam,
  regrasDoMahjong,
  soEmbaralhando,
  tempoDe,
  type AcaoDoMahjong,
  type DicaDoMahjong,
  type EstadoDoMahjong,
} from '../regras';
import { som } from '../som';
import { ESPACO_CHEIO, falaDaDica, falas, medida, nomeDaPartida, recadoDaDica, RECADO_DO_RECOMECO, SO_EMBARALHANDO } from '../textos';

interface Props {
  inicio: EstadoDoMahjong;
  /** Outra aba jogou nela: a pessoa vê como ficou antes de continuar. */
  comecaPausada: boolean;
  /** A mesa acabou de ser criada: as peças chegam uma a uma. */
  montar: boolean;
  hoje: string;
  preferencias: Preferencias;
  reduzido: boolean;
  /** A Config ou o Como jogar estão por cima (abertos da pausa). */
  coberta: boolean;
  salvar: (e: EstadoDoMahjong) => void;
  definirVoltar: (f: (() => void) | null) => void;
  /** O último par já saiu da tela. */
  acabou: (e: EstadoDoMahjong) => void;
  sair: () => void;
  config: () => void;
  comoJogar: () => void;
}

/** Quanto um recado de passagem fica na tela (ms). */
const RECADO_MS = 2800;

export function Partida(p: Props) {
  const { inicio, reduzido, coberta, salvar, definirVoltar, acabou, sair } = p;
  const { destacar, mostrarTempo } = p.preferencias;
  const [partida] = useState(() => criarPartidaLocal(regrasDoMahjong, { retomar: inicio, aoMudar: salvar }));
  const { estado } = usePartidaLocal(partida);
  const enviar = useCallback((acao: AcaoDoMahjong) => partida.enviar(acao), [partida]);
  const agora = () => partida.atual.estado;

  // O relógio também muda o estado: a mesa só é refeita quando as peças mudam.
  const { trechos } = estado;
  const mesa = useMemo(() => mesaDe(estado), [trechos]);
  const faltam = paresQueFaltam(estado);
  const encalhada = useMemo(() => soEmbaralhando(mesa), [mesa]);
  const pronto = estado.fim !== null;

  const controle = useRef<ControleDaMesa>(null);
  const controleDoEspaco = useRef<ControleDoEspaco>(null);
  const botaoDesfazer = useRef<HTMLButtonElement>(null);
  const botaoEmbaralhar = useRef<HTMLButtonElement>(null);
  const { voz, falar } = useVoz();
  // O segundo toque de quem começou a mesa, ou fechou a folha, não pega peça nem corta a montagem.
  const { trancar, guarda } = useTranca(true);
  // Depois do Embaralhar só o pé espera: a mesa já responde.
  const pe = useTranca();

  const [dica, setDica] = useState<DicaDoMahjong | null>(null);
  const [pausada, setPausada] = useState(p.comecaPausada);

  /* --- O recado de passagem --- */
  const [aviso, setAviso] = useState('');
  const relogioDoAviso = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(relogioDoAviso.current), []);
  const avisar = (texto: string) => {
    clearTimeout(relogioDoAviso.current);
    setAviso(texto);
    if (texto) relogioDoAviso.current = setTimeout(() => setAviso(''), RECADO_MS);
  };
  const nomeEm = (i: number) => DESENHOS[mesa.faces[i]].nome;
  const recado = aviso || (dica && recadoDaDica(dica, nomeEm)) || (encalhada && SO_EMBARALHANDO) || (estado.recomeco && RECADO_DO_RECOMECO);

  /** A mesa mudou por outro caminho que não o da dica. */
  const semDica = () => {
    setDica(null);
    avisar('');
  };

  /* --- O tempo: corre só com a partida à vista --- */
  const parada = pausada || coberta || pronto;
  useEffect(() => {
    if (parada) return;
    // Já parada não manda de novo: gravaria por cima do que outra aba tenha jogado nela.
    const pausar = () => {
      if (partida.atual.estado.tempo.desde !== null) enviar({ tipo: 'pausar' });
    };
    const conferir = () => {
      if (document.visibilityState === 'visible') {
        enviar({ tipo: 'continuar' });
        void manterTelaAcesa();
      } else pausar();
    };
    const acordar = () => void manterTelaAcesa();
    conferir();
    document.addEventListener('visibilitychange', conferir);
    window.addEventListener('pointerdown', acordar, true);
    return () => {
      document.removeEventListener('visibilitychange', conferir);
      window.removeEventListener('pointerdown', acordar, true);
      pausar();
      liberarTela();
    };
  }, [parada, enviar, partida]);

  /* --- A mesa nova se monta --- */
  const [montar] = useState(p.montar && !reduzido);
  useLayoutEffect(() => {
    if (!montar) return;
    controle.current!.proxima('montar');
    som.montar(inicio.trechos[0].faces.length, TEMPOS.montagem);
  }, [montar, inicio]);
  // A primeira jogada corta a montagem, e o teclado cala junto.
  useLayoutEffect(() => som.pararMontagem, [mesa, dica, pausada]);

  /* --- Jogadas --- */
  const presa = (i: number) => {
    som.presa();
    falar(falas.presa(nomeEm(i)));
  };
  const pegar = (i: number) => {
    const toque = oQueFaz(mesa, i);
    if (toque === 'presa') return presa(i);
    if (toque === 'cheio') {
      som.cheio();
      controleDoEspaco.current!.negar();
      if (encalhada) chamar(botaoEmbaralhar.current!);
      else avisar(ESPACO_CHEIO);
      falar(encalhada ? SO_EMBARALHANDO : ESPACO_CHEIO);
      return;
    }
    enviar({ tipo: 'pegar', i });
    avisar('');
    if (toque === 'par') {
      setDica(null);
      som.par(carimbosDe(estado).length, reduzido ? 0 : undefined);
      falar(falas.par(nomeEm(i), paresQueFaltam(agora())));
      return;
    }
    // A dica fica enquanto a pessoa pega as duas peças dela.
    const daDica = dica?.mesa.includes(i) ? dica.mesa.filter((j) => j !== i) : [];
    setDica(daDica.length ? { mesa: daDica, espaco: i } : null);
    som.pegar();
    const guardou = falas.guardou(nomeEm(i), mesa.espaco.length + 1, ESPACOS);
    if (soEmbaralhando(mesaDe(agora()))) {
      chamar(botaoEmbaralhar.current!);
      falar(`${guardou} ${SO_EMBARALHANDO}`);
    } else falar(guardou);
  };
  /** Só há o que desfazer logo depois do Recomeçar. O botão some, e o segundo toque não pode cair na Dica. */
  const desfazer = () => {
    const tinhaFoco = document.activeElement === botaoDesfazer.current;
    pe.trancar();
    controle.current!.proxima('seca');
    enviar({ tipo: 'desfazer' });
    semDica();
    falar(falas.desfez(paresQueFaltam(agora())));
    if (tinhaFoco) controle.current!.focar();
  };
  const pedirDica = () => {
    // Com a dica na tela, só mostra de novo: não conta outra.
    const nova = dica ?? dicaDe(estado);
    avisar('');
    if (!nova) {
      falar(falas.embaralhe);
      chamar(botaoEmbaralhar.current!);
      return;
    }
    if (!dica) {
      enviar({ tipo: 'dica' });
      setDica(nova);
    }
    falar(falaDaDica(nova, nomeEm));
    setBalanco((n) => n + 1);
  };
  /** Um pulo só, para o olho ir até o botão. Com menos movimento, ele esmaece e volta no lugar. */
  const chamar = (botao: HTMLElement) => {
    const [parado, meio] = reduzido ? [{ opacity: 1 }, { opacity: 0.35 }] : [{ transform: 'none' }, { transform: 'scale(1.09)' }];
    botao.animate([parado, { ...meio, offset: 0.35 }, parado], { duration: 340, easing: 'ease-out' });
  };
  // As peças da dica sobem primeiro; o balanço parte de lá.
  const [balanco, setBalanco] = useState(0);
  const dicaDoBalanco = useRef(dica);
  useLayoutEffect(() => {
    dicaDoBalanco.current = dica;
  }, [dica]);
  useLayoutEffect(() => {
    if (balanco && dicaDoBalanco.current) controle.current!.balancar(dicaDoBalanco.current.mesa);
  }, [balanco]);

  const fecharPausa = () => {
    trancar();
    setPausada(false);
  };
  const recomecar = () => {
    enviar({ tipo: 'recomecar' });
    if (agora().trechos !== trechos) {
      controle.current!.proxima('seca');
      semDica();
    }
    if (agora().recomeco) falar(falas.recomecou);
    fecharPausa();
  };
  const embaralhar = () => {
    pe.trancar();
    controle.current!.proxima('onda');
    enviar({ tipo: 'rearranjar', semente: crypto.getRandomValues(new Uint32Array(1))[0] });
    semDica();
    som.rearranjar();
    falar(falas.embaralhou);
  };

  /* --- Mesa limpa: nada mais responde até o folheto --- */
  useEffect(() => {
    if (!pronto) return;
    const relogio = setTimeout(() => acabou(estado), reduzido ? TEMPOS.calmo : TEMPOS.par);
    return () => clearTimeout(relogio);
  }, [pronto, estado, reduzido, acabou]);

  /* --- "Voltar" do celular --- */
  const aoVoltar = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    aoVoltar.current = () => {
      if (pronto) return;
      if (pausada) sair();
      else setPausada(true);
    };
  });
  useEffect(() => {
    definirVoltar(() => aoVoltar.current());
    return () => definirVoltar(null);
  }, [definirVoltar]);

  // A folha leva o foco ao abrir. Quando ela fecha, ou a Config sai da frente, ele volta para cá.
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (coberta || pronto || !focoPerdido(document.activeElement)) return;
    if (pausada) raiz.current?.querySelector<HTMLElement>('.mj-folha')?.focus({ preventScroll: true });
    else controle.current?.focar();
  }, [pausada, coberta, pronto]);

  const atras = pronto || pausada;
  return (
    <div ref={raiz} className="mj-partida" {...guarda}>
      <header className="mj-topo" inert={atras}>
        <button type="button" className="mj-so-icone" aria-label="Pausa" onClick={() => setPausada(true)}>
          <Icone nome="pausa" />
        </button>
        <Espaco
          ref={controleDoEspaco}
          faces={mesa.faces}
          formacao={mesa.formacao}
          espaco={mesa.espaco}
          dica={dica?.espaco ?? -1}
          inerte={atras}
          reduzido={reduzido}
        />
        <div className="mj-placar">
          <p>
            <b>{faltam}</b> <span>{faltam === 1 ? 'par' : 'pares'}</span>
          </p>
          {mostrarTempo && <Relogio estado={estado} />}
        </div>
      </header>
      {/* A linha existe sempre: um recado não mexe na mesa. O leitor de tela o ouve pela voz. */}
      <p className="mj-recado" aria-hidden="true">
        {recado && <span key={recado}>{recado}</span>}
      </p>
      <Mesa
        ref={controle}
        formacao={mesa.formacao}
        faces={mesa.faces}
        resta={mesa.resta}
        espaco={mesa.espaco}
        dica={dica && dica.mesa}
        destacar={destacar}
        reduzido={reduzido}
        inerte={atras}
        controleDoEspaco={controleDoEspaco}
        aoPegar={pegar}
        aoTocarPresa={presa}
      />
      <footer className="mj-pe" inert={atras} {...pe.guarda}>
        {estado.recomeco && (
          <button ref={botaoDesfazer} type="button" className="mj-bt" onClick={desfazer}>
            <Icone nome="desfazer" />
            <span>Desfazer</span>
          </button>
        )}
        <button type="button" className="mj-bt" onClick={pedirDica}>
          <Icone nome="dica" />
          <span>Dica</span>
        </button>
        <button ref={botaoEmbaralhar} type="button" className="mj-bt" onClick={embaralhar}>
          <Icone nome="embaralhar" />
          <span>Embaralhar</span>
        </button>
      </footer>
      {pausada && (
        <Folha key="pausa" nome="pausa" titulo="Pausa" fechar={fecharPausa}>
          <p>
            {nomeDaPartida(estado.data, p.hoje)} · {medida(mesa.formacao.n / 2)}
          </p>
          <BotaoLargo titulo="Continuar" principal aoTocar={fecharPausa} />
          <div className="mj-trinca">
            <button type="button" className="mj-bt" onClick={recomecar}>
              <Icone nome="repetir" />
              <span>Recomeçar</span>
            </button>
            <button type="button" className="mj-bt" onClick={p.config}>
              <Icone nome="ajuste" />
              <span>Config</span>
            </button>
            <button type="button" className="mj-bt" onClick={p.comoJogar}>
              <Icone nome="ajuda" />
              <span>Como jogar</span>
            </button>
          </div>
          <BotaoLargo titulo="Sair e guardar" aoTocar={sair} />
        </Folha>
      )}
      <p ref={voz} className="mj-so-leitor" role="status" aria-live="polite" />
    </div>
  );
}

function Relogio({ estado }: { estado: EstadoDoMahjong }) {
  const [agora, setAgora] = useState(Date.now);
  const correndo = estado.tempo.desde !== null;
  useEffect(() => {
    if (!correndo) return;
    const r = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(r);
  }, [correndo]);
  return (
    <span className="mj-tempo" role="timer" aria-live="off">
      {formatarTempo(tempoDe(estado, Math.max(agora, estado.tempo.desde ?? 0)))}
    </span>
  );
}
