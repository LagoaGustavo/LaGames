/**
 * Truco (docs/fase-5-truco.md; design docs/jogos/truco-design.md): só online, 4 celulares na mesma
 * roda e quem mais quiser assistindo. As regras rodam na sala (regras.ts); cada celular recebe a
 * sua visão (visao.ts) e escolhe a tela pela fase: a mesa de arrumar ([2]), a partida ([5] a [12])
 * ou o fim da partida e a revanche ([13]). Quando quem arruma encerra a partida, todos voltam para a
 * mesa de arrumar com o aviso "Ana encerrou a partida.".
 *
 * Aqui fica o que é do aparelho: as fontes, a cor da barra de status (o azulejo, 2.11), o "voltar"
 * do celular (4.20: fecha o que estiver aberto; sem nada aberto, abre o menu [17]), o menu, as
 * Regras desta mesa ([3]) e os avisos curtos (as recusas da sala, "Código copiado.").
 *
 * Etapa 9 ([14], [15], [19]): a faixa "Sem conexão. Tentando voltar…" (do `status` de `useSala`;
 * a partida trava a mão e os botões), os avisos de volta que a sala manda (o efêmero `voltou`, que
 * vira "Olha quem voltou: Duda!" na mesa), a tela acesa durante a partida, o aviso de quem passa a
 * arrumar a mesa quando o anfitrião cai ("Bia agora arruma a mesa.") e o da visão das mãos ligada
 * ou desligada.
 *
 * Etapa 10 ([16]): o canal efêmero dos arremessos e das carinhas (`enviarZoeira`, `ouvirZoeira`) e
 * a recusa dele em silêncio: o aviso que a sala manda quando corta um arremesso (o limite, um alvo
 * que levantou) não aparece e não desfaz a jogada otimista (`avisoQueImporta`).
 *
 * Etapa 11 ([18], 2.3, 5.6): as preferências deste celular (preferencias.ts) e a Config, aberta pelo
 * menu; a mesa de madeira troca a mesa, o verso e a lousa de uma vez (`.tc-mesa-madeira` aqui, na
 * raiz); o Som (o áudio destravado a cada toque, a sessão `playback` do iPhone, o "Sem arremessos" e
 * a vibração junto); a Carta rara salva já pede o pedaço dela ao abrir; e, ao começar, a mini-mesa
 * cresce até virar a mesa ([2]).
 *
 * Etapa 12 ([4], [19], 6): o Como jogar (abre sozinho uma vez, no primeiro lobby do aparelho, e pelo
 * menu; o que abriu sozinho fecha quando a partida começa); o Sair da sala (a ação de antes, como
 * tentativa, e `kit.sair`); a recusa "A mesa mudou." do reenvio que chegou tarde fica em silêncio
 * (`criarMemoriaDoReenvio`: a mesa já mostra o que valeu); e o foco que não cai no começo da página
 * quando o que estava focado some (`useFocoQueNaoSePerde`: vai para a mão, o meu lugar, o ⋮).
 */
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Efemero, Kit, Sala } from '../../core/jogo';
import { comReact, useSala } from '../../core/react';
import { liberarTela, manterTelaAcesa } from '../../core/telaAcesa';
import { avisoDeAnfitriao, avisoDoEvento, lerVolta, momentoDoEfeito } from './anuncios';
import { avisoQueImporta, type MensagemDaZoeira } from './arremessos';
import { MenuDaMesa } from './componentes/MenuDaMesa';
import { SemConexao } from './componentes/SemConexao';
import { carregarEstilo } from './componentes/manilhas/estilos';
import { criarFiltroDeToqueDuplo, criarMemoriaDoReenvio, semConexao as estaSemConexao } from './consultas';
import { Contexto, ContextoDoVoltar, useFocoQueNaoSePerde, useMidia, type ContextoDoTruco, type VoltaNaMesa } from './contexto';
import { crescerMesa } from './efeitos';
import { registrarFontes } from './fontes';
import logo from './logo-completo.svg';
import { ESTILO_PADRAO } from './manilhas/roteiro';
import { criarPreferencias, type Preferencias } from './preferencias';
import { armazenamentoDoAparelho, criarPrimeiraVez } from './primeiraVez';
import { definirModoDoSom, desligarSom, destravarSom } from './som';
import { ArrumandoAMesa } from './telas/ArrumandoAMesa';
import { ComoJogar } from './telas/ComoJogar';
import { Config } from './telas/Config';
import { FimDaPartida } from './telas/FimDaPartida';
import { Partida } from './telas/Partida';
import { RegrasDestaMesa } from './telas/RegrasDestaMesa';
import type { AcaoDoTruco, VisaoDoTruco } from './tipos';
import './truco.css';

/** O azulejo da parede: a cor da barra de status durante o jogo (design 2.11). */
const COR_DA_BARRA = '#0f3b33';
/** Quanto tempo um aviso curto fica na tela. */
const AVISO_MS = 3_500;
/** Quantos avisos de volta a mesa guarda (só os recentes importam: os velhos já foram anunciados ou pulados). */
const VOLTAS_GUARDADAS = 8;
/**
 * Uma ação sem nada da sala nesse prazo: o celular confere a conexão na hora (`conferirConexao`, ping
 * de 3 s). A conexão calada (meia-aberta: Wi-Fi → 4G, NAT vencido) cai em ~6 s, junto com a carta
 * otimista voltando para a mão, e não no próximo ping de 25 s (até ~35 s sem explicação).
 */
const ESPERA_PELA_SALA_MS = 3_000;
/**
 * O ajuste do relógio só chega à mesa quando muda isto ou mais: o pong de 25 s o mexe 1 ou 2 ms e
 * redesenhava a árvore inteira (os efeitos medem o ponto comum em dezenas de ms).
 */
const AJUSTE_QUE_IMPORTA_MS = 5;

/** As telas só redesenham quando o contexto muda (não a cada pong, que redesenha `TrucoNaSala`). */
const TelaDaMesa = memo(ArrumandoAMesa);
const TelaDaPartida = memo(Partida);
const TelaDoFim = memo(FimDaPartida);

/**
 * A tela acesa durante a partida ([14]; design 7.2): a tela que apaga derruba a conexão e, depois
 * da tolerância, para a mesa. O navegador solta a trava quando o app sai da tela: pede de novo ao
 * voltar e a cada toque. Fora da partida, a tela pode apagar.
 */
function useTelaAcesa(ligada: boolean) {
  useEffect(() => {
    if (!ligada) return;
    const reacender = () => {
      if (document.visibilityState === 'visible') void manterTelaAcesa();
    };
    reacender();
    document.addEventListener('visibilitychange', reacender);
    window.addEventListener('pointerup', reacender, true);
    return () => {
      document.removeEventListener('visibilitychange', reacender);
      window.removeEventListener('pointerup', reacender, true);
      liberarTela();
    };
  }, [ligada]);
}

function Truco({ kit }: { kit: Kit }) {
  useEffect(() => registrarFontes(), []);
  useEffect(() => kit.corDaBarra(COR_DA_BARRA), [kit]);
  // O Truco só existe em vários celulares (o manifesto só tem esse modo).
  if (!kit.sala) return <Recado texto="O Truco é jogado com vários celulares." sair={kit.sair} />;
  return <TrucoNaSala kit={kit} sala={kit.sala as Sala<VisaoDoTruco>} />;
}

/** Um aviso da sala (`EstadoDaSala.aviso`). */
type AvisoDaSala = { mensagem: string; em: number };

/**
 * O aviso da sala sem o que é só ruído: as recusas do canal efêmero ([16]) e a recusa do reenvio que
 * chegou tarde (`filtrar`). Elas ficam em silêncio, e o aviso que vale continua o de antes (a jogada
 * otimista, o toque firme e o toque duplo nem ficam sabendo).
 */
function useAvisoQueImporta(aviso: AvisoDaSala | null, filtrar: (antes: AvisoDaSala | null, novo: AvisoDaSala | null) => AvisoDaSala | null): AvisoDaSala | null {
  const [visto, setVisto] = useState(() => ({ da: aviso, util: filtrar(null, aviso) }));
  if (visto.da === aviso) return visto.util;
  const util = filtrar(visto.util, aviso);
  setVisto({ da: aviso, util });
  return util;
}

/**
 * Para onde vai o foco quando o que estava focado some (`useFocoQueNaoSePerde`): a mão (ou a primeira
 * carta da mão à vista, ou a área de quem assiste), o meu lugar na mesa de arrumar, o botão da fila,
 * e por último o ⋮.
 */
const ALVOS_DO_FOCO = [
  '.tc-mao-toque',
  '.tc-mao--a-vista .tc-vaga:not(:disabled)',
  '.tc-assistindo-toque',
  '.tc-mao--assistindo button:not(:disabled)',
  '.tc-mini-mesa-baixo button:not(:disabled)',
  '.tc-botao-fila',
  '.tc-botao-menu',
];
function alvoDoFoco(raiz: HTMLElement): HTMLElement | null {
  for (const seletor of ALVOS_DO_FOCO) {
    const el = raiz.querySelector<HTMLElement>(seletor);
    if (el) return el;
  }
  return null;
}

/**
 * As preferências deste celular (preferencias.ts), lidas uma vez ao abrir; o Som chega ao motor de
 * som e à vibração, e a Carta rara salva pede o pedaço dela (antes da 1ª abertura da mão).
 */
function usePreferencias(): [Preferencias, (parcial: Partial<Preferencias>) => void] {
  const [loja] = useState(() => criarPreferencias(armazenamentoDoAparelho()));
  const preferencias = useSyncExternalStore(loja.ouvir, loja.ler);
  const mudar = useCallback((parcial: Partial<Preferencias>) => void loja.mudar(parcial), [loja]);
  useEffect(() => definirModoDoSom(preferencias.som), [preferencias.som]);
  useEffect(() => {
    if (preferencias.manilhas !== ESTILO_PADRAO) void carregarEstilo(preferencias.manilhas);
  }, [preferencias.manilhas]);
  // Os navegadores só liberam áudio num gesto: todo toque destrava. Ao sair, a sessão do iPhone volta ao normal.
  useEffect(() => {
    const aoTocar = () => destravarSom();
    window.addEventListener('pointerup', aoTocar, true);
    window.addEventListener('keydown', aoTocar, true);
    return () => {
      window.removeEventListener('pointerup', aoTocar, true);
      window.removeEventListener('keydown', aoTocar, true);
      desligarSom();
    };
  }, []);
  return [preferencias, mudar];
}

function TrucoNaSala({ kit, sala }: { kit: Kit; sala: Sala<VisaoDoTruco> }) {
  const { status, jogadores, visao, fim, aviso: avisoDaSala, ajusteDoRelogio: ajusteMedido } = useSala(sala);
  const [ajusteDoRelogio, setAjusteDoRelogio] = useState(ajusteMedido);
  if (Math.abs(ajusteMedido - ajusteDoRelogio) >= AJUSTE_QUE_IMPORTA_MS) setAjusteDoRelogio(ajusteMedido);
  // A recusa do reenvio que chegou tarde ([7]: a carta voltou para a mão depois de 6 s, saiu de novo, e
  // a primeira valeu): a mesa já mostra o que aconteceu, o "A mesa mudou." seria só ruído.
  const [reenvio] = useState(criarMemoriaDoReenvio);
  const filtrarAviso = useCallback(
    (antes: AvisoDaSala | null, novo: AvisoDaSala | null) => {
      const seq = (sala.atual.visao as VisaoDoTruco | null)?.seq ?? -1;
      return novo !== null && reenvio.ehRecusaDoReenvio(novo, seq) ? antes : avisoQueImporta(antes, novo);
    },
    [sala, reenvio],
  );
  const aviso = useAvisoQueImporta(avisoDaSala, filtrarAviso);
  const telaPequena = useMidia('(max-width: 340px)');
  const reduzido = useMidia('(prefers-reduced-motion: reduce)');
  const [preferencias, mudarPreferencias] = usePreferencias();
  const [menu, setMenu] = useState(false);
  const [regras, setRegras] = useState(false);
  const [config, setConfig] = useState(false);
  // O Como jogar ([4]): aberto sozinho (o primeiro lobby do aparelho) ou pedido pelo menu.
  const [comoJogar, setComoJogar] = useState<'sozinho' | 'pedido' | null>(null);
  const [primeiraVez] = useState(() => criarPrimeiraVez(armazenamentoDoAparelho()));
  const [avisoLocal, setAvisoLocal] = useState<{ mensagem: string; em: number } | null>(null);

  // O "voltar" do celular: fecha a última coisa aberta; sem nada aberto, abre o menu. O que fica
  // `porBaixo` (o balão do pedido de lugar, que chega sozinho) só responde ao "voltar" quando nada
  // mais está aberto: com o menu aberto antes de o pedido chegar, o "voltar" fecha o menu.
  const abertos = useRef<(() => void)[]>([]);
  const registrarAberto = useCallback((fechar: () => void, porBaixo = false) => {
    abertos.current = porBaixo ? [fechar, ...abertos.current] : [...abertos.current, fechar];
    return () => {
      abertos.current = abertos.current.filter((f) => f !== fechar);
    };
  }, []);
  const aoVoltar = useCallback(() => {
    const ultimo = abertos.current.at(-1);
    if (ultimo) ultimo();
    else setMenu(true);
  }, []);
  // Uma captura só, do primeiro estado até sair: ligar e desligar a cada troca de tela mexeria no
  // histórico duas vezes seguidas, e o segundo "voltar" sairia do jogo. Com a sala encerrada, o
  // "voltar" volta a sair.
  const capturar = visao !== null && status !== 'encerrada';
  useEffect(() => {
    if (!capturar) return;
    return kit.aoVoltar(aoVoltar);
  }, [capturar, kit, aoVoltar]);

  // No teclado, Esc fecha a última coisa aberta (como o "voltar"; sem nada aberto, não faz nada).
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      const ultimo = evento.key === 'Escape' ? abertos.current.at(-1) : undefined;
      if (!ultimo) return;
      evento.preventDefault();
      ultimo();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);

  // O toque duplo não manda a mesma ação duas vezes antes de a sala responder (consultas.ts). A
  // recusa de um arremesso não conta como resposta.
  const [deveEnviar] = useState(criarFiltroDeToqueDuplo);
  const avisoQueValia = useRef(aviso);
  useLayoutEffect(() => {
    avisoQueValia.current = aviso;
  });
  // A ação sem resposta (`ESPERA_PELA_SALA_MS`): qualquer coisa da sala (um estado novo, uma recusa)
  // mostra que a conexão está viva.
  const semResposta = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    clearTimeout(semResposta.current);
  }, [visao, avisoDaSala]);
  useEffect(() => () => clearTimeout(semResposta.current), []);
  const enviar = useCallback(
    (acao: AcaoDoTruco) => {
      const avisoAgora = filtrarAviso(avisoQueValia.current, sala.atual.aviso);
      if (!deveEnviar(acao, sala.atual.visao, avisoAgora, Date.now())) return;
      reenvio.enviou(acao, Date.now());
      sala.enviar(acao);
      clearTimeout(semResposta.current);
      semResposta.current = setTimeout(() => sala.conferirConexao(), ESPERA_PELA_SALA_MS);
    },
    [sala, deveEnviar, filtrarAviso, reenvio],
  );
  // Sair da sala ([19]): a ação de antes vai direto (o toque duplo não a segura), e só depois a saída.
  const sair = useCallback(
    (antes: AcaoDoTruco | null) => {
      if (antes) sala.enviar(antes);
      kit.sair();
    },
    [sala, kit],
  );
  // Os arremessos e as carinhas ([16]): pelo canal efêmero, sem passar pelas regras.
  const enviarZoeira = useCallback((mensagem: MensagemDaZoeira) => sala.enviarEfemero(mensagem), [sala]);
  const ouvirZoeira = useCallback((ouvinte: (efemero: Efemero) => void) => sala.aoEfemero(ouvinte), [sala]);
  const avisar = useCallback((mensagem: string) => setAvisoLocal({ mensagem, em: Date.now() }), []);

  // Os avisos de volta da sala ("Olha quem voltou"): a mesa decide se anuncia (anuncios.ts). Cada
  // um ganha um número negativo, para a camada dos carimbos não confundir com os eventos.
  const [voltas, setVoltas] = useState<readonly VoltaNaMesa[]>([]);
  const proximaVolta = useRef(0);
  useEffect(
    () =>
      sala.aoEfemero((efemero) => {
        const volta = lerVolta(efemero);
        if (!volta) return;
        const n = --proximaVolta.current;
        setVoltas((antes) => [...antes.slice(1 - VOLTAS_GUARDADAS), { ...volta, n }]);
      }),
    [sala],
  );

  const semConexao = visao !== null && estaSemConexao(status);
  useTelaAcesa(visao?.fase === 'partida');
  const copiarCodigo = useCallback(() => {
    const copiado = () => avisar('Código copiado.');
    const falhou = () => avisar(`Não deu para copiar. O código é ${sala.codigo}.`);
    if (!navigator.clipboard) return falhou();
    navigator.clipboard.writeText(sala.codigo).then(copiado, falhou);
  }, [avisar, sala.codigo]);
  // "Ana encerrou a partida." (a mesa volta para a de arrumar e todo mundo fica sabendo por quê) e
  // "Ana desligou a visão das mãos para quem assiste.": quem chega muito depois, ou recarrega, não vê
  // o aviso de novo.
  const avisoDoUltimo = visao ? avisoDoEvento(visao, jogadores) : null;
  const avisouDoEvento = useRef<number | null>(null);
  useEffect(() => {
    if (!avisoDoUltimo || avisouDoEvento.current === avisoDoUltimo.n) return;
    avisouDoEvento.current = avisoDoUltimo.n;
    if (momentoDoEfeito(avisoDoUltimo.em, Date.now() + ajusteDoRelogio).tipo === 'pular') return;
    avisar(avisoDoUltimo.texto);
  }, [avisoDoUltimo, ajusteDoRelogio, avisar]);

  // "Bia agora arruma a mesa." ("Bia pode encerrar a partida.", na partida) assim que o papel passa.
  const visaoAntes = useRef<VisaoDoTruco | null>(null);
  useLayoutEffect(() => {
    if (!visao) return;
    const texto = avisoDeAnfitriao(visaoAntes.current, visao, jogadores);
    visaoAntes.current = visao;
    if (texto) avisar(texto);
  }, [visao, jogadores, avisar]);
  const abrirMenu = useCallback(() => setMenu(true), []);
  const abrirRegras = useCallback(() => setRegras(true), []);
  const abrirConfig = useCallback(() => setConfig(true), []);
  const abrirComoJogar = useCallback(() => setComoJogar('pedido'), []);
  const fecharComoJogar = useCallback(() => setComoJogar(null), []);
  const fecharMenu = useCallback(() => setMenu(false), []);
  const fecharRegras = useCallback(() => setRegras(false), []);
  const fecharConfig = useCallback(() => setConfig(false), []);

  // Ao começar ([2]), a mini-mesa cresce até virar a mesa: só na passagem da mesa de arrumar para a partida.
  const raiz = useRef<HTMLDivElement>(null);
  const fase = visao?.fase ?? null;
  // O Como jogar abre sozinho uma vez, no primeiro lobby do aparelho; o que abriu sozinho fecha quando a
  // partida começa (nunca no meio de uma mão sem ser pedido, [4]).
  useEffect(() => {
    if (fase === 'mesa' && primeiraVez.comoJogarSozinho()) setComoJogar('sozinho');
    else if (fase !== 'mesa') setComoJogar((aberto) => (aberto === 'sozinho' ? null : aberto));
  }, [fase, primeiraVez]);
  useFocoQueNaoSePerde(raiz, alvoDoFoco, visao !== null && status !== 'encerrada');
  const faseAntes = useRef(fase);
  useLayoutEffect(() => {
    if (faseAntes.current === 'mesa' && fase === 'partida') crescerMesa(raiz.current?.querySelector('.tc-tampo') ?? null, reduzido);
    faseAntes.current = fase;
  }, [fase, reduzido]);

  const contexto = useMemo<ContextoDoTruco | null>(
    () =>
      visao && {
        visao,
        jogadores,
        codigo: sala.codigo,
        enviar,
        abrirMenu,
        abrirRegras,
        abrirConfig,
        abrirComoJogar,
        sair,
        preferencias,
        mudarPreferencias,
        copiarCodigo,
        avisar,
        registrarAberto,
        telaPequena,
        aviso,
        ajusteDoRelogio,
        status,
        voltas,
        enviarZoeira,
        ouvirZoeira,
      },
    [
      visao,
      jogadores,
      sala.codigo,
      enviar,
      abrirMenu,
      abrirRegras,
      abrirConfig,
      abrirComoJogar,
      sair,
      preferencias,
      mudarPreferencias,
      copiarCodigo,
      avisar,
      registrarAberto,
      telaPequena,
      aviso,
      ajusteDoRelogio,
      status,
      voltas,
      enviarZoeira,
      ouvirZoeira,
    ],
  );

  if (status === 'encerrada') return <Recado texto={fim?.mensagem ?? 'A sala acabou.'} sair={kit.sair} />;
  if (!contexto) return <Recado texto={`Entrando na sala ${sala.codigo}…`} sair={kit.sair} carregando />;

  // O aviso mais novo: o da sala (uma ação recusada) ou o deste celular.
  const avisoNaTela = [aviso, avisoLocal].reduce<{ mensagem: string; em: number } | null>((a, b) => (b && (!a || b.em > a.em) ? b : a), null);

  return (
    <Contexto.Provider value={contexto}>
      <ContextoDoVoltar.Provider value={registrarAberto}>
        <div className={`tc tc-fundo-azulejo tc-jogo${preferencias.mesa === 'madeira' ? ' tc-mesa-madeira' : ''}`} ref={raiz}>
          {contexto.visao.fase === 'mesa' ? <TelaDaMesa /> : contexto.visao.fase === 'partida' ? <TelaDaPartida /> : <TelaDoFim />}
          {semConexao && <SemConexao />}
          {menu && <MenuDaMesa fechar={fecharMenu} />}
          {regras && <RegrasDestaMesa fechar={fecharRegras} />}
          {config && <Config fechar={fecharConfig} />}
          {comoJogar && <ComoJogar fechar={fecharComoJogar} />}
          {avisoNaTela && <AvisoCurto key={avisoNaTela.em} mensagem={avisoNaTela.mensagem} />}
        </div>
      </ContextoDoVoltar.Provider>
    </Contexto.Provider>
  );
}

/** Um aviso que some sozinho. */
function AvisoCurto({ mensagem }: { mensagem: string }) {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisivel(false), AVISO_MS);
    return () => clearTimeout(t);
  }, []);
  if (!visivel) return null;
  return (
    <p className="tc-aviso" role="alert">
      {mensagem}
    </p>
  );
}

/** Entrando na sala, a sala acabou ou o modo errado: o logo, o recado e a saída. */
function Recado({ texto, sair, carregando = false }: { texto: string; sair: () => void; carregando?: boolean }) {
  return (
    <div className="tc tc-fundo-azulejo tc-recado">
      <img src={logo} alt="Truco" className="tc-recado-logo" />
      <p role={carregando ? 'status' : 'alert'}>{texto}</p>
      <button type="button" className={carregando ? 'tc-link' : 'tc-botao tc-botao--principal'} onClick={sair}>
        {carregando ? 'Sair da sala' : 'Sair'}
      </button>
    </div>
  );
}

export default comReact(Truco);
