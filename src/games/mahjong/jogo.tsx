/**
 * Mahjong (docs/fase-8-mahjong.md): liga as telas, o save, as preferências, a história e a fábrica de mesas.
 *
 * - A fábrica nasce ao abrir o jogo, já repondo a reserva, e é encerrada ao sair.
 * - O save guarda uma partida livre e uma de desafio; cada jogada é salva. Ao reabrir, o relógio que corria para no
 *   instante do último save.
 * - Mesa limpa: primeiro entra na história, só depois a partida sai do save. Dali, um toque só abre a próxima.
 * - Duas abas: vale o que a outra guardou. A partida que ela mudou reabre aqui na pausa; a que ela terminou ou trocou
 *   fecha.
 * - "Voltar" do celular: uma captura só para todas as telas menos a abertura. Config e Como jogar abertos da pausa
 *   ficam por cima da partida, que continua montada. As telas de onde se volta para outra guardam qual (`de`).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { dataLocal } from '../../core/data';
import type { Kit } from '../../core/jogo';
import { comReact } from '../../core/react';
import { BotaoLargo } from './componentes/Comuns';
import { Folha } from './componentes/Folha';
import { useTranca } from './componentes/tranca';
import { criarFabrica, type Fabrica } from './fabrica';
import { focoPerdido } from './foco';
import { registrarFontes } from './fontes';
import { CHAVE_DA_HISTORIA, folhetoDe, lerHistoria, registrarFim, type Folheto } from './historia';
import { sorteioDoDia } from './motor/desafio';
import { TAMANHOS, type Tamanho } from './motor/geometria';
import {
  CHAVE_DAS_PREFERENCIAS,
  gravarPreferencias,
  lerPreferencias,
  movimentoReduzido,
  temaEfetivo,
  type Preferencias,
  type TamanhoLivre,
} from './preferencias';
import {
  antesDeComecar,
  compararComFora,
  deVersaoNova,
  guardarPartida,
  lerSave,
  novaPartida,
  pausarAoAbrir,
  resumoDoSave,
  tirarPartida,
  type EstadoDoMahjong,
  type Origem,
  type SaveDoMahjong,
} from './regras';
import { som } from './som';
import { Abertura } from './telas/Abertura';
import { ComoJogar } from './telas/ComoJogar';
import { Config } from './telas/Config';
import { Estatisticas } from './telas/Estatisticas';
import { FolhetoPronto } from './telas/FolhetoPronto';
import { JogoLivre } from './telas/JogoLivre';
import { MeusFolhetos } from './telas/MeusFolhetos';
import { Partida } from './telas/Partida';
import { Preparando } from './telas/Preparando';
import { UmFolheto } from './telas/UmFolheto';
import { diaEMes, FOLHA_TROCAR, medida } from './textos';
import './mahjong.css';

/** O que preparar: uma mesa livre, de um tamanho ou de uma formação, ou o desafio de um dia. */
type Pedido = { tamanho: TamanhoLivre } | { formacao: string } | { data: string };
const origemDe = (pedido: Pedido): Origem => ('data' in pedido ? 'diario' : 'livre');

type Tela =
  | { tipo: 'abertura' | 'livre' | 'config' | 'estatisticas' }
  /** `mes`: 'AAAA-MM'. */
  | { tipo: 'folhetos'; mes: string }
  | { tipo: 'folheto'; folheto: Folheto; de: Tela }
  /** `pedido`: a primeira partida, que começa quando a aula acaba. */
  | { tipo: 'comoJogar'; pedido: Pedido | null; de: Tela }
  | { tipo: 'preparando'; pedido: Pedido; erro: boolean; de: Tela }
  /** `vez`: qual abertura é esta. Só a última grava no save. `montar`: mesa nova, que se monta peça por peça. */
  | { tipo: 'partida'; estado: EstadoDoMahjong; vez: number; pausada: boolean; montar: boolean }
  | { tipo: 'pronto'; folheto: Folheto };

/** A folha por cima da tela: jogar um dia passado, ou trocar a partida guardada. */
type Pergunta = { tipo: 'dia'; data: string } | { tipo: 'trocar'; pedido: Pedido };

/** O que fica por cima da partida, aberto da pausa. */
type Camada = 'config' | 'comoJogar' | null;

/** O fundo de cada tema (mahjong.css). */
const COR_DA_BARRA = { claro: '#e9dbbd', escuro: '#15100d' };
/** Quanto a tela de antes espera a mesa nova (ms). Com reserva ela vem na hora, e nada pisca no meio. */
const ESPERA_DA_MESA = 120;
const algumTamanho = (t: TamanhoLivre): Tamanho => (t === 'sortida' ? TAMANHOS[Math.floor(Math.random() * TAMANHOS.length)] : t);
const hojeAgora = () => dataLocal(new Date());

const gravadoEm = (kit: Kit) => kit.save?.ler()?.salvoEm;

function lerDoAparelho(kit: Kit): { save: SaveDoMahjong | null; descartou: boolean } {
  const lido = kit.save?.ler() ?? null;
  const { save, descartou } = lerSave(lido?.dados ?? null);
  return { save: save && lido ? pausarAoAbrir(save, lido.salvoEm) : null, descartou };
}

function gravarNoAparelho(kit: Kit, save: SaveDoMahjong | null): void {
  if (deVersaoNova(kit.save?.ler()?.dados)) return;
  if (save) kit.save?.gravar(save, resumoDoSave(save));
  else kit.save?.apagar();
}

/** A partida estragada sai também do aparelho: o aviso aparece uma vez só. */
function lerAoAbrir(kit: Kit) {
  const lido = lerDoAparelho(kit);
  if (lido.descartou) gravarNoAparelho(kit, lido.save);
  return { ...lido, em: gravadoEm(kit) };
}

/** Acompanha uma preferência do sistema (tema escuro, movimento reduzido). */
function useMidia(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const m = matchMedia(consulta);
      m.addEventListener('change', avisar);
      return () => m.removeEventListener('change', avisar);
    },
    () => matchMedia(consulta).matches,
  );
}

/** A data de hoje, conferida ao voltar para o app e a cada minuto: o dia pode virar com o jogo aberto. */
function useHoje(): string {
  return useSyncExternalStore((avisar) => {
    const relogio = setInterval(avisar, 60_000);
    document.addEventListener('visibilitychange', avisar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', avisar);
    };
  }, hojeAgora);
}

function Mahjong({ kit }: { kit: Kit }) {
  const [preferencias, setPreferencias] = useState(lerPreferencias);
  const mudarPreferencias = useCallback((p: Preferencias) => {
    gravarPreferencias(p);
    setPreferencias(p);
  }, []);
  const hoje = useHoje();

  const [fabrica, setFabrica] = useState<Fabrica | null>(null);
  useEffect(() => {
    const nova = criarFabrica();
    setFabrica(nova);
    return () => nova.encerrar();
  }, []);
  // Também quando o dia vira: a reserva passa a ter o desafio novo.
  const { ultimoTamanho } = preferencias;
  useEffect(() => fabrica?.repor(ultimoTamanho), [fabrica, hoje, ultimoTamanho]);
  useEffect(() => registrarFontes(), []);

  /* --- Tema, barra de status, movimento, som --- */
  const tema = temaEfetivo(preferencias, useMidia('(prefers-color-scheme: dark)'));
  const reduzido = movimentoReduzido(preferencias, useMidia('(prefers-reduced-motion: reduce)'));
  useEffect(() => kit.corDaBarra(COR_DA_BARRA[tema]), [tema, kit]);
  useEffect(() => {
    som.ligar(preferencias.som);
    som.ligarVibracao(preferencias.vibracao);
  }, [preferencias.som, preferencias.vibracao]);
  useEffect(() => {
    // Os navegadores só liberam o áudio num toque.
    const destravar = () => som.destravar();
    const eventos = ['pointerdown', 'pointerup', 'keydown'] as const;
    for (const e of eventos) window.addEventListener(e, destravar, true);
    return () => {
      for (const e of eventos) window.removeEventListener(e, destravar, true);
      som.desligar();
    };
  }, []);

  /* --- Save e história --- */
  const [aoAbrir] = useState(() => lerAoAbrir(kit));
  const [descartou, setDescartou] = useState(aoAbrir.descartou);
  const saveRef = useRef(aoAbrir.save);
  // O que as telas mostram: atualizado ao trocar de tela (a partida não redesenha o jogo).
  const [save, setSave] = useState(aoAbrir.save);
  const [historia, setHistoria] = useState(lerHistoria);
  /** Quando o save que esta aba conhece foi gravado. Outro instante no aparelho: outra aba mexeu nele. */
  const conhecido = useRef(aoAbrir.em);

  const gravarSave = useCallback(
    (novo: SaveDoMahjong | null) => {
      saveRef.current = novo;
      gravarNoAparelho(kit, novo);
      conhecido.current = gravadoEm(kit);
    },
    [kit],
  );
  const salvar = useCallback(
    (e: EstadoDoMahjong) => {
      if (!e.fim) return gravarSave(guardarPartida(saveRef.current, e, Date.now()));
      const { historia: nova, guardou } = registrarFim(e);
      setHistoria(nova);
      if (!saveRef.current) return;
      const resto = tirarPartida(saveRef.current, e);
      if (guardou) return gravarSave(resto);
      // O aparelho recusou o folheto: a partida fica guardada, parada no último par, para não se perder.
      gravarSave(pausarAoAbrir(saveRef.current, Date.now()));
      // Se nem ela ele guarda, não há o que proteger: a mesa já limpa não volta como partida pela metade.
      if (!kit.save?.ler()) saveRef.current = resto;
    },
    [gravarSave, kit],
  );

  /* --- Telas --- */
  const [tela, setTelaCrua] = useState<Tela>({ tipo: 'abertura' });
  const [camada, setCamada] = useState<Camada>(null);
  const [pergunta, setPergunta] = useState<Pergunta | null>(null);
  const emPreparo = useRef<AbortController>(undefined);
  useEffect(() => () => emPreparo.current?.abort(), []);

  /** O segundo toque de quem fechou o que estava por cima não aperta o que ficou embaixo. */
  const { trancar, guarda } = useTranca();
  const fecharPergunta = () => {
    trancar();
    setPergunta(null);
  };
  const fecharCamada = () => {
    trancar();
    setCamada(null);
  };

  /** Ao abrir o jogo ninguém pediu o foco. */
  const trocouDeTela = useRef(false);
  const mostrar = useCallback((t: Tela) => {
    trocouDeTela.current = true;
    setDescartou(false);
    setPergunta(null);
    setCamada(null);
    setSave(saveRef.current);
    setTelaCrua(t);
  }, []);
  const setTela = useCallback(
    (t: Tela) => {
      emPreparo.current?.abort(); // uma mesa que ainda estava sendo feita não abre mais: vai para a reserva
      emPreparo.current = undefined;
      mostrar(t);
    },
    [mostrar],
  );
  const abertura = useCallback(() => setTela({ tipo: 'abertura' }), [setTela]);
  const vez = useRef(0);
  const abrirPartida = useCallback(
    (estado: EstadoDoMahjong, { pausada = false, montar = false } = {}) => setTela({ tipo: 'partida', estado, vez: ++vez.current, pausada, montar }),
    [setTela],
  );
  const acabou = useCallback(
    (e: EstadoDoMahjong) => {
      if (e.fim) setTela({ tipo: 'pronto', folheto: folhetoDe({ ...e, fim: e.fim }) });
    },
    [setTela],
  );

  // O Mahjong aberto também em outra aba: o que ela guardou vale.
  useEffect(() => {
    const acompanhar = () => {
      // Escondida, a partida fica como está até a pessoa voltar: não grava nada, e quem joga na outra não espera por ela.
      if (tela.tipo === 'partida' && document.visibilityState !== 'visible') return;
      const em = gravadoEm(kit);
      if (em === conhecido.current) return;
      conhecido.current = em;
      const deFora = lerDoAparelho(kit).save;
      const minha = tela.tipo === 'partida' ? saveRef.current?.[tela.estado.origem] : undefined;
      const situacao = minha && compararComFora(deFora, minha);
      saveRef.current = minha && situacao === 'segue' ? guardarPartida(deFora, minha, Date.now()) : deFora;
      const nova = tela.tipo === 'partida' && situacao === 'mudou' ? deFora?.[tela.estado.origem] : undefined;
      if (nova) abrirPartida(nova, { pausada: true });
      else if (situacao === 'saiu') {
        vez.current++;
        abertura();
      } else setSave(saveRef.current);
    };
    const aoGuardarFora = (ev: StorageEvent) => {
      if (ev.key === CHAVE_DA_HISTORIA) setHistoria(lerHistoria());
      else if (ev.key === CHAVE_DAS_PREFERENCIAS) setPreferencias(lerPreferencias());
      else if (ev.key === 'lagames:save:mahjong') acompanhar();
    };
    window.addEventListener('storage', aoGuardarFora);
    // O aviso da outra aba pode chegar depois da volta para cá. A captura na janela corre antes de a partida religar o relógio.
    window.addEventListener('visibilitychange', acompanhar, true);
    return () => {
      window.removeEventListener('storage', aoGuardarFora);
      window.removeEventListener('visibilitychange', acompanhar, true);
    };
  }, [tela, kit, abrirPartida, abertura]);

  const preparar = (pedido: Pedido, de: Tela) => {
    // Outra aba pode ter feito este dia enquanto a pergunta ou a aula estava aberta aqui.
    const feito = 'data' in pedido && historia.dias[pedido.data];
    if (feito) return setTela({ tipo: 'folheto', folheto: feito, de });
    if (!fabrica) return;
    emPreparo.current?.abort();
    const preparo = new AbortController();
    emPreparo.current = preparo;
    const { signal } = preparo;
    const espera = setTimeout(() => {
      if (!signal.aborted) mostrar({ tipo: 'preparando', pedido, erro: false, de });
    }, ESPERA_DA_MESA);
    const promessa =
      'data' in pedido
        ? fabrica.pedirDoDia(pedido.data, signal)
        : 'formacao' in pedido
          ? fabrica.pedirFormacao(pedido.formacao, signal)
          : fabrica.pedir(algumTamanho(pedido.tamanho), signal);
    promessa
      .then((pronta) => {
        if (signal.aborted) return;
        const estado = novaPartida(pronta, origemDe(pedido), Date.now());
        salvar(estado);
        abrirPartida(estado, { montar: true });
      })
      .catch(() => {
        if (!signal.aborted) setTela({ tipo: 'preparando', pedido, erro: true, de });
      })
      .finally(() => clearTimeout(espera));
  };
  const comecar = (pedido: Pedido) => {
    // Quem desiste de "Próxima mesa" não volta para o folheto, que faria a festa de novo.
    const de: Tela = tela.tipo === 'pronto' ? { tipo: 'livre' } : tela;
    if (preferencias.veterano) preparar(pedido, de);
    else setTela({ tipo: 'comoJogar', pedido, de });
  };
  const retomar = (origem: Origem) => {
    // A cópia do save, não a que a tela mostrava: ao sair da partida o relógio dela foi parado depois.
    const estado = saveRef.current?.[origem];
    if (!estado) return setPergunta(null); // outra aba já a terminou
    salvar(estado); // passa a ser a do Continuar
    abrirPartida(estado);
  };
  const quemPerguntou = useRef<Element>(null);
  const perguntar = (nova: Pergunta) => {
    if (!pergunta) quemPerguntou.current = document.activeElement;
    setPergunta(nova);
  };
  const conferir = (pedido: Pedido) => antesDeComecar(saveRef.current, 'data' in pedido ? pedido.data : null);
  const jogar = (pedido: Pedido) => {
    switch (conferir(pedido)) {
      case 'comecar':
        return comecar(pedido);
      case 'retomar':
        return retomar('diario');
      case 'perguntar':
        perguntar({ tipo: 'trocar', pedido });
    }
  };

  /** Até onde Meus folhetos foi rolada. */
  const rolagem = useRef(0);
  const verFolhetos = (data: string) => {
    rolagem.current = 0;
    setTela({ tipo: 'folhetos', mes: data.slice(0, 7) });
  };
  const verFolheto = (folheto: Folheto) => setTela({ tipo: 'folheto', folheto, de: tela });
  /** O fim do Como jogar, por qualquer botão ou pelo "voltar". */
  const terminarAula = () => {
    if (!preferencias.veterano) mudarPreferencias({ ...preferencias, veterano: true });
    if (camada) fecharCamada();
    else if (tela.tipo !== 'comoJogar') return;
    else {
      const { pedido, de } = tela;
      if (pedido && conferir(pedido) === 'comecar') return preparar(pedido, de);
      setTela(de);
      // Outra aba guardou uma partida durante a aula: o mesmo que tocar em Jogar.
      if (pedido) jogar(pedido);
    }
  };

  /* --- "Voltar" do celular --- */
  /** Da tela que tem o seu: a partida e o folheto pronto. */
  const voltarDaTela = useRef<(() => void) | null>(null);
  const definirVoltar = useCallback((f: (() => void) | null) => {
    voltarDaTela.current = f;
  }, []);
  const aoVoltar = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    aoVoltar.current = () => {
      if (pergunta) fecharPergunta();
      else if (camada === 'comoJogar' || tela.tipo === 'comoJogar') terminarAula();
      else if (camada) fecharCamada();
      else if (tela.tipo === 'partida' || tela.tipo === 'pronto') voltarDaTela.current?.();
      else if (tela.tipo === 'folheto' || tela.tipo === 'preparando') setTela(tela.de);
      else abertura();
    };
  });
  // Uma captura só para todas as telas: ligar e desligar a cada troca mexeria duas vezes no histórico.
  const foraDaAbertura = tela.tipo !== 'abertura' || pergunta !== null;
  useEffect(() => {
    if (!foraDaAbertura) return;
    const teclar = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !ev.repeat) aoVoltar.current();
    };
    window.addEventListener('keydown', teclar);
    const soltar = kit.aoVoltar(() => aoVoltar.current());
    return () => {
      window.removeEventListener('keydown', teclar);
      soltar();
    };
  }, [foraDaAbertura, kit]);

  // Trocou de tela, ou a pergunta fechou: o foco que se perdeu volta para quem a abriu ou vai para a tela nova.
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pergunta) return;
    const quem = quemPerguntou.current;
    quemPerguntou.current = null;
    if (!focoPerdido(document.activeElement)) return;
    if (quem instanceof HTMLElement && quem.isConnected) quem.focus({ preventScroll: true });
    else if (trocouDeTela.current) [...(raiz.current?.querySelectorAll<HTMLElement>('.mj-tela') ?? [])].at(-1)?.focus({ preventScroll: true });
  }, [tela, camada, pergunta]);

  const config = <Config preferencias={preferencias} reduzido={reduzido} mudar={mudarPreferencias} voltar={() => (camada ? fecharCamada() : abertura())} />;

  let conteudo: ReactNode;
  switch (tela.tipo) {
    case 'abertura':
      conteudo = (
        <Abertura
          save={save}
          feito={historia.dias[hoje] !== undefined}
          hoje={hoje}
          descartou={descartou}
          continuar={() => save && retomar(save.ativa)}
          desafio={() => (historia.dias[hoje] ? verFolheto(historia.dias[hoje]) : jogar({ data: hoje }))}
          livre={() => setTela({ tipo: 'livre' })}
          folhetos={() => verFolhetos(hoje)}
          estatisticas={() => setTela({ tipo: 'estatisticas' })}
          config={() => setTela({ tipo: 'config' })}
          comoJogar={() => setTela({ tipo: 'comoJogar', pedido: null, de: tela })}
          sair={kit.sair}
        />
      );
      break;
    case 'livre':
      conteudo = (
        <JogoLivre
          tamanho={ultimoTamanho}
          mudar={(tamanho) => mudarPreferencias({ ...preferencias, ultimoTamanho: tamanho })}
          jogar={() => jogar({ tamanho: ultimoTamanho })}
          escolher={(formacao) => jogar({ formacao })}
          voltar={abertura}
        />
      );
      break;
    case 'folhetos':
      conteudo = (
        <MeusFolhetos
          historia={historia}
          tema={tema}
          hoje={hoje}
          mes={tela.mes}
          rolagem={rolagem}
          mudarMes={(mes) => setTela({ tipo: 'folhetos', mes })}
          abrir={verFolheto}
          jogar={(data) => perguntar({ tipo: 'dia', data })}
          voltar={abertura}
        />
      );
      break;
    case 'folheto':
      conteudo = <UmFolheto folheto={tela.folheto} tema={tema} voltar={() => setTela(tela.de)} />;
      break;
    case 'config':
      conteudo = config;
      break;
    case 'estatisticas':
      conteudo = <Estatisticas marcas={historia.marcas} tema={tema} voltar={abertura} />;
      break;
    case 'comoJogar':
      conteudo = <ComoJogar terminar={terminarAula} />;
      break;
    case 'preparando':
      conteudo = <Preparando erro={tela.erro} cancelar={() => setTela(tela.de)} tentar={() => preparar(tela.pedido, tela.de)} />;
      break;
    case 'pronto': {
      const { folheto } = tela;
      // A que acabou de sair só ainda está no save se o aparelho recusou o folheto: essa a pergunta protege.
      const pelaMetade = save?.livre?.id !== folheto.id && antesDeComecar(save, null) === 'perguntar';
      conteudo = (
        <FolhetoPronto
          folheto={folheto}
          tema={tema}
          reduzido={reduzido}
          definirVoltar={definirVoltar}
          voltar={abertura}
          pelaMetade={pelaMetade}
          proxima={() => (pelaMetade ? retomar('livre') : jogar({ tamanho: ultimoTamanho }))}
          folhetos={() => verFolhetos(folheto.data ?? hoje)}
        />
      );
      break;
    }
    case 'partida':
      conteudo = (
        <div hidden={camada !== null}>
          <Partida
            key={tela.vez}
            inicio={tela.estado}
            comecaPausada={tela.pausada}
            montar={tela.montar}
            hoje={hoje}
            preferencias={preferencias}
            reduzido={reduzido}
            coberta={camada !== null}
            salvar={(e) => tela.vez === vez.current && salvar(e)}
            definirVoltar={definirVoltar}
            acabou={acabou}
            sair={abertura}
            config={() => setCamada('config')}
            comoJogar={() => setCamada('comoJogar')}
          />
        </div>
      );
  }

  return (
    <div
      ref={raiz}
      className="mj"
      data-tema={tema}
      data-movimento={reduzido ? 'reduzido' : undefined}
      // Tocar fora dos botões não tira o foco de onde ele está.
      onMouseDown={(ev) => {
        if (!(ev.target as Element).closest('button')) ev.preventDefault();
      }}
    >
      <div inert={pergunta !== null} {...guarda}>
        {conteudo}
      </div>
      {camada === 'config' && config}
      {camada === 'comoJogar' && <ComoJogar terminar={terminarAula} />}
      {pergunta?.tipo === 'dia' && (
        <Folha key="dia" nome="dia" titulo={diaEMes(pergunta.data)} fechar={fecharPergunta}>
          <p>{medida(sorteioDoDia(pergunta.data).formacao.n / 2)}</p>
          <div className="mj-acoes">
            <BotaoLargo titulo="Jogar" principal aoTocar={() => jogar({ data: pergunta.data })} />
          </div>
        </Folha>
      )}
      {pergunta?.tipo === 'trocar' && (
        <Folha key="trocar" nome="trocar" titulo={FOLHA_TROCAR.titulo} fechar={fecharPergunta}>
          <div className="mj-acoes">
            {/* Quem insiste em Jogar tem o dedo embaixo: ali fica o que não apaga nada. */}
            <BotaoLargo titulo={FOLHA_TROCAR.trocar} aoTocar={() => comecar(pergunta.pedido)} />
            <BotaoLargo titulo={FOLHA_TROCAR.continuar} principal aoTocar={() => retomar(origemDe(pergunta.pedido))} />
          </div>
        </Folha>
      )}
      <p className="mj-deitado">Vire o celular em pé para jogar.</p>
    </div>
  );
}

export default comReact(Mahjong);
