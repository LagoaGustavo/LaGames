/**
 * [5] A partida, em pé (design [5]–[7], [9]–[12], [14]).
 *
 * As regras rodam numa partida local; cada mudança é salva fora do toque (um save por tarefa).
 * Seleção no `pointerdown`; tecla ao soltar. Os dois jeitos de jogar convivem: casa e depois
 * tecla, ou o pincel (segurar a tecla, ou tecla sem casa selecionada, 12.9) e depois as casas.
 * Pausa pelo ‖, pelo "voltar", pelo Esc e sozinha ao sair da tela; a capa cobre o tabuleiro.
 * Tela acesa durante a partida; solta na pausa e no fim.
 * A Dica abre a folha de ajuda ([8]) no lugar das ferramentas e do teclado.
 * Cada jogada passa pelo roteiro (roteiro.ts): sons, uma vibração e as animações (efeitos.ts).
 * A última jogada abre "Folha concluída" (5.4): um toque pula para o fim.
 * Leitor de tela (design 6): grade ARIA no tabuleiro e uma região `aria-live` escondida que fala
 * cada jogada, os avisos, a dica e a vitória (anuncios.ts). Quando o que tinha o foco some
 * (pausa, folha de ajuda, faixa de [10]), o foco vai para o lugar novo.
 * Avisos de primeira vez ([2]): um por vez na linha de recado, uma vez na vida do aparelho;
 * somem no próximo toque. Depois da primeira vez, o leitor de tela continua ouvindo.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { anuncioDaJogada } from '../anuncios';
import { flushSync } from 'react-dom';
import type { Kit } from '../../../core/jogo';
import { criarPartidaLocal } from '../../../core/partida-local';
import { usePartidaLocal } from '../../../core/react';
import { Confirmacao, type PedidoDeConfirmacao } from '../componentes/Confirmacao';
import { Cronometro } from '../componentes/Cronometro';
import { Ferramentas } from '../componentes/Ferramentas';
import { FolhaDeAjuda } from '../componentes/FolhaDeAjuda';
import { Icone, Pontos } from '../componentes/Icone';
import { Tabuleiro } from '../componentes/Tabuleiro';
import { Teclado } from '../componentes/Teclado';
import { Vitoria } from '../componentes/Vitoria';
import { alvoNativo, focoPerdido, focoSumiu } from '../foco';
import { TEXTO_DA_GRADE_CHEIA, conflitos, esgotados, estadosVisuais, gradeCheiaComErro, nomeDoNivel, temAjuda, type DestaqueDaDica } from '../consultas';
import { clarao, fantasmas, onda, ondaFinal, pulso, terminarFinal, type Fantasma } from '../efeitos';
import type { Estatisticas } from '../estatisticas';
import { chaveDaDica, proximaDica, type Dica } from '../motor/dicas';
import { bit, lerGrade } from '../motor/geometria';
import type { Nivel } from '../motor/tecnicas';
import type { AvisoDePrimeiraVez, Preferencias } from '../preferencias';
import {
  lembrarDica,
  notasDe,
  numerosErrados,
  pistaEm,
  pontoCerto,
  regrasDoSudoku,
  valorDe,
  valoresDe,
  type AcaoDoSudoku,
  type EspacoSalvo,
  type EstadoDoSudoku,
} from '../regras';
import { ondaFinal as casasDaOndaFinal, roteiroDaJogada, type Roteiro } from '../roteiro';
import { tocar, vibrar } from '../som';
import { textoDaAnotacao, textoDoVerificar, textoDoVoltar, textosDaDica } from '../textos';
import { liberarTela, manterTelaAcesa } from '../telaAcesa';

export const CLASSE_DO_NIVEL: Record<Nivel, string> = {
  1: 'sd-nivel-facil',
  2: 'sd-nivel-medio',
  3: 'sd-nivel-dificil',
  4: 'sd-nivel-especialista',
  5: 'sd-nivel-mestre',
};

/** A mesma tecla na mesma casa antes disto é um dedo que "quicou" (design [5]). */
const QUIQUE_MS = 250;
const RECADO_MS = 2500;
/** Até quando um toque pula a celebração final (5.4), completa e reduzida. */
const FINAL_PULAVEL_MS = { completo: 1500, reduzido: 800 };
/** Quando o cartão termina de aparecer; os botões esperam mais 300 ms. */
const FINAL_CARTAO_MS = { completo: 1760, reduzido: 1000 };
const ESPERA_DOS_BOTOES_MS = 300;
/** Foco do número ligado (5.7). */
const VIBRA_FOCO = 12;

/** Os avisos de primeira vez ([2] e [5]). */
export const TEXTO_DO_AVISO: Record<AvisoDePrimeiraVez, string> = {
  segurar: 'Segure um número para ver onde ele pode ir.',
  anotacoes: 'As anotações somem sozinhas quando você coloca o número.',
  esgotou: 'Os 9 já estão no tabuleiro: a tecla descansa. Para mudar um de lugar, apague um deles.',
  impresso: 'Esse número veio impresso.',
};
/** O aviso de "segure um número" vem depois desta jogada. */
const JOGADAS_ANTES_DO_SEGURAR = 5;

/** "Folha concluída": de onde a luz parte e em que fase está. */
interface Final {
  origem: number;
  em: number;
  fase: 'animando' | 'pulado' | 'feito';
  puladoEm?: number;
}

/** A dica que o jogador está vendo, e o tabuleiro de quando ela apareceu. */
interface DicaNaTela {
  dica: Dica;
  degrau: 1 | 2 | 3;
  celulas: readonly number[];
}

interface Props {
  kit: Kit;
  inicio: EspacoSalvo;
  preferencias: Preferencias;
  /** Guarda a partida (o jogo decide: no save, ou tira dele se acabou). */
  salvar: (espaco: EspacoSalvo) => void;
  /** O que o "voltar" do celular faz nesta tela (null: o padrão do jogo). */
  definirVoltar: (f: (() => void) | null) => void;
  novaPartida: (nivel: Nivel) => void;
  escolherNivel: () => void;
  voltarAoInicio: () => void;
  /** Para a linha do recorde no cartão da vitória. */
  estatisticas: Estatisticas;
  /** A Config está aberta por cima (da pausa): o "Na hora" só marca ao fechar ([9]). */
  configAberta: boolean;
  abrirConfig: () => void;
  abrirComoJogar: () => void;
  /** Movimento reduzido (sistema ou Config): tudo esmaece, nada se espalha. */
  reduzido: boolean;
  /** Guarda que o aviso de primeira vez já apareceu. */
  marcarAviso: (aviso: AvisoDePrimeiraVez) => void;
  /** Config ou Como jogar por cima (a partida fica escondida): ao fechar, o foco volta. */
  coberta?: boolean;
}

export function Partida({
  kit,
  inicio,
  preferencias,
  salvar,
  definirVoltar,
  novaPartida,
  escolherNivel,
  voltarAoInicio,
  estatisticas,
  configAberta,
  abrirConfig,
  abrirComoJogar,
  reduzido,
  marcarAviso,
  coberta = false,
}: Props) {
  /* --- Partida e save --- */
  const lapisSalvo = useRef(inicio.tela.lapis);
  // Os passos que já tiveram dica e o degrau de cada um: o mesmo passo volta ao mesmo degrau.
  const vistas = useRef(inicio.tela.dicas);
  const pendente = useRef<ReturnType<typeof setTimeout> | null>(null);
  const agendarRef = useRef<() => void>(() => undefined);
  const [partida] = useState(() =>
    criarPartidaLocal(regrasDoSudoku, { retomar: inicio.estado, aoMudar: () => agendarRef.current() }),
  );
  const { estado, aviso } = usePartidaLocal(partida);

  const gravarAgora = useCallback(() => {
    if (pendente.current !== null) clearTimeout(pendente.current);
    pendente.current = null;
    salvar({ estado: partida.atual.estado, tela: { lapis: lapisSalvo.current, dicas: vistas.current } });
  }, [partida, salvar]);
  // Fora do toque: várias mudanças seguidas viram um save só.
  const agendar = useCallback(() => {
    if (pendente.current === null) pendente.current = setTimeout(gravarAgora, 0);
  }, [gravarAgora]);
  useLayoutEffect(() => {
    agendarRef.current = agendar;
  }, [agendar]);
  useEffect(
    () => () => {
      if (pendente.current !== null) gravarAgora();
    },
    [gravarAgora],
  );

  const enviar = useCallback((acao: AcaoDoSudoku) => partida.enviar(acao), [partida]);

  /* --- Estado da tela --- */
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [lapis, setLapis] = useState(inicio.tela.lapis);
  const [pincel, setPincel] = useState<number | null>(null);
  const [pausa, setPausa] = useState(false);
  const [confirmar, setConfirmar] = useState<PedidoDeConfirmacao | null>(null);
  // O recado da linha de [5]; o balão (aviso de primeira vez) fica até o próximo toque.
  const [recado, setRecado] = useState<{ texto: string; em: number; balao?: true } | null>(null);
  // O que o leitor de tela fala (a chave refaz o nó: a mesma frase é falada de novo).
  const [fala, setFala] = useState<{ texto: string; n: number } | null>(null);
  const [folha, setFolha] = useState<null | 'fechada' | 'dica'>(null);
  const [dica, setDica] = useState<DicaNaTela | null>(null);
  const ultimaTecla = useRef({ digito: 0, celula: -1, em: 0 });
  // [10]: as células da grade cheia em que o jogador fechou a faixa (Ok ou tocou numa casa).
  const [faixaFechadaEm, setFaixaFechadaEm] = useState<readonly number[] | null>(null);
  const fim = estado.fim;
  const faixaCheia = gradeCheiaComErro(estado) && faixaFechadaEm !== estado.celulas && !pausa;

  const falar = useCallback((texto: string) => setFala((f) => ({ texto, n: (f?.n ?? 0) + 1 })), []);
  const mostrar = useCallback(
    (texto: string) => {
      setRecado({ texto, em: performance.now() });
      falar(texto);
    },
    [falar],
  );
  useEffect(() => {
    if (aviso) mostrar(aviso.mensagem);
  }, [aviso, mostrar]);
  useEffect(() => {
    if (!recado || recado.balao) return;
    const t = setTimeout(() => setRecado(null), RECADO_MS);
    return () => clearTimeout(t);
  }, [recado]);
  // O balão some no próximo toque (antes de o toque agir: ele pode trazer outro recado).
  useEffect(() => {
    if (!recado?.balao) return;
    const sumir = () => setRecado((r) => (r?.balao ? null : r));
    window.addEventListener('pointerdown', sumir, true);
    window.addEventListener('keydown', sumir, true);
    return () => {
      window.removeEventListener('pointerdown', sumir, true);
      window.removeEventListener('keydown', sumir, true);
    };
  }, [recado]);

  // Os avisos já vistos (também os desta partida, antes de as preferências voltarem).
  const avisosVistos = useRef(new Set(preferencias.avisos));
  /** O aviso de primeira vez, se ainda não apareceu (só na tela: quem chama decide o que falar). */
  function balao(qual: AvisoDePrimeiraVez): boolean {
    if (avisosVistos.current.has(qual) || preferencias.avisos.includes(qual)) return false;
    avisosVistos.current.add(qual);
    marcarAviso(qual);
    setRecado({ texto: TEXTO_DO_AVISO[qual], em: performance.now(), balao: true });
    return true;
  }

  /* --- Começo, pausa e fim --- */
  useEffect(() => {
    // Retomada (o save volta pausado): quem tocou "Continuar" quer jogar.
    const e = partida.atual.estado;
    // Folha nova (não a retomada): o som de quando o tabuleiro aparece.
    if (!e.desfazer.length && !e.refazer.length && e.tempo.acumulado < 1000 && !e.fim) tocar('folhaNova');
    if (e.tempo.desde === null && !e.fim) partida.enviar({ tipo: 'continuar' });
    void manterTelaAcesa();
    return () => liberarTela();
  }, [partida]);

  // "Na hora" deixa a partida "com ajudas" (design [9]): ao começar e ao fechar a Config com
  // "Na hora" ainda escolhido (não a cada toque na opção).
  useEffect(() => {
    if (configAberta) return;
    if (preferencias.erros === 'naHora' && !partida.atual.estado.ajudas.errosNaHora && !partida.atual.estado.fim) {
      partida.enviar({ tipo: 'marcarAjuda', errosNaHora: true });
    }
  }, [partida, preferencias.erros, configAberta]);

  // [10] A faixa apareceu para uma grade nova (não ao voltar da pausa): avisa uma vez e, no
  // modo Nunca, mostra as repetições, que ficam à vista até serem resolvidas.
  const avisadaEm = useRef<readonly number[] | null>(null);
  const gradeDaFaixa = faixaCheia ? estado.celulas : null;
  useEffect(() => {
    if (!gradeDaFaixa || avisadaEm.current === gradeDaFaixa) return;
    avisadaEm.current = gradeDaFaixa;
    const e = partida.atual.estado;
    if (preferencias.erros === 'nunca' && [...conflitos(e)].some((i) => !e.revelados.includes(i))) {
      partida.enviar({ tipo: 'revelarConflitos' });
    }
  }, [gradeDaFaixa, partida, preferencias.erros]);

  useEffect(() => {
    if (!fim) {
      setFinal(null);
      setTintaFinal(false);
      return;
    }
    liberarTela();
    setPincel(null);
    setSelecionada(null);
    setPausa(false);
    setConfirmar(null);
    setFolha(null);
    setDica(null);
  }, [fim]);

  const abrirPausa = useCallback(() => {
    if (partida.atual.estado.fim) return;
    setPincel(null);
    setConfirmar(null);
    setFolha(null);
    partida.enviar({ tipo: 'pausar' });
    setPausa(true);
    falar('Partida pausada.');
    liberarTela(); // na pausa a tela pode apagar
  }, [partida, falar]);

  const continuar = useCallback(() => {
    partida.enviar({ tipo: 'continuar' });
    setPausa(false);
    void manterTelaAcesa();
  }, [partida]);

  // O mais recente, para os eventos (voltar, visibilidade, teclado) lerem na hora.
  // A casa que recebe o Tab na grade: a selecionada, ou a última que foi.
  const [ativa, setAtiva] = useState(0);
  if (selecionada !== null && selecionada !== ativa) setAtiva(selecionada);
  const vivo = useRef({ selecionada, lapis, pincel, pausa, confirmar, fim, faixaCheia, folha, dica, ativa });
  useLayoutEffect(() => {
    vivo.current = { selecionada, lapis, pincel, pausa, confirmar, fim, faixaCheia, folha, dica, ativa };
  });
  const fecharFaixa = useCallback(() => setFaixaFechadaEm(partida.atual.estado.celulas), [partida]);

  // "Voltar" do celular: fecha a camada de cima (diálogo, folha de ajuda, faixa de [10], pincel);
  // sem nada aberto, pausa; na pausa, sai (salvo).
  // (A captura é do jogo, que dura entre as telas; a partida só diz o que fazer.)
  useEffect(() => {
    definirVoltar(() => {
      const v = vivo.current;
      if (v.confirmar) setConfirmar(null);
      else if (v.fim) voltarAoInicio();
      else if (v.pausa) kit.sair();
      else if (v.folha) setFolha(null);
      else if (v.faixaCheia) fecharFaixa();
      else if (v.pincel !== null) setPincel(null);
      else abrirPausa();
    });
    return () => definirVoltar(null);
  }, [kit, abrirPausa, voltarAoInicio, definirVoltar, fecharFaixa]);

  // Saiu da tela (ligação, bolso): salva e pausa na hora, com o tabuleiro coberto.
  useEffect(() => {
    const aoMudar = () => {
      const v = vivo.current;
      if (document.visibilityState === 'hidden') {
        // Síncrono: a capa precisa estar no DOM antes da foto do seletor de apps.
        if (!v.fim && !v.pausa) flushSync(abrirPausa);
        gravarAgora();
      } else if (!v.fim && !v.pausa) void manterTelaAcesa();
    };
    // O navegador solta a tela acesa ao sair da tela: cada toque pede de novo.
    const reacender = () => {
      const v = vivo.current;
      if (!v.fim && !v.pausa && document.visibilityState === 'visible') void manterTelaAcesa();
    };
    document.addEventListener('visibilitychange', aoMudar);
    window.addEventListener('pagehide', gravarAgora);
    window.addEventListener('pointerup', reacender, true);
    return () => {
      document.removeEventListener('visibilitychange', aoMudar);
      window.removeEventListener('pagehide', gravarAgora);
      window.removeEventListener('pointerup', reacender, true);
    };
  }, [abrirPausa, gravarAgora]);

  /* --- Jogadas --- */
  const esgotado = (e: EstadoDoSudoku, d: number) => esgotados(e).includes(d);

  /** Põe (ou anota) o dígito na casa, conferindo antes o que a regra recusaria. Mexeu? */
  function jogar(celula: number, digito: number, anotar: boolean): boolean {
    const e = partida.atual.estado;
    // Pista e número esgotado: nada muda. Na tela, só na primeira vez (com o pincel, a faixa
    // já diz o porquê); o leitor de tela ouve sempre.
    if (pistaEm(e, celula)) {
      tocar('bloqueado');
      if (vivo.current.pincel === null) balao('impresso');
      falar(TEXTO_DO_AVISO.impresso);
      return false;
    }
    if (esgotado(e, digito)) {
      bloqueadoEsgotado(digito);
      return false;
    }
    if (anotar && valorDe(e.celulas[celula])) {
      tocar('bloqueado');
      if (vivo.current.pincel === null) mostrar('Apague o número para anotar.');
      else falar('Apague o número para anotar.');
      return false;
    }
    // Número ou anotação: um dedo que quica não desfaz o que acabou de fazer.
    const agora = performance.now();
    const u = ultimaTecla.current;
    if (u.digito === digito && u.celula === celula && agora - u.em < QUIQUE_MS) return false;
    ultimaTecla.current = { digito, celula, em: agora };
    jogada(anotar ? { tipo: 'anotar', celula, digito } : { tipo: 'numero', celula, digito });
    return true;
  }

  /** Tecla esgotada: nada muda; o aviso de [2] na primeira vez. */
  function bloqueadoEsgotado(digito: number) {
    tocar('bloqueado');
    const texto = `Os ${digito} estão no tabuleiro.`;
    if (vivo.current.pincel === null && balao('esgotou')) falar(`${texto} ${TEXTO_DO_AVISO.esgotou}`);
    else falar(texto);
  }

  /* --- O roteiro de cada jogada (5.1): sons, uma vibração, animações --- */
  const areaRef = useRef<HTMLDivElement>(null);
  const camadaRef = useRef<HTMLDivElement>(null);
  const efeitosPendentes = useRef<Roteiro | null>(null);
  const [final, setFinal] = useState<Final | null>(null);
  // A vibração do sino final (620 ms): quem sai antes não sente o celular vibrar fora do jogo.
  const vibracaoAgendada = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(vibracaoAgendada.current), []);

  /** Aplica a ação e toca o roteiro dela. O que precisa do tabuleiro novo espera o desenho. */
  function jogada(acao: AcaoDoSudoku): void {
    const antes = partida.atual.estado;
    enviar(acao);
    const depois = partida.atual.estado;
    if (depois === antes) return;
    const r = roteiroDaJogada(antes, depois, acao, preferencias.erros);
    for (const som of r.sons) tocar(som.nome, { emMs: som.emMs, digito: som.digito, degrau: som.degrau });
    if (r.vibracao) {
      const { padrao, emMs } = r.vibracao;
      if (emMs) vibracaoAgendada.current = setTimeout(() => vibrar(padrao), emMs);
      else vibrar(padrao);
    }
    const area = areaRef.current;
    const camada = camadaRef.current;
    if (area && camada) {
      // Ainda com o tabuleiro de antes: copia o que vai sumir.
      const lista: Fantasma[] = r.notasSairam.map((celula) => ({
        celula,
        tipo: 'notas',
        mascara: notasDe(antes.celulas[celula]) & ~notasDe(depois.celulas[celula]),
      }));
      if (r.numeroSaiu !== null) lista.push({ celula: r.numeroSaiu, tipo: 'numero' });
      fantasmas(area, camada, lista, reduzido);
      if (r.clarao !== null) clarao(area, r.clarao);
    }
    efeitosPendentes.current = r;
    if (r.final) setFinal({ origem: r.origem ?? 40, em: performance.now(), fase: 'animando' });

    // O que o leitor de tela ouve, com o aviso de primeira vez que a jogada trouxer.
    const frases = [anuncioDaJogada(antes, depois, acao, r, preferencias.erros)];
    if (!depois.fim) {
      const qual = avisoDaJogada(antes, depois, acao, r);
      if (qual && balao(qual)) frases.push(TEXTO_DO_AVISO[qual]);
    }
    const texto = frases.filter(Boolean).join(' ');
    if (texto) falar(texto);
  }

  /** O aviso de primeira vez que esta jogada pede, se algum ([2]). */
  function avisoDaJogada(antes: EstadoDoSudoku, depois: EstadoDoSudoku, acao: AcaoDoSudoku, r: Roteiro): AvisoDePrimeiraVez | null {
    if (acao.tipo === 'anotar' && notasDe(depois.celulas[acao.celula]) & bit(acao.digito)) return 'anotacoes';
    // Jogada com conflito (ou erro à vista): o aviso dela vem antes de qualquer balão.
    if ((acao.tipo !== 'numero' && acao.tipo !== 'aplicarDica') || r.sons.some((s) => s.nome === 'conflito')) return null;
    if (esgotados(depois).length > esgotados(antes).length) return 'esgotou';
    if (acao.tipo === 'numero' && depois.desfazer.length >= JOGADAS_ANTES_DO_SEGURAR && !avisosVistos.current.has('segurar')) return 'segurar';
    return null;
  }

  // Depois do desenho: a onda das unidades e o pulso do número (o número novo já existe).
  useLayoutEffect(() => {
    const r = efeitosPendentes.current;
    efeitosPendentes.current = null;
    const area = areaRef.current;
    if (!r || !area) return;
    if (r.onda.length) onda(area, r.onda, reduzido);
    if (r.pulso.length) pulso(area, r.pulso, reduzido);
  }, [estado, reduzido]);

  const reduzidoRef = useRef(reduzido);
  useLayoutEffect(() => {
    reduzidoRef.current = reduzido;
  });
  // "Folha concluída": a onda final começa depois de o último número aparecer em caneta.
  const [tintaFinal, setTintaFinal] = useState(false);
  const finalRef = useRef(final);
  useLayoutEffect(() => {
    finalRef.current = final;
  });
  const finalEm = final?.em;
  useEffect(() => {
    const area = areaRef.current;
    const f = finalRef.current;
    if (!area || !f || f.fase !== 'animando') return;
    ondaFinal(area, casasDaOndaFinal(f.origem), reduzidoRef.current);
    setTintaFinal(true);
    const pulavel = reduzidoRef.current ? FINAL_PULAVEL_MS.reduzido : FINAL_PULAVEL_MS.completo;
    const t = setTimeout(() => setFinal((x) => (x && x.fase === 'animando' ? { ...x, fase: 'feito' } : x)), pulavel);
    return () => clearTimeout(t);
  }, [finalEm]);

  const pularFinal = () => {
    const area = areaRef.current;
    if (area) terminarFinal(area);
    setTintaFinal(true);
    setFinal((x) => (x && x.fase === 'animando' ? { ...x, fase: 'pulado', puladoEm: performance.now() } : x));
  };

  /** Quando os botões do cartão passam a aceitar toques. */
  const botoesEm = !final
    ? 0
    : final.fase === 'pulado'
      ? (final.puladoEm ?? 0) + ESPERA_DOS_BOTOES_MS
      : final.em + (reduzido ? FINAL_CARTAO_MS.reduzido : FINAL_CARTAO_MS.completo) + ESPERA_DOS_BOTOES_MS;

  function tocarCelula(celula: number) {
    const v = vivo.current;
    if (v.pausa || v.fim) return;
    // Com a folha aberta, tocar no tabuleiro fecha a folha e já seleciona a casa ([8]).
    if (v.folha) {
      setFolha(null);
      setSelecionada(celula);
      return;
    }
    if (v.faixaCheia) fecharFaixa();
    // Com o pincel a seleção fica na última casa pintada (ou onde estava, se nenhuma foi).
    if (v.pincel === null) setSelecionada(celula);
    else if (jogar(celula, v.pincel, v.lapis)) setSelecionada(celula);
  }

  function tocarTecla(digito: number, anotar = vivo.current.lapis) {
    const v = vivo.current;
    if (v.pausa || v.fim) return;
    if (v.pincel === digito) return setPincel(null);
    // Tecla apagada não faz nada (nem troca o pincel); segurar ainda liga o foco para olhar.
    if (esgotado(partida.atual.estado, digito)) return bloqueadoEsgotado(digito);
    if (v.pincel !== null || v.selecionada === null) return ligarPincel(digito);
    jogar(v.selecionada, digito, anotar);
  }

  /** O foco do número ligado: o sopro, a nota do número e a vibração que diz "pegou". */
  function ligarPincel(digito: number) {
    setPincel(digito);
    tocar('pincel', { digito });
    vibrar(VIBRA_FOCO);
    // Quem já achou o pincel não precisa do aviso de segurar.
    if (!avisosVistos.current.has('segurar')) {
      avisosVistos.current.add('segurar');
      marcarAviso('segurar');
    }
    falar(esgotado(partida.atual.estado, digito) ? `Foco no ${digito}: os ${digito} estão no tabuleiro.` : `Pincel ${digito}: toque nas casas.`);
  }

  /** Segurar a tecla: foco e pincel do número; não põe nada na casa selecionada ([7]). */
  function segurarTecla(digito: number) {
    const v = vivo.current;
    if (v.pausa || v.fim) return;
    ligarPincel(digito);
  }

  function apagar() {
    const { selecionada: s, lapis: l, pincel: p } = vivo.current;
    // Com o pincel a seleção não aparece: apagar mexeria numa casa escondida.
    if (s === null || p !== null) return;
    const c = partida.atual.estado.celulas[s];
    if (pistaEm(partida.atual.estado, s)) return;
    const alvo = l || !valorDe(c) ? 'anotacoes' : 'numero';
    if (alvo === 'anotacoes' && !notasDe(c)) return;
    jogada({ tipo: 'apagar', celula: s, alvo });
  }

  function voltarJogada(tipo: 'desfazer' | 'refazer') {
    const e = partida.atual.estado;
    const trincas = (tipo === 'desfazer' ? e.desfazer : e.refazer).at(-1);
    if (!trincas) return;
    jogada({ tipo });
    // A seleção pula para a casa que mudou.
    if (vivo.current.pincel === null) setSelecionada(trincas[0]);
  }

  function alternarLapis() {
    const l = !vivo.current.lapis;
    tocar(l ? 'lapiseiraLiga' : 'lapiseiraDesliga');
    falar(l ? 'Lápis ligado.' : 'Lápis desligado.');
    lapisSalvo.current = l;
    setLapis(l);
    agendar();
  }

  /* --- [8] Ajuda --- */
  const solucao = useMemo(() => lerGrade(estado.solucao), [estado.solucao]);

  function verDica(d: Dica, degrau: 1 | 2 | 3) {
    // Degrau 3 da dica de erro: o número ganha o risco (de novo, se o mesmo erro voltou).
    if (degrau === 3 && d.tipo === 'erro' && !partida.atual.estado.marcados.includes(d.celula)) {
      enviar({ tipo: 'marcarErro', celula: d.celula });
    }
    setDica({ dica: d, degrau, celulas: partida.atual.estado.celulas });
    tocar('dica', { degrau });
    falar(`Dica, ${degrau} de 3. ${textosDaDica(d).degraus[degrau - 1]}`);
    vistas.current = lembrarDica(vistas.current, { degrau, chave: chaveDaDica(d) });
    setFolha('dica');
    setSelecionada(null); // a cruz da seleção não disputa com os destaques da dica
    agendar();
  }

  /** Um passo que já teve dica volta ao seu degrau; um novo conta como ajuda (a partir do degrau 1). */
  function mostrarDica(d: Dica) {
    const vista = vistas.current.find((x) => x.chave === chaveDaDica(d));
    if (vista) return verDica(d, vista.degrau);
    enviar({ tipo: 'usarDica' });
    verDica(d, 1);
  }

  /** Abre a folha. `direta`: sem o passo "fechado" (o "Pedir dica" de [10] já avisou). */
  function abrirAjuda(direta = false) {
    const v = vivo.current;
    if (v.pausa || v.fim) return;
    setPincel(null);
    if (v.faixaCheia) fecharFaixa();
    const e = partida.atual.estado;
    const d = proximaDica(valoresDe(e.celulas), solucao);
    if (!d) return;
    if (!direta && !temAjuda(e.ajudas)) return setFolha('fechada');
    mostrarDica(d);
  }

  function mostrarUmaDica() {
    const d = proximaDica(valoresDe(partida.atual.estado.celulas), solucao);
    if (d) mostrarDica(d);
    else setFolha(null);
  }

  function subirDegrau() {
    const v = vivo.current.dica;
    if (!v || v.degrau === 3) return;
    const degrau = (v.degrau + 1) as 2 | 3;
    verDica(v.dica, degrau);
  }

  /** Fecha a folha depois de uma jogada pela ajuda: a dica acabou. */
  function terminarDica(selecionar: number | null) {
    setFolha(null);
    setDica(null);
    if (selecionar !== null) setSelecionada(selecionar);
  }

  function aplicarDica() {
    const d = vivo.current.dica?.dica;
    if (!d || d.tipo === 'erro') return;
    jogada({ tipo: 'aplicarDica', celula: d.celula, digito: d.digito, eliminar: d.eliminar });
    terminarDica(d.celula);
  }

  function apagarErrado() {
    const d = vivo.current.dica?.dica;
    if (!d) return;
    jogada({ tipo: 'apagar', celula: d.celula, alvo: 'numero' });
    terminarDica(d.celula);
  }

  function voltarAoCerto() {
    jogada({ tipo: 'voltarAoCerto' });
    terminarDica(null);
  }

  function corrigirAnotacao() {
    const d = vivo.current.dica?.dica;
    if (d) jogada({ tipo: 'anotar', celula: d.celula, digito: d.digito });
  }

  function verificar() {
    const errados = numerosErrados(partida.atual.estado).length;
    enviar({ tipo: 'verificar' });
    tocar(errados ? 'aviso' : 'tudoCerto');
    setFolha(null);
    mostrar(textoDoVerificar(errados));
  }

  function preencher() {
    jogada({ tipo: 'preencherAnotacoes' });
    setFolha(null);
    mostrar('Anotações preenchidas.');
  }

  function mover(dl: number, dc: number) {
    const s = vivo.current.selecionada ?? vivo.current.ativa;
    const l = (Math.floor(s / 9) + dl + 9) % 9;
    const c = ((s % 9) + dc + 9) % 9;
    setSelecionada(l * 9 + c);
  }

  function teclaFisica(ev: KeyboardEvent) {
    const v = vivo.current;
    if (v.fim || ev.altKey || ev.metaKey) return;
    // Esc numa confirmação é o botão seguro (como o "voltar").
    if (v.confirmar) {
      if (ev.key === 'Escape') setConfirmar(null);
      return;
    }
    if (v.pausa) return;
    // Folha de ajuda aberta: o teclado está escondido; só o Esc (fecha a folha).
    if (v.folha) {
      if (ev.key === 'Escape') {
        setFolha(null);
        ev.preventDefault();
      }
      return;
    }
    const ctrl = ev.ctrlKey;
    const k = ev.key.toLowerCase();
    const numero = /^(Digit|Numpad)([1-9])$/.exec(ev.code);
    let feito = true;
    if (ctrl && k === 'z') voltarJogada(ev.shiftKey ? 'refazer' : 'desfazer');
    else if (ctrl && k === 'y') voltarJogada('refazer');
    else if (ctrl) feito = false;
    // A repetição automática de uma tecla segurada poria e tiraria o número: só o primeiro aperto vale.
    else if (numero) {
      if (!ev.repeat) tocarTecla(Number(numero[2]), ev.shiftKey || v.lapis);
    }
    else if (k === 'arrowup') mover(-1, 0);
    else if (k === 'arrowdown') mover(1, 0);
    else if (k === 'arrowleft') mover(0, -1);
    else if (k === 'arrowright') mover(0, 1);
    // Espaço num botão focado é o próprio botão (o Dica, uma tecla): o lápis fica para o resto.
    else if (k === ' ' && !alvoNativo(ev.target)) alternarLapis();
    else if (k === 'enter' && v.pincel !== null && casaFocada(ev.target) !== null) tocarCelula(casaFocada(ev.target)!);
    else if (k === 'backspace' || k === 'delete') apagar();
    else if (k === 'escape') {
      // A mesma ordem do "voltar": faixa de [10], pincel, pausa.
      if (v.faixaCheia) fecharFaixa();
      else if (v.pincel !== null) setPincel(null);
      else abrirPausa();
    } else feito = false;
    if (feito) ev.preventDefault();
  }

  // Os toques passam por aqui: funções estáveis para o tabuleiro e o teclado memoizados.
  /** O foco do teclado chegou numa casa (Tab): ela fica selecionada. */
  function focarCelula(celula: number) {
    const v = vivo.current;
    if (v.pausa || v.fim || v.folha || v.pincel !== null) return;
    setSelecionada(celula);
  }

  const acoes = useRef({ tocarCelula, focarCelula, tocarTecla, segurarTecla, apagar, voltarJogada, alternarLapis, teclaFisica, abrirAjuda });
  useLayoutEffect(() => {
    acoes.current = { tocarCelula, focarCelula, tocarTecla, segurarTecla, apagar, voltarJogada, alternarLapis, teclaFisica, abrirAjuda };
  });
  const aoTocarCelula = useCallback((i: number) => acoes.current.tocarCelula(i), []);
  const aoFocarCelula = useCallback((i: number) => acoes.current.focarCelula(i), []);
  const aoTocarTecla = useCallback((d: number) => acoes.current.tocarTecla(d), []);
  const aoSegurarTecla = useCallback((d: number) => acoes.current.segurarTecla(d), []);
  const aoApagar = useCallback(() => acoes.current.apagar(), []);
  const aoDesfazer = useCallback(() => acoes.current.voltarJogada('desfazer'), []);
  const aoLapis = useCallback(() => acoes.current.alternarLapis(), []);
  const aoDica = useCallback(() => acoes.current.abrirAjuda(), []);

  useEffect(() => {
    const aoTeclar = (ev: KeyboardEvent) => acoes.current.teclaFisica(ev);
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);

  // O que tinha o foco sumiu (a pausa cobriu, a folha de ajuda trocou o teclado, a faixa de
  // [10] apareceu, a camada fechou): o foco vai para o lugar novo, nunca fica no nada.
  const raizRef = useRef<HTMLDivElement>(null);
  /** O foco vai para o lugar certo da tela de agora. */
  const focarNoLugar = useCallback(() => {
    const raiz = raizRef.current;
    if (!raiz) return;
    const v = vivo.current;
    const { pausa, fim, folha, faixaCheia } = v;
    const achar = (...seletores: string[]) => seletores.map((x) => raiz.querySelector<HTMLElement>(x)).find(Boolean) ?? null;
    const alvo = pausa
      ? achar('.sd-confirmacao .sd-botao-principal', '.sd-botao-capa')
      : fim
        ? achar('.sd-resultado .sd-botao')
        : folha
          ? achar('.sd-ajuda .sd-botao-principal', '.sd-ajuda .sd-botao')
          : faixaCheia
            ? achar('.sd-faixa-cheia .sd-botao')
            : achar('.sd-c[tabindex="0"]');
    alvo?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz || coberta || fim?.tipo === 'resolvida') return;
    // Na pausa o tabuleiro fica coberto (inerte): o foco que estava nele também conta como perdido.
    const ativo = document.activeElement;
    if (!focoPerdido(ativo) && !(pausa && raiz.querySelector('.sd-tab')?.contains(ativo))) return;
    focarNoLugar();
  }, [pausa, confirmar, fim, folha, dica, faixaCheia, coberta, focarNoLugar]);
  // Quem tinha o foco sumiu ou foi desativado por outra mudança (o "Refazer" que some, o
  // "Desligar o pincel"): o mesmo lugar novo. A cada desenho; quase sempre não faz nada.
  const ultimoFoco = useRef<Element | null>(null);
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz) return;
    const guardar = (e: FocusEvent) => {
      ultimoFoco.current = e.target as Element;
    };
    raiz.addEventListener('focusin', guardar);
    return () => raiz.removeEventListener('focusin', guardar);
  }, []);
  useEffect(() => {
    if (coberta || fim?.tipo === 'resolvida' || !focoSumiu(document.activeElement, ultimoFoco.current)) return;
    ultimoFoco.current = null;
    focarNoLugar();
  });

  /* --- O que a tela mostra --- */
  // O destaque da dica fica no tabuleiro com a folha aberta e, fechada, até a próxima jogada.
  const destaque = useMemo((): DestaqueDaDica | null => {
    if (!dica || (folha !== 'dica' && dica.celulas !== estado.celulas)) return null;
    const { dica: d, degrau } = dica;
    if (d.tipo === 'erro') {
      // 1: sem dizer onde; 2: a caixa; 3: o número (que ganha o risco).
      if (degrau === 1) return null;
      return degrau === 2 ? { degrau, unidades: d.unidades, alvo: null, base: [] } : { degrau, unidades: [], alvo: d.celula, base: [] };
    }
    return { degrau, unidades: d.unidades, alvo: degrau === 3 ? d.celula : null, base: degrau === 3 ? d.base : [] };
  }, [dica, folha, estado.celulas]);
  const unidadesDaDica = destaque && destaque.degrau < 3 ? destaque.unidades : SEM_UNIDADES;
  const visuais = useMemo(
    () =>
      estadosVisuais(estado, {
        selecionada: fim ? null : selecionada,
        foco: pincel,
        modo: preferencias.erros,
        dica: destaque,
        cruz: preferencias.cruz,
        iguais: preferencias.iguais,
      }),
    [estado, fim, selecionada, pincel, preferencias.erros, preferencias.cruz, preferencias.iguais, destaque],
  );
  const mascaraEsgotados = useMemo(() => esgotados(estado).reduce((m, d) => m | (1 << (d - 1)), 0), [estado]);

  const sel = selecionada;
  const celulaSel = sel === null ? 0 : estado.celulas[sel];
  const podeApagar =
    sel !== null && pincel === null && !pistaEm(estado, sel) && (lapis || !valorDe(celulaSel) ? notasDe(celulaSel) > 0 : true);

  const pedirRecomecar = () =>
    setConfirmar({
      texto: 'Recomeçar este puzzle? Seus números e anotações somem e o tempo volta a zero.',
      destrutivo: 'Recomeçar',
      seguro: 'Cancelar',
      confirmar: () => {
        enviar({ tipo: 'recomecar' });
        tocar('folhaNova', { emMs: 200 });
        setConfirmar(null);
        setSelecionada(null);
        setPausa(false);
        void manterTelaAcesa();
      },
    });
  const pedirDesistir = () =>
    setConfirmar({
      texto: 'Desistir deste puzzle? Ele não vai contar como resolvido.',
      destrutivo: 'Desistir',
      seguro: 'Continuar jogando',
      confirmar: () => {
        enviar({ tipo: 'desistir' });
        setConfirmar(null);
      },
    });

  const nome = nomeDoNivel(estado.nivel);

  return (
    <div ref={raizRef} className={`sd-partida ${CLASSE_DO_NIVEL[estado.nivel]}`} data-final={final?.fase}>
      {/* O que o leitor de tela fala (escondido da tela). */}
      <div className="sd-so-leitor" aria-live="polite" aria-atomic="true">
        {fala && <span key={fala.n}>{fala.texto}</span>}
      </div>
      <header className="sd-faixa">
        <span className="sd-nivel">
          {estado.origem === 'diario' && <span className="sd-faixa-dia">Do dia · </span>}
          <Pontos nivel={estado.nivel} />
          {nome}
        </span>
        <Cronometro tempo={estado.tempo} visivel={preferencias.cronometro || pausa} pausado={pausa} />
        <button type="button" className="sd-botao-icone" aria-label="Pausa" onClick={abrirPausa} disabled={pausa || Boolean(fim)}>
          <Icone nome="pausa" />
        </button>
        {final && <span className="sd-concluida">Folha concluída</span>}
      </header>

      <div className="sd-area-tab" ref={areaRef}>
        <Tabuleiro
          celulas={estado.celulas}
          visuais={visuais}
          unidadesDaDica={unidadesDaDica}
          ativa={ativa}
          inerte={pausa}
          aoTocar={aoTocarCelula}
          aoFocar={aoFocarCelula}
          final={tintaFinal}
        />
        {/* As cópias do que saiu da casa, esmaecendo (efeitos.ts; o React não mexe aqui). */}
        <div className="sd-fantasmas" ref={camadaRef} aria-hidden="true" />
        {final && <Visto />}
        {pausa && (
          <div className="sd-capa">
            <p className="sd-capa-nivel">
              <Pontos nivel={estado.nivel} />
              {nome}
            </p>
            <button type="button" className="sd-botao sd-botao-capa" onClick={continuar} disabled={Boolean(confirmar)}>
              Continuar
            </button>
          </div>
        )}
      </div>

      <div className="sd-respiro" />

      {fim?.tipo === 'resolvida' ? (
        <Vitoria
          estado={estado}
          estatisticas={estatisticas}
          novaPartida={novaPartida}
          escolherNivel={escolherNivel}
          voltarAoInicio={voltarAoInicio}
          liberadoEm={botoesEm}
          recordeEm={final ? final.em + RECORDE_MS : null}
        />
      ) : fim ? (
        <Resultado estado={estado} enviar={enviar} escolherNivel={escolherNivel} voltarAoInicio={voltarAoInicio} />
      ) : pausa ? (
        confirmar ? (
          <Confirmacao pedido={confirmar} cancelar={() => setConfirmar(null)} />
        ) : (
          <nav className="sd-menu">
            <button type="button" className="sd-item" onClick={abrirConfig}>
              Config
            </button>
            <button type="button" className="sd-item" onClick={abrirComoJogar}>
              Como jogar
            </button>
            <button type="button" className="sd-item" onClick={pedirRecomecar}>
              Recomeçar este puzzle
            </button>
            <button type="button" className="sd-item" onClick={pedirDesistir}>
              Desistir
            </button>
            <button type="button" className="sd-item" onClick={kit.sair}>
              Sair (a partida fica salva)
            </button>
          </nav>
        )
      ) : folha === 'fechada' ? (
        <FolhaDeAjuda modo="fechada" mostrarDica={mostrarUmaDica} verificar={verificar} preencher={preencher} fechar={() => setFolha(null)} />
      ) : folha === 'dica' && dica ? (
        <FolhaDeAjuda
          modo="dica"
          dica={dica.dica}
          degrau={dica.degrau}
          textos={textosDaDica(dica.dica)}
          avisoDaAnotacao={avisoDaAnotacao(estado, dica)}
          voltarQuanto={dica.dica.tipo === 'erro' && dica.degrau === 3 ? quantoVolta(estado) : null}
          subir={subirDegrau}
          aplicar={aplicarDica}
          apagarErrado={apagarErrado}
          voltarAoCerto={voltarAoCerto}
          corrigirAnotacao={corrigirAnotacao}
          verificar={verificar}
          preencher={preencher}
          fechar={() => setFolha(null)}
        />
      ) : (
        <>
          <div className="sd-recado" data-balao={(pincel === null && recado?.balao) || undefined}>
            {estado.refazer.length > 0 && (
              <button type="button" className="sd-refazer" onClick={() => voltarJogada('refazer')}>
                <Icone nome="refazer" />
                Refazer
              </button>
            )}
            {pincel !== null ? (
              <span className="sd-faixa-pincel">
                {mascaraEsgotados & (1 << (pincel - 1)) ? (
                  <span>Os {pincel} estão no tabuleiro</span>
                ) : (
                  <>
                    <b>Pincel: {pincel}</b>
                    <span className="sd-faixa-resto">&nbsp;· toque nas casas</span>
                  </>
                )}
                <button type="button" className="sd-botao-icone" aria-label="Desligar o pincel" onClick={() => setPincel(null)}>
                  <Icone nome="fechar" />
                </button>
              </span>
            ) : (
              recado && <span key={recado.em}>{recado.texto}</span>
            )}
          </div>
          <Ferramentas
            podeDesfazer={estado.desfazer.length > 0}
            podeApagar={podeApagar}
            lapis={lapis}
            desfazer={aoDesfazer}
            apagar={aoApagar}
            alternarLapis={aoLapis}
            dica={aoDica}
          />
          {faixaCheia ? (
            <FaixaCheia texto={TEXTO_DA_GRADE_CHEIA[preferencias.erros]} ok={fecharFaixa} pedirDica={() => abrirAjuda(true)} />
          ) : (
            <Teclado lapis={lapis} esgotados={mascaraEsgotados} travada={pincel} aoTocar={aoTocarTecla} aoSegurar={aoSegurarTecla} />
          )}
        </>
      )}
      {/* Durante a celebração o tabuleiro trava: um toque pula para o fim (5.4). */}
      {final?.fase === 'animando' && <div className="sd-pular" onPointerDown={pularFinal} />}
    </div>
  );
}

/** O som do recorde, depois do toque final (5.4). */
const RECORDE_MS = 1700;

/** O visto de professor, desenhado no canto do tabuleiro, na cor do nível. */
function Visto() {
  return (
    <svg className="sd-visto" viewBox="0 0 48 40" aria-hidden="true">
      <path d="M5 22 L18 34 L43 6" pathLength={1} />
    </svg>
  );
}

const SEM_UNIDADES: readonly number[] = [];

/** O índice da casa com o foco, se o evento veio de uma casa. */
function casaFocada(alvo: EventTarget | null): number | null {
  const casa = alvo instanceof Element ? alvo.closest<HTMLElement>('.sd-c[data-i]') : null;
  return casa ? Number(casa.dataset.i) : null;
}

/** No degrau 3: a anotação da casa da dica não tem o número certo (decisão 12.14). */
function avisoDaAnotacao(estado: EstadoDoSudoku, { dica, degrau }: DicaNaTela): string | null {
  if (degrau !== 3 || dica.tipo === 'erro') return null;
  const notas = notasDe(estado.celulas[dica.celula]);
  return notas && !(notas & bit(dica.digito)) && !valorDe(estado.celulas[dica.celula]) ? textoDaAnotacao(dica.digito) : null;
}

/** "desfaz 6 jogadas": o tamanho do "Voltar até antes dele". */
function quantoVolta(estado: EstadoDoSudoku): string | null {
  const ponto = pontoCerto(estado);
  return ponto && ponto.jogadas > 0 ? textoDoVoltar(ponto.jogadas) : null;
}

/** [10] A faixa da grade cheia com erro, no lugar do teclado. */
function FaixaCheia({ texto, ok, pedirDica }: { texto: readonly [string, string]; ok: () => void; pedirDica: () => void }) {
  return (
    <div className="sd-faixa-cheia" role="alert">
      <p>
        <b>{texto[0]}</b> {texto[1]}
        <small>A dica conta como ajuda.</small>
      </p>
      <div className="sd-faixa-botoes">
        <button type="button" className="sd-botao" onClick={pedirDica}>
          Pedir dica
        </button>
        <button type="button" className="sd-botao" onClick={ok}>
          Ok
        </button>
      </div>
    </div>
  );
}

/** [15] O fim por desistência. */
function Resultado({
  estado,
  enviar,
  escolherNivel,
  voltarAoInicio,
}: {
  estado: EstadoDoSudoku;
  enviar: (acao: AcaoDoSudoku) => void;
  escolherNivel: () => void;
  voltarAoInicio: () => void;
}) {
  const fim = estado.fim!;
  return (
    <div className="sd-folha sd-resultado">
      <p>Tudo bem. Esse fica para outra vez.</p>
      {!fim.viuSolucao && (
        <div className="sd-confirmacao-botoes">
          <button type="button" className="sd-botao" onClick={() => enviar({ tipo: 'mostrarSolucao' })}>
            Mostrar a solução
          </button>
          <button
            type="button"
            className="sd-botao"
            onClick={() => {
              enviar({ tipo: 'recomecar' });
              void manterTelaAcesa();
            }}
          >
            Tentar de novo
          </button>
        </div>
      )}
      <button type="button" className="sd-botao sd-botao-principal" onClick={escolherNivel}>
        Novo jogo
      </button>
      <button type="button" className="sd-link" onClick={voltarAoInicio}>
        Início
      </button>
    </div>
  );
}
