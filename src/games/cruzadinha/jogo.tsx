/**
 * Ciranda (docs/fase-9-cruzadinha.md): liga as telas, o que fica guardado, as preferências e o "voltar".
 *
 * - Uma tela de base (abertura, jogo livre, meus dias, dia pronto ou partida) e, por cima dela, uma pilha
 *   de telas que abrem de qualquer lugar (Config, Créditos, Licenças, Como jogar). A base continua montada.
 * - Antes de gravar, relê o que está guardado: outra aba pode ter mexido.
 * - O "voltar" do celular tem uma captura só, para tudo menos a abertura.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Kit } from '../../core/jogo';
import { comReact } from '../../core/react';
import { FolhaDaPergunta, type Pergunta } from './componentes/Comuns';
import { registrarFontes } from './fontes';
import { CHAVE_DO_HISTORICO, gravarHistorico, lerHistorico, registrar, type DiaFeito } from './historico';
import { gravarMemoria, lerMemoria } from './memoria';
import type { Letras } from './motor/acervo';
import { dataLocal, desafioDoDia } from './motor/desafio';
import { partidaLivre, type Memoria } from './motor/livre';
import { acervo, acervoDoDia, aquecer } from './palavras';
import { gravarPreferencias, lerPreferencias, movimentoReduzido, quantasCom, temaEfetivo, type Preferencias } from './preferencias';
import { guardar, iguais, lerGuardado, mexida, novaDoDia, novaLivre, tirar, type Guardado, type Partida as Estado, type Tipo } from './regras';
import { som } from './som';
import { Abertura } from './telas/Abertura';
import { ComoJogar } from './telas/ComoJogar';
import { Config } from './telas/Config';
import { Creditos, Licencas } from './telas/Creditos';
import { DiaPronto } from './telas/DiaPronto';
import { JogoLivre } from './telas/JogoLivre';
import { MeusDias } from './telas/MeusDias';
import { Partida } from './telas/Partida';
import { MUDOU_FORA, PARTIDA_DESCARTADA, PERDE_DIA, PERDE_LIVRE, TROCAR_LIVRE, diaEMes, resumo, trocarDia } from './textos';
import './cruzadinha.css';

type Pedido = { letras: Letras; quantas: number } | { data: string };
type Base = { tipo: 'abertura' | 'livre' | 'dias' } | { tipo: 'diaPronto'; data: string; dia: DiaFeito; de: 'abertura' | 'dias' } | { tipo: 'partida'; partida: Estado };
type Camada = { tipo: 'config' | 'creditos' | 'licencas' } | { tipo: 'como'; passo: number; depois: Pedido | null };

/** A cor do fundo de cada tema (a mesma de cruzadinha.css), para a barra do celular. */
const FUNDOS = { claro: '#fbf6f1', escuro: '#1a1220' };
const hojeAgora = () => dataLocal(new Date());
/** A abertura não responde logo que aparece: o segundo toque de um toque duplo cairia num botão dela. */
const ESPERA_DA_ABERTURA = 400;
const acaso = () => Math.floor(Math.random() * 2 ** 32);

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
const acompanharOdia = (avisar: () => void) => {
  const relogio = setInterval(avisar, 60_000);
  document.addEventListener('visibilitychange', avisar);
  return () => {
    clearInterval(relogio);
    document.removeEventListener('visibilitychange', avisar);
  };
};

/** Com o armazenamento bloqueado, apagar dá erro: o jogo continua. */
function apagar(kit: Kit): void {
  try {
    kit.save?.apagar();
  } catch {
    // Nada foi guardado mesmo.
  }
}

function lerAoAbrir(kit: Kit): { guardado: Guardado | null; descartou: boolean } {
  const lido = kit.save?.ler();
  const { guardado, descartou } = lerGuardado(lido?.dados ?? null);
  if (lido && !guardado) apagar(kit);
  else if (guardado && descartou) kit.save?.gravar(guardado, resumo(guardado));
  return { guardado, descartou };
}

function Ciranda({ kit }: { kit: Kit }) {
  /* --- Preferências: tema, barra do celular, movimento, som --- */
  const [preferencias, setPreferencias] = useState(lerPreferencias);
  const prefs = useRef(preferencias);
  const mudarPreferencias = useCallback((p: Preferencias) => {
    prefs.current = p;
    gravarPreferencias(p);
    som.ligar(p.som);
    som.ligarVibracao(p.vibracao);
    setPreferencias(p);
  }, []);
  const tema = temaEfetivo(preferencias, useMidia('(prefers-color-scheme: dark)'));
  const reduzido = movimentoReduzido(preferencias, useMidia('(prefers-reduced-motion: reduce)'));
  useEffect(() => kit.corDaBarra(FUNDOS[tema]), [tema, kit]);
  useEffect(() => {
    registrarFontes();
    som.ligar(prefs.current.som);
    som.ligarVibracao(prefs.current.vibracao);
    // A procura de palavras fica pronta enquanto a pessoa ainda olha a abertura.
    const relogio = setTimeout(aquecer, 400);
    // Os navegadores só liberam o áudio num toque.
    const destravar = () => som.destravar();
    const eventos = ['pointerdown', 'pointerup', 'keydown'] as const;
    for (const e of eventos) window.addEventListener(e, destravar, true);
    return () => {
      clearTimeout(relogio);
      for (const e of eventos) window.removeEventListener(e, destravar, true);
      som.desligar();
    };
  }, []);

  /* --- O que fica guardado --- */
  const [aoAbrir] = useState(() => lerAoAbrir(kit));
  const [aviso, setAviso] = useState(aoAbrir.descartou ? PARTIDA_DESCARTADA : null);
  const [guardado, setGuardado] = useState(aoAbrir.guardado);
  const [historico, setHistorico] = useState(lerHistorico);
  /** O que esta aba conhece: se o guardado estiver diferente, foi outra aba. */
  const naMemoria = useRef({ guardado: aoAbrir.guardado, historico });
  /** O tipo da partida em jogo nesta aba, até ela ficar pronta. */
  const jogando = useRef<Tipo | null>(null);
  /** O aparelho aceitou a última gravação? Se não, vale o que está na memória até fechar. */
  const aceitou = useRef({ guardado: true, historico: true });
  /** A memória do jogo livre só anda quando a partida nova recebe a primeira jogada. */
  const memoriaDaNova = useRef<{ id: string; memoria: Memoria } | null>(null);

  const [base, setBaseCrua] = useState<Base>({ tipo: 'abertura' });
  const [camadas, setCamadas] = useState<readonly Camada[]>([]);
  const [pergunta, setPergunta] = useState<Pergunta | null>(null);
  /** Quem tinha o foco ao abrir cada camada: ele volta para lá. */
  const focos = useRef<(Element | null)[]>([]);

  const setBase = useCallback((b: Base) => {
    setAviso(null);
    jogando.current = b.tipo === 'partida' ? b.partida.tipo : null;
    setPergunta(null);
    setCamadas([]);
    focos.current = [];
    setBaseCrua(b);
  }, []);

  const reler = useCallback(() => {
    if (aceitou.current.guardado) naMemoria.current.guardado = lerGuardado(kit.save?.ler()?.dados ?? null).guardado;
    setGuardado(naMemoria.current.guardado);
    return naMemoria.current.guardado;
  }, [kit]);
  /** Outra aba mexeu na partida em jogo aqui? Vale a guardada: esta aba volta para a abertura, que a oferece. */
  const mudouFora = useCallback((): boolean => {
    const tipo = jogando.current;
    const antes = tipo && naMemoria.current.guardado?.[tipo];
    const agora = reler();
    if (!tipo || iguais(antes ?? undefined, agora?.[tipo])) return false;
    setBase({ tipo: 'abertura' });
    setAviso(MUDOU_FORA);
    return true;
  }, [reler, setBase]);
  const aoMudar = useCallback(
    (p: Estado) => {
      if (mudouFora()) return;
      const nova = memoriaDaNova.current;
      if (nova?.id === p.id && mexida(p)) {
        gravarMemoria(nova.memoria);
        memoriaDaNova.current = null;
      }
      if (p.pronta) {
        jogando.current = null;
        const antes = aceitou.current.historico ? lerHistorico() : naMemoria.current.historico;
        const h = registrar(antes, p);
        if (h !== antes) aceitou.current.historico = gravarHistorico(h);
        naMemoria.current.historico = h;
        setHistorico(h);
      }
      const antes = naMemoria.current.guardado;
      const g = p.pronta ? tirar(antes, p) : guardar(antes, p);
      if (g !== antes) {
        if (g) kit.save?.gravar(g, resumo(g));
        else apagar(kit);
        aceitou.current.guardado = JSON.stringify(kit.save?.ler()?.dados ?? null) === JSON.stringify(g);
      }
      naMemoria.current.guardado = g;
      setGuardado(g);
      // Sem lugar para o histórico? Tirar a partida pode ter aberto espaço.
      if (p.pronta && !aceitou.current.historico) aceitou.current.historico = gravarHistorico(naMemoria.current.historico);
    },
    [kit, mudouFora],
  );
  // A Ciranda aberta também em outra aba: o que ela guardou aparece aqui.
  useEffect(() => {
    const aoGuardarFora = (e: StorageEvent) => {
      if ((e.key === null || e.key === CHAVE_DO_HISTORICO) && aceitou.current.historico) setHistorico((naMemoria.current.historico = lerHistorico()));
      if (e.key === null || e.key.startsWith('lagames:save:cruzadinha')) mudouFora();
    };
    const aoAparecer = () => void (document.visibilityState === 'visible' && mudouFora());
    window.addEventListener('storage', aoGuardarFora);
    document.addEventListener('visibilitychange', aoAparecer);
    return () => {
      window.removeEventListener('storage', aoGuardarFora);
      document.removeEventListener('visibilitychange', aoAparecer);
    };
  }, [mudouFora]);

  /* --- Telas --- */
  const hoje = useSyncExternalStore(acompanharOdia, hojeAgora);
  const [mes, setMes] = useState(() => hoje.slice(0, 7));
  const raiz = useRef<HTMLDivElement>(null);
  const abertura = useCallback(() => setBase({ tipo: 'abertura' }), [setBase]);
  const abrir = (c: Camada) => {
    focos.current.push(document.activeElement);
    setCamadas((antes) => [...antes, c]);
  };
  const fecharCamada = () => setCamadas((antes) => antes.slice(0, -1));

  const iniciar = (pedido: Pedido) => {
    if ('data' in pedido) return setBase({ tipo: 'partida', partida: novaDoDia(desafioDoDia(acervoDoDia(pedido.data), pedido.data), `dia:${pedido.data}`) });
    const livre = partidaLivre(acervo(), pedido.letras, pedido.quantas, acaso(), lerMemoria());
    const partida = novaLivre(livre, `livre:${Date.now().toString(36)}${acaso().toString(36)}`);
    memoriaDaNova.current = { id: partida.id, memoria: livre.memoria };
    setBase({ tipo: 'partida', partida });
  };
  const comecar = (pedido: Pedido) => {
    setPergunta(null);
    if (prefs.current.veterano) iniciar(pedido);
    else abrir({ tipo: 'como', passo: 0, depois: pedido });
  };
  const continuar = (tipo: 'livre' | 'dia') => {
    const partida = reler()?.[tipo];
    if (partida) setBase({ tipo: 'partida', partida });
    else setPergunta(null); // outra aba terminou
  };
  const jogarLivre = (pedido: { letras: Letras; quantas: number }) => {
    if (!reler()?.livre) return comecar(pedido);
    setPergunta({
      titulo: TROCAR_LIVRE,
      detalhe: PERDE_LIVRE,
      opcoes: [
        { texto: 'Começar uma nova', fazer: () => comecar(pedido) },
        { texto: 'Continuar a guardada', fazer: () => continuar('livre') },
      ],
    });
  };
  const jogarDia = (data: string) => {
    const outro = reler()?.dia;
    if (outro?.data === data) return continuar('dia');
    if (!outro) return comecar({ data });
    setPergunta({
      titulo: trocarDia(outro.data!, hoje),
      detalhe: PERDE_DIA,
      opcoes: [
        { texto: `Continuar o de ${outro.data === hoje ? 'hoje' : diaEMes(outro.data!)}`, fazer: () => continuar('dia') },
        { texto: 'Trocar', fazer: () => comecar({ data }) },
      ],
    });
  };
  const abrirDia = (data: string, de: 'abertura' | 'dias') => {
    const dia = historico.dias[data];
    if (dia) setBase({ tipo: 'diaPronto', data, dia, de });
    else jogarDia(data);
  };
  const terminarAula = (depois: Pedido | null) => {
    if (!prefs.current.veterano) mudarPreferencias({ ...prefs.current, veterano: true });
    if (depois) iniciar(depois);
    else fecharCamada();
  };

  /* --- "Voltar" do celular --- */
  const voltarDaPartida = useRef<(() => void) | null>(null);
  const definirVoltar = useCallback((f: (() => void) | null) => void (voltarDaPartida.current = f), []);
  const voltarDaCamada = () => {
    const c = camadas[camadas.length - 1];
    if (c.tipo === 'como' && c.passo > 0) setCamadas([...camadas.slice(0, -1), { ...c, passo: c.passo - 1 }]);
    else fecharCamada();
  };
  const voltarDaBase = () => {
    if (base.tipo === 'partida') return (voltarDaPartida.current ?? abertura)();
    if (base.tipo === 'diaPronto') return setBase({ tipo: base.de });
    abertura();
  };
  const aoVoltar = useRef<() => void>(() => undefined);
  useLayoutEffect(() => {
    aoVoltar.current = () => (pergunta ? setPergunta(null) : camadas.length ? voltarDaCamada() : voltarDaBase());
  });
  const foraDaAbertura = base.tipo !== 'abertura' || camadas.length > 0 || pergunta !== null;
  useEffect(() => {
    if (foraDaAbertura) return kit.aoVoltar(() => aoVoltar.current());
  }, [foraDaAbertura, kit]);
  // Esc faz o mesmo que a seta. As folhas e a mesa tratam o seu antes.
  useEffect(() => {
    const teclar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.repeat || !foraDaAbertura) return;
      // Espera os outros ouvintes: uma folha ou a mesa pode querer esta tecla.
      setTimeout(() => void (e.defaultPrevented || aoVoltar.current()));
    };
    window.addEventListener('keydown', teclar);
    return () => window.removeEventListener('keydown', teclar);
  }, [foraDaAbertura]);

  /* --- O foco: o título de cada tela que abre; ao fechar uma camada, quem a abriu --- */
  const visto = useRef({ base, quantas: 0 });
  const abreEm = useRef(0);
  useEffect(() => {
    const { base: antes, quantas } = visto.current;
    visto.current = { base, quantas: camadas.length };
    if (antes === base && quantas === camadas.length) return;
    abreEm.current = performance.now() + ESPERA_DA_ABERTURA;
    const quem = antes === base && camadas.length < quantas ? (focos.current.pop() as HTMLElement | null) : null;
    if (quem?.isConnected && quem !== document.body) return quem.focus({ preventScroll: true });
    const telas = raiz.current?.querySelectorAll<HTMLElement>('.cz-tela:not([hidden])');
    telas?.[telas.length - 1]?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [base, camadas]);

  let conteudo: ReactNode;
  switch (base.tipo) {
    case 'abertura':
      conteudo = (
        <Abertura
          guardado={guardado}
          historico={historico}
          hoje={hoje}
          aviso={aviso}
          continuar={() => guardado && continuar(guardado.ativa)}
          desafio={() => abrirDia(hoje, 'abertura')}
          livre={() => setBase({ tipo: 'livre' })}
          dias={() => {
            setMes(hoje.slice(0, 7)); // o mês pode ter virado com o jogo aberto
            setBase({ tipo: 'dias' });
          }}
          config={() => abrir({ tipo: 'config' })}
          comoJogar={() => abrir({ tipo: 'como', passo: 0, depois: null })}
          sair={kit.sair}
        />
      );
      break;
    case 'livre':
      conteudo = (
        <JogoLivre
          letras={preferencias.letras}
          quantas={preferencias.quantas}
          guardada={guardado?.livre ?? null}
          escolher={(letras, quantas) => mudarPreferencias({ ...prefs.current, letras, quantas })}
          continuar={() => continuar('livre')}
          jogar={() => jogarLivre({ letras: preferencias.letras, quantas: quantasCom(preferencias.letras, preferencias.quantas) })}
          voltar={voltarDaBase}
        />
      );
      break;
    case 'dias':
      conteudo = <MeusDias historico={historico} hoje={hoje} mes={mes} comecado={guardado?.dia?.data ?? null} mudarMes={setMes} abrir={(data) => abrirDia(data, 'dias')} voltar={voltarDaBase} />;
      break;
    case 'diaPronto':
      conteudo = <DiaPronto data={base.data} dia={base.dia} refeita={guardado?.dia?.data === base.data ? guardado.dia : null} jogar={() => jogarDia(base.data)} voltar={voltarDaBase} />;
      break;
    case 'partida':
      conteudo = (
        <Partida
          key={base.partida.id}
          inicio={base.partida}
          reduzido={reduzido}
          coberta={camadas.length > 0}
          aoMudar={aoMudar}
          definirVoltar={definirVoltar}
          sair={abertura}
          config={() => abrir({ tipo: 'config' })}
          comoJogar={() => abrir({ tipo: 'como', passo: 0, depois: null })}
          proxima={({ letras, quantas }) => jogarLivre({ letras, quantas })}
          livre={() => setBase({ tipo: 'livre' })}
        />
      );
  }

  const desenhar = (c: Camada): ReactNode => {
    switch (c.tipo) {
      case 'config':
        return <Config preferencias={preferencias} reduzido={reduzido} mudar={mudarPreferencias} creditos={() => abrir({ tipo: 'creditos' })} voltar={voltarDaCamada} />;
      case 'creditos':
        return <Creditos lerLicencas={() => abrir({ tipo: 'licencas' })} voltar={voltarDaCamada} />;
      case 'licencas':
        return <Licencas voltar={voltarDaCamada} />;
      case 'como':
        return (
          <ComoJogar
            passo={c.passo}
            antesDeJogar={c.depois !== null}
            mudarPasso={(passo) => setCamadas([...camadas.slice(0, -1), { ...c, passo }])}
            voltar={voltarDaCamada}
            terminar={() => terminarAula(c.depois)}
          />
        );
    }
  };

  return (
    <div ref={raiz} className="cz" data-tema={tema} data-movimento={reduzido ? 'reduzido' : undefined}>
      <div
        className="cz-tela"
        hidden={camadas.length > 0}
        inert={pergunta !== null}
        onClickCapture={(e) => {
          // detail 0: teclado ou leitor de tela.
          if (base.tipo === 'abertura' && e.detail > 0 && performance.now() < abreEm.current) e.stopPropagation();
        }}
      >
        {conteudo}
      </div>
      {camadas.map((c, i) => (
        <div key={i} className="cz-tela" hidden={i < camadas.length - 1}>
          {desenhar(c)}
        </div>
      ))}
      {pergunta && <FolhaDaPergunta pergunta={pergunta} cancelar={() => setPergunta(null)} />}
    </div>
  );
}

export default comReact(Ciranda);
