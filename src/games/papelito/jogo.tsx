/**
 * Papelito: modo um aparelho (docs/fase-2-papelito.md) e vários celulares
 * (docs/fase-3-papelito.md).
 *
 * Um celular: liga as regras puras (regras.ts) a uma partida local salva a cada ação.
 * Vários celulares: as regras rodam na sala; cada celular recebe a sua visão e as
 * mesmas telas a mostram, escolhidas pela fase e pelo papel de quem olha.
 *
 * Nos dois: escolhe a tela pela fase do estado. O "voltar" do celular abre a pausa; o app
 * saindo da tela no meio do turno pausa sozinho (na sala, só o de quem dá a dica); todo
 * toque destrava o som.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Kit, Sala } from '../../core/jogo';
import { AUTOR_LOCAL, criarPartidaLocal, type PartidaLocal } from '../../core/partida-local';
import { comReact, usePartidaLocal, useSala } from '../../core/react';
import type { Jogador } from '../../core/sala/contrato';
import { Simbolo, classeDoTime, liberarTela, manterTelaAcesa } from './componentes';
import { NOMES_DOS_TIMES, resumoDoSave } from './consultas';
import { Contexto, papelNaSala, usePapelito, type ContextoDoPapelito } from './contexto';
import { registrarFontes } from './fontes';
import logo from './logo-completo.svg';
import { gravarPreferencias, lerPreferencias, movimentoReduzido, type Preferencias } from './preferencias';
import { anfitriao, lerSave, ordemAtiva, quemDaADica, regrasDoPapelito, type AcaoDoPapelito, type EstadoDoPapelito, type VisaoDoPapelito } from './regras';
import { definirPreferenciasDeSom, definirVibracao, desligarSom, destravarSom, tocar, vibrar } from './som';
import { Pausa, Vitoria } from './telas/Final';
import { Preparacao } from './telas/Preparacao';
import { Resumo } from './telas/Resumo';
import { AberturaDaRodada, Chamada, Empate, FimDeRodada, Roleta } from './telas/Rodada';
import { Turno } from './telas/Turno';
import './papelito.css';

/** Há algo que valha salvar? (só configurar, sem ninguém ter escrito, não é partida ainda) */
function valeSalvar(estado: EstadoDoPapelito): boolean {
  return estado.fase.tipo !== 'preparando' || estado.escreveram.length > 0;
}

const relogioDoCelular = () => Date.now();
const NINGUEM: readonly Jogador[] = [];

function Papelito({ kit }: { kit: Kit }) {
  if (kit.sala) return <PapelitoNaSala kit={kit} sala={kit.sala as Sala<VisaoDoPapelito>} />;
  return <PapelitoLocal kit={kit} />;
}

/* ------------------------------------------------------------------ Peças dos dois modos */

/** Preferências deste aparelho (som, vibração, efeitos), aplicadas ao som na hora. */
function usePreferenciasDoAparelho() {
  const [preferencias, setPreferencias] = useState<Preferencias>(lerPreferencias);

  useEffect(() => {
    definirPreferenciasDeSom({ ligado: preferencias.som, tique: preferencias.tique, noSilencioso: preferencias.noSilencioso });
    definirVibracao(preferencias.vibracao);
  }, [preferencias]);

  const mudarPreferencias = useCallback(
    (mudanca: Partial<Preferencias>) =>
      setPreferencias((atual) => {
        const novas = { ...atual, ...mudanca };
        gravarPreferencias(novas);
        return novas;
      }),
    [],
  );
  return [preferencias, mudarPreferencias] as const;
}

/** Fontes; todo toque destrava o som; ao sair do Papelito, solta a tela e fecha o áudio. */
function useAparelho() {
  useEffect(() => registrarFontes(), []);

  // Todo toque destrava o som (os navegadores só liberam áudio num gesto).
  useEffect(() => {
    const aoTocar = () => destravarSom();
    window.addEventListener('pointerup', aoTocar, true);
    window.addEventListener('keydown', aoTocar, true);
    return () => {
      window.removeEventListener('pointerup', aoTocar, true);
      window.removeEventListener('keydown', aoTocar, true);
    };
  }, []);

  // Saiu do Papelito: solta a tela e fecha o áudio (a música de outro app volta).
  useEffect(
    () => () => {
      liberarTela();
      desligarSom();
    },
    [],
  );
}

/**
 * O navegador solta a "tela acesa" quando o app sai da tela: pede de novo ao voltar e a
 * cada toque (até a vitória, que libera a tela de propósito).
 */
function useReacenderTela(ligado: boolean, naVitoria: () => boolean) {
  const vitoria = useRef(naVitoria);
  useLayoutEffect(() => {
    vitoria.current = naVitoria;
  });
  useEffect(() => {
    if (!ligado) return;
    const reacender = () => {
      if (document.visibilityState === 'visible' && !vitoria.current()) void manterTelaAcesa();
    };
    document.addEventListener('visibilitychange', reacender);
    window.addEventListener('pointerup', reacender, true);
    return () => {
      document.removeEventListener('visibilitychange', reacender);
      window.removeEventListener('pointerup', reacender, true);
    };
  }, [ligado]);
}

/* ------------------------------------------------------------------ Um celular (Fase 2) */

function PapelitoLocal({ kit }: { kit: Kit }) {
  // O save que existe ao abrir (validado: de outra versão ou corrompido, é descartado).
  const [{ salvo, descartouSave }] = useState(() => {
    const lido = kit.save?.ler() ?? null;
    let estado = lido ? lerSave(lido.dados) : null;
    if (lido && !estado) kit.save?.apagar();
    // Salvo no meio de um turno (bateria, travou): retoma pausado, com o tempo que restava.
    if (lido && estado?.fase.tipo === 'turno') {
      estado = regrasDoPapelito.aplicar(estado, { tipo: 'pausar' }, { autor: AUTOR_LOCAL, jogadores: [], agora: lido.salvoEm, aleatorio: Math.random });
    }
    return { salvo: estado, descartouSave: Boolean(lido && !estado) };
  });
  // Muda quando a partida salva é apagada (Encerrar, Nova partida): a abertura acompanha.
  const [temSave, setTemSave] = useState(Boolean(salvo));
  const [descartou, setDescartou] = useState(descartouSave);
  const [jogando, setJogando] = useState(false);
  const [pausa, setPausa] = useState(false);
  const [preferencias, mudarPreferencias] = usePreferenciasDoAparelho();
  useAparelho();

  const criarPartida = useCallback(
    (retomar?: EstadoDoPapelito): PartidaLocal<EstadoDoPapelito> =>
      criarPartidaLocal(regrasDoPapelito, {
        retomar,
        aoMudar: (estado) => {
          if (!kit.save) return;
          if (estado.fase.tipo === 'vitoria') kit.save.apagar(); // fim: cada partida é uma folha em branco
          else if (valeSalvar(estado)) kit.save.gravar(estado, resumoDoSave(estado));
        },
      }),
    [kit],
  );

  const [partida, setPartida] = useState(() => criarPartida(salvo ?? undefined));
  const { estado, aviso } = usePartidaLocal(partida);

  const enviar = useCallback(
    (acao: AcaoDoPapelito) => {
      const antes = partida.atual.estado;
      partida.enviar(acao);
      return partida.atual.estado !== antes;
    },
    [partida],
  );

  const abrirPausa = useCallback(() => {
    // No meio do turno, pausar é uma ação das regras (o tempo para e a palavra some).
    if (partida.atual.estado.fase.tipo === 'turno') partida.enviar({ tipo: 'pausar' });
    setPausa(true);
  }, [partida]);

  // O "voltar" do celular abre a pausa; com a pausa já aberta, sai do jogo (a partida
  // fica salva). A pausa é lida na hora (ref): trocá-la não pode religar a captura,
  // o que mexeria no histórico fora de um toque.
  const pausaAberta = useRef(false);
  useEffect(() => {
    pausaAberta.current = pausa;
  }, [pausa]);
  const aoVoltar = useCallback(() => (pausaAberta.current ? kit.sair() : abrirPausa()), [kit, abrirPausa]);

  // Ligado do começo da partida até a vitória (aí o "voltar" sai: não há o que salvar).
  const naVitoria = estado.fase.tipo === 'vitoria';
  useEffect(() => {
    if (!jogando || naVitoria) return;
    return kit.aoVoltar(aoVoltar);
  }, [jogando, naVitoria, kit, aoVoltar]);

  // App saiu da tela no meio do turno (ligação, bolso): pausa sozinho.
  useEffect(() => {
    const aoMudarVisibilidade = () => {
      if (document.visibilityState === 'hidden' && partida.atual.estado.fase.tipo === 'turno') {
        partida.enviar({ tipo: 'pausar' });
      }
    };
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    return () => document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  }, [partida]);

  useReacenderTela(jogando, () => partida.atual.estado.fase.tipo === 'vitoria');

  const contexto = useMemo<ContextoDoPapelito>(
    () => ({
      estado,
      enviar,
      preferencias,
      mudarPreferencias,
      abrirPausa,
      pausado: pausa,
      sair: kit.sair,
      movimentoReduzido: movimentoReduzido(preferencias),
      online: false,
      eu: AUTOR_LOCAL,
      anfitriao: null,
      papel: 'dica',
      sala: NINGUEM,
      agora: relogioDoCelular,
    }),
    [estado, enviar, preferencias, mudarPreferencias, abrirPausa, pausa, kit.sair],
  );

  const comecar = (novo: boolean) => {
    destravarSom();
    void manterTelaAcesa();
    if (novo) {
      kit.save?.apagar();
      setTemSave(false);
      setPartida(criarPartida());
    }
    setDescartou(false);
    setJogando(true);
  };

  if (!jogando) {
    return (
      <div className="pp" data-movimento={contexto.movimentoReduzido ? 'reduzido' : 'completo'}>
        <Abertura temSave={temSave} descartou={descartou} comecar={comecar} sair={kit.sair} />
      </div>
    );
  }

  return (
    <Contexto.Provider value={contexto}>
      <div className="pp" data-movimento={contexto.movimentoReduzido ? 'reduzido' : 'completo'}>
        <TelaDaFase />
        {aviso && <AvisoTemporario key={aviso.em} mensagem={aviso.mensagem} />}
        {pausa && (
          <Pausa
            fechar={() => setPausa(false)}
            encerrar={() => {
              kit.save?.apagar();
              liberarTela(); // de volta à abertura: a tela pode apagar
              setTemSave(false);
              setPausa(false);
              setJogando(false);
              setPartida(criarPartida());
            }}
          />
        )}
      </div>
    </Contexto.Provider>
  );
}

/* ------------------------------------------------------------------ Vários celulares (Fase 3) */

/**
 * Ações que qualquer um toca e "o primeiro vale": se dois tocam juntos, o segundo é recusado
 * pela sala ("Isso não vale agora."). Esse aviso não diz nada a quem tocou e é escondido.
 */
// tempoEsgotado também: o prazo da sala costuma encerrar o turno um instante antes dele chegar.
const PRIMEIRO_TOQUE_VALE = new Set<AcaoDoPapelito['tipo']>(['comecar', 'entendi', 'seguir', 'proximaRodada', 'pausar', 'tempoEsgotado']);
const RECUSA_POR_FASE = 'Isso não vale agora.';
/** Depois de um alarme, outro só passado este tempo (voltar para a tela e reconectar chegam juntos). */
const INTERVALO_ENTRE_ALARMES_MS = 5000;

function PapelitoNaSala({ kit, sala }: { kit: Kit; sala: Sala<VisaoDoPapelito> }) {
  const { status, eu: euNaSala, jogadores, visao, fim, aviso, ajusteDoRelogio } = useSala(sala);
  const [preferencias, mudarPreferencias] = usePreferenciasDoAparelho();
  useAparelho();
  const [entrou, setEntrou] = useState(false);
  const [pausa, setPausa] = useState(false);
  const [alarme, setAlarme] = useState<number | null>(null);

  const eu = euNaSala ?? visao?.eu ?? '';
  const papel = visao ? papelNaSala(visao, eu) : 'assiste';
  const dono = anfitriao(jogadores);

  // O mais recente de tudo o que os eventos (visibilidade, voltar, timers) precisam ler na hora.
  const ultimo = useRef({ visao, eu, papel, status, entrou, pausa });
  const ajuste = useRef(ajusteDoRelogio);
  useLayoutEffect(() => {
    ultimo.current = { visao, eu, papel, status, entrou, pausa };
    ajuste.current = ajusteDoRelogio;
  });
  // Estável: lê o ajuste na hora (as telas não precisam remontar quando ele muda um pouco).
  const agora = useCallback(() => Date.now() + ajuste.current, []);

  const ultimoEnvio = useRef<{ tipo: AcaoDoPapelito['tipo']; em: number } | null>(null);
  const enviar = useCallback(
    (acao: AcaoDoPapelito) => {
      ultimoEnvio.current = { tipo: acao.tipo, em: Date.now() };
      sala.enviar(acao);
      return true; // a recusa chega depois, como aviso da sala
    },
    [sala],
  );

  // ⏸ e ≡: no meio do turno, qualquer participante pausa (para todos, decisão D).
  const abrirPausa = useCallback(() => {
    const { visao: v, papel: p } = ultimo.current;
    if (v?.fase.tipo === 'turno' && p !== 'assiste') enviar({ tipo: 'pausar' });
    setPausa(true);
  }, [enviar]);

  // O "voltar" do celular abre o menu; só pausa o turno no celular de quem dá a dica
  // (um "voltar" sem querer de quem adivinha não para a partida de todos).
  // Com o menu aberto, sai (a sala continua; o "Voltar para a sala" fica no catálogo).
  const aoVoltar = useCallback(() => {
    const { visao: v, papel: p, pausa: aberta } = ultimo.current;
    if (aberta) return kit.sair();
    if (v?.fase.tipo === 'turno' && p === 'dica') enviar({ tipo: 'pausar' });
    setPausa(true);
  }, [kit, enviar]);

  const naVitoria = visao?.fase.tipo === 'vitoria';
  useEffect(() => {
    if (!entrou || naVitoria) return;
    return kit.aoVoltar(aoVoltar);
  }, [entrou, naVitoria, kit, aoVoltar]);

  // Só o celular de quem dá a dica pausa sozinho ao sair da tela (seção 4).
  useEffect(() => {
    const aoMudarVisibilidade = () => {
      const { visao: v, eu: quem } = ultimo.current;
      if (document.visibilityState === 'hidden' && v?.fase.tipo === 'turno' && quemDaADica(v) === quem) enviar({ tipo: 'pausar' });
    };
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    return () => document.removeEventListener('visibilitychange', aoMudarVisibilidade);
  }, [enviar]);

  useReacenderTela(entrou, () => ultimo.current.visao?.fase.tipo === 'vitoria');

  /* --- Alarme "É a sua vez!" (seção 6): ao voltar para a tela, ao (re)conectar e ao entrar. */
  const alarmeEm = useRef(0);
  const conferirAlarme = useCallback(() => {
    const { visao: v, eu: quem, entrou: dentro } = ultimo.current;
    if (!dentro || !v || document.visibilityState !== 'visible') return;
    if (v.fase.tipo !== 'chamada' || quemDaADica(v) !== quem) return;
    if (Date.now() - alarmeEm.current < INTERVALO_ENTRE_ALARMES_MS) return;
    alarmeEm.current = Date.now();
    // Voltando para a tela, o áudio ainda está suspenso: pede para retomar (o som espera um pouco).
    destravarSom();
    tocar('alarme');
    vibrar('alarme');
    setAlarme(Date.now());
  }, []);

  useEffect(() => {
    const aoVoltarParaTela = () => {
      if (document.visibilityState === 'visible') conferirAlarme();
    };
    document.addEventListener('visibilitychange', aoVoltarParaTela);
    return () => document.removeEventListener('visibilitychange', aoVoltarParaTela);
  }, [conferirAlarme]);

  const conectado = status === 'conectado';
  useEffect(() => {
    if (conectado) conferirAlarme();
  }, [conectado, conferirAlarme]);

  const minhaVezNaChamada = visao?.fase.tipo === 'chamada' && quemDaADica(visao) === eu;
  useEffect(() => {
    if (!minhaVezNaChamada) setAlarme(null);
  }, [minhaVezNaChamada]);
  const fecharAlarme = useCallback(() => setAlarme(null), []);

  const contexto = useMemo<ContextoDoPapelito | null>(
    () =>
      visao && {
        estado: visao,
        enviar,
        preferencias,
        mudarPreferencias,
        abrirPausa,
        pausado: pausa,
        sair: kit.sair,
        movimentoReduzido: movimentoReduzido(preferencias),
        online: true,
        eu,
        anfitriao: dono,
        papel,
        sala: jogadores,
        agora,
      },
    [visao, enviar, preferencias, mudarPreferencias, abrirPausa, pausa, kit.sair, eu, dono, papel, jogadores, agora],
  );

  // O segundo toque de "o primeiro vale" (dois celulares tocaram Seguir juntos) não vira aviso.
  // Decidido UMA vez, quando o aviso chega: senão um aviso escondido reapareceria depois,
  // quando o último envio fosse de outro tipo (ex.: no começo do turno, por cima do ACERTOU).
  const avisoEscondido = useMemo(() => {
    const envio = ultimoEnvio.current;
    return Boolean(aviso && aviso.mensagem === RECUSA_POR_FASE && envio && PRIMEIRO_TOQUE_VALE.has(envio.tipo) && aviso.em >= envio.em && aviso.em - envio.em < 4000);
  }, [aviso]);
  const avisoVisivel = aviso && !avisoEscondido ? aviso : null;

  const movimento = movimentoReduzido(preferencias) ? 'reduzido' : 'completo';
  const meuTime = visao?.jogadores.find((j) => j.id === eu)?.time;

  if (status === 'encerrada' || !contexto) {
    return (
      <div className="pp" data-movimento={movimento}>
        <div className="pp-sala">
          <img src={logo} alt="Papelito" style={{ width: 'min(70vw, 360px)', height: 'auto' }} />
          {status === 'encerrada' ? (
            <>
              <p className="pp-aviso">{fim?.mensagem ?? 'A sala acabou.'}</p>
              <button type="button" className="pp-botao pp-botao-principal" onClick={kit.sair}>
                Sair
              </button>
            </>
          ) : (
            <>
              <p className="pp-subtitulo" role="status">
                Entrando na sala {sala.codigo}…
              </p>
              <button type="button" className="pp-link" onClick={kit.sair}>
                Sair da sala
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (!entrou) {
    const nome = jogadores.find((j) => j.id === eu)?.nome;
    return (
      <div className="pp" data-movimento={movimento} data-meu-time={meuTime}>
        <div className="pp-sala">
          <img src={logo} alt="Papelito" className="pp-entrar" style={{ width: 'min(88vw, 460px)', height: 'auto' }} />
          {/* O código é o que os outros digitam para entrar: grande e fácil de ler em voz alta. */}
          <div className="pp-codigo-da-sala">
            <span className="pp-codigo-rotulo">Sala</span>
            <span className="pp-codigo-numero">{sala.codigo}</span>
            {nome && <span className="pp-codigo-voce">você é {nome}</span>}
          </div>
          <p className="pp-subtitulo">Cada um no seu celular. Deixe o som ligado: ele avisa quando for a sua vez.</p>
          <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 420 }}>
            <button
              type="button"
              className="pp-botao pp-botao-principal"
              onClick={() => {
                // O toque destrava o som e a tela acesa (os navegadores só liberam num gesto).
                destravarSom();
                void manterTelaAcesa();
                ultimo.current = { ...ultimo.current, entrou: true };
                setEntrou(true);
                conferirAlarme();
              }}
            >
              Entrar no jogo
            </button>
            <button type="button" className="pp-link" onClick={kit.sair}>
              Sair da sala
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Contexto.Provider value={contexto}>
      <div className="pp" data-movimento={movimento} data-meu-time={meuTime}>
        {status === 'conectando' && (
          <p className="pp-faixa" role="status">
            Conectando…
          </p>
        )}
        <TelaDaFase />
        {papel === 'assiste' && (
          <p className="pp-faixa pp-faixa-baixo" role="status">
            Você está assistindo esta partida; entra na revanche.
          </p>
        )}
        {avisoVisivel && <AvisoTemporario key={avisoVisivel.em} mensagem={avisoVisivel.mensagem} />}
        {alarme !== null && minhaVezNaChamada && <AlarmeDaVez key={alarme} fechar={fecharAlarme} />}
        {pausa && <Pausa fechar={() => setPausa(false)} />}
      </div>
    </Contexto.Provider>
  );
}

/** "É a sua vez!" bem grande, por cima de tudo, no celular de quem foi chamado. */
function AlarmeDaVez({ fechar }: { fechar: () => void }) {
  const { estado, eu } = usePapelito();
  const time = ordemAtiva(estado)[estado.vez];
  const nome = estado.jogadores.find((j) => j.id === eu)?.nome ?? '';
  useEffect(() => {
    const t = setTimeout(fechar, 4000);
    return () => clearTimeout(t);
  }, [fechar]);
  return (
    <div className={`pp-alarme pp-tomada ${classeDoTime(time)}`} role="alert" onClick={fechar}>
      <Simbolo time={time} tamanho="5rem" />
      <p className="pp-titulo pp-pula" style={{ fontSize: 'clamp(3rem, 15vw, 6rem)' }}>
        É a sua vez!
      </p>
      <p className="pp-subtitulo" style={{ fontSize: '1.3rem' }}>
        {nome}, você dá a dica pelo {NOMES_DOS_TIMES[time]}.
      </p>
      <p className="pp-subtitulo">Toque para continuar</p>
    </div>
  );
}

function TelaDaFase() {
  const { estado } = usePapelito();
  switch (estado.fase.tipo) {
    case 'preparando':
      return <Preparacao />;
    case 'roleta':
      return <Roleta />;
    case 'abertura':
      return <AberturaDaRodada />;
    case 'chamada':
      // Por quem é chamado também: na sala, passar a vez troca a pessoa na mesma chamada.
      return <Chamada key={`${estado.turnos.length}-${estado.fase.retomar ? 'r' : 'n'}-${quemDaADica(estado)}`} />;
    case 'turno':
      return <Turno />;
    case 'resumo':
      return <Resumo key={estado.turnos.length} />;
    case 'fimDeRodada':
      return <FimDeRodada key={estado.rodada} />;
    case 'empate':
      return <Empate />;
    case 'vitoria':
      return <Vitoria />;
  }
}

/* ------------------------------------------------------------------ [1] Abertura */

function Abertura({ temSave, descartou, comecar, sair }: { temSave: boolean; descartou: boolean; comecar: (novo: boolean) => void; sair: () => void }) {
  return (
    <div className="pp-sala">
      <img src={logo} alt="Papelito" className="pp-entrar" style={{ width: 'min(88vw, 460px)', height: 'auto' }} />
      <p className="pp-subtitulo">As mesmas palavras em 4 rodadas, cada vez com regras mais apertadas.</p>
      {descartou && <p className="pp-aviso">Não deu para continuar a partida anterior.</p>}
      <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 420 }}>
        {temSave && (
          <button type="button" className="pp-botao pp-botao-principal" onClick={() => comecar(false)}>
            Continuar partida
          </button>
        )}
        <button
          type="button"
          className={`pp-botao ${temSave ? '' : 'pp-botao-principal'}`}
          onClick={() => {
            if (temSave && !window.confirm('Começar outra? A partida salva será apagada.')) return;
            comecar(true);
          }}
        >
          Nova partida
        </button>
        <button type="button" className="pp-link" onClick={sair}>
          Voltar ao catálogo
        </button>
      </div>
    </div>
  );
}

function AvisoTemporario({ mensagem }: { mensagem: string }) {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisivel(false), 3500);
    return () => clearTimeout(t);
  }, []);
  if (!visivel) return null;
  return (
    <p className="pp-aviso pp-entrar" role="alert" style={{ position: 'fixed', left: 16, right: 16, bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: 40 }}>
      {mensagem}
    </p>
  );
}

export default comReact(Papelito);
