/**
 * Telas entre os turnos (design, telas 10, 11, 12, 18 e 19): roleta, abertura
 * da rodada, chamada ("Passe para a Bia" + segure + 3-2-1), fim de rodada e empate.
 *
 * Em vários celulares: roleta, abertura e fim de rodada são iguais para todos (o primeiro
 * toque vale); a chamada muda com o papel (quem dá a dica segura para começar, os outros
 * veem quem vai dar a dica, e todos veem "Fulano saiu" quando ele está ○); a escolha do
 * empate é do anfitrião.
 */
import { useEffect, useRef, useState } from 'react';
import { BotaoSegurar, Placar, Simbolo, classeDoTime, estiloDoPapelito, manterTelaAcesa } from '../componentes';
import { FORMATOS, NOMES_DOS_TIMES, SIMBOLOS, nomeDaRodada, placarDaRodada, quemJogaAgora, quemVemDepois, timeDaVez, timeQueAbre } from '../consultas';
import { nomeNaSala, presente, souAnfitriao, usePapelito } from '../contexto';
import { RODADAS, TIMES, formatoDaRodada, motivoParaNaoPassarVez, ordemAtiva, type Formato, type Time } from '../regras';
import { tocar, vibrar } from '../som';

/** Quem só assiste não toca nos botões da partida (a sala recusaria). */
function Assistindo() {
  return <p className="pp-subtitulo">Você está assistindo esta partida.</p>;
}

/* ------------------------------------------------------------------ [10] Roleta */

export function Roleta() {
  const { estado, enviar, preferencias, mudarPreferencias, movimentoReduzido, papel } = usePapelito();
  const ordem = ordemAtiva(estado);
  const [revelados, setRevelados] = useState(0);
  const [girando, setGirando] = useState(!movimentoReduzido);
  const [destaque, setDestaque] = useState(0);
  const pulavel = preferencias.veterano;

  useEffect(() => {
    if (!girando) return;
    // Gira: passa pelas fatias cada vez mais devagar (3 a 4 s) e para no primeiro da ordem.
    const passos: number[] = [];
    let espera = 60;
    let t = 0;
    while (t < 3200) {
      passos.push(t);
      t += espera;
      espera *= 1.12;
    }
    const timers = passos.map((em, i) =>
      setTimeout(() => {
        // Conta para baixo até 0: o último tique é sempre o vencedor (ordem[0]), com
        // qualquer número de times. A roleta nunca "para" num time e anuncia outro.
        setDestaque(passos.length - 1 - i);
        tocar('roleta');
      }, em),
    );
    const fim = setTimeout(() => {
      setGirando(false);
      tocar('roletaFim');
      vibrar('curta');
    }, t);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(fim);
    };
  }, [girando]);

  useEffect(() => {
    if (girando || revelados >= ordem.length) return;
    const timer = setTimeout(() => {
      setRevelados((n) => n + 1);
      tocar('assinatura', { time: TIMES.indexOf(ordem[revelados]) });
    }, revelados === 0 ? 450 : 360);
    return () => clearTimeout(timer);
  }, [girando, revelados, ordem]);

  const pronto = !girando && revelados >= ordem.length;
  const timeEmDestaque: Time = girando ? ordem[destaque % ordem.length] : ordem[0];

  return (
    <div className={`pp-sala ${classeDoTime(timeEmDestaque)}`} onClick={() => pulavel && !pronto && (setGirando(false), setRevelados(ordem.length))}>
      <p className="pp-subtitulo">{estado.extra ? 'Rodada extra de desempate' : 'Quem começa?'}</p>
      <div className={girando ? '' : 'pp-entrar'} style={{ fontSize: '9rem', color: 'var(--time)', lineHeight: 1 }}>
        {SIMBOLOS[timeEmDestaque]}
      </div>
      <div style={{ display: 'flex', gap: 14, fontSize: '2.4rem', minHeight: '3rem' }}>
        {ordem.slice(0, revelados).map((time, i) => (
          <span key={time} className={`pp-entrar ${classeDoTime(time)}`} style={{ color: 'var(--time)' }}>
            {i > 0 && <span style={{ color: 'var(--texto-suave)', fontSize: '1.4rem' }}> → </span>}
            {SIMBOLOS[time]}
          </span>
        ))}
      </div>
      {pronto && (
        <>
          <p className="pp-titulo" style={{ fontSize: '1.8rem' }}>
            {NOMES_DOS_TIMES[ordem[0]]} começa!
          </p>
          {papel === 'assiste' ? (
            <Assistindo />
          ) : (
            <button
              type="button"
              className="pp-botao pp-botao-principal"
              onClick={() => {
                if (!preferencias.veterano) mudarPreferencias({ veterano: true });
                enviar({ tipo: 'comecar' });
              }}
            >
              Vamos lá
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ [11] Abertura da rodada */

const DICAS: Record<Formato, string> = {
  1: 'Prestem atenção: essas palavras vão voltar.',
  2: 'Uma palavra só. Nada de gestos.',
  3: 'Dica: apoie o celular virado para você.',
  4: 'Time da vez, de costas para quem dá a dica!',
};

const ICONES: Record<Formato, string> = { 1: '🗣️', 2: '☝️', 3: '🤹', 4: '🔊' };

export function AberturaDaRodada() {
  const { estado, enviar, online, papel } = usePapelito();
  const formato = formatoDaRodada(estado);
  const regra = FORMATOS[formato];
  const abre = timeQueAbre(estado);

  useEffect(() => {
    tocar('sting');
  }, []);

  return (
    <div className="pp-mao" style={{ justifyContent: 'center' }}>
      <div className="pp-bilhete pp-entrar" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3.5rem' }} aria-hidden>
          {ICONES[formato]}
        </div>
        <h1 className="pp-titulo pp-pula" style={{ color: 'var(--tinta)' }}>
          {nomeDaRodada(estado)}
        </h1>
        <p style={{ margin: '6px 0 0', opacity: 0.7 }}>
          {[1, 2, 3, 4]
            .filter((f) => f < formato && estado.rodada <= RODADAS)
            .map((f) => (
              <s key={f} style={{ marginRight: 8 }}>
                {ICONES[f as Formato]}
              </s>
            ))}
        </p>
      </div>
      <div style={{ display: 'grid', gap: 10, fontSize: '1.1rem' }}>
        <p style={{ margin: 0 }}>
          <strong style={{ color: '#7ee2a8' }}>Pode:</strong> {regra.pode}
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: '#ff9b9b' }}>Proibido:</strong> {regra.proibido}
        </p>
        <p className="pp-subtitulo">{DICAS[formato]}</p>
        <p className={classeDoTime(abre)} style={{ margin: 0 }}>
          <span className="pp-selo-time">
            <Simbolo time={abre} /> abre a rodada
          </span>{' '}
          <span className="pp-subtitulo">· cada rodada começa com um time diferente</span>
        </p>
        <p className="pp-subtitulo">Quem está de fora fiscaliza: gritem "falta!".</p>
      </div>
      {/* Em vários celulares, cada um lê no seu. */}
      {!online && (
        <p className="pp-subtitulo" style={{ textAlign: 'center' }}>
          📣 Leia em voz alta
        </p>
      )}
      {papel === 'assiste' ? (
        <Assistindo />
      ) : (
        <button type="button" className="pp-botao pp-botao-principal" onClick={() => enviar({ tipo: 'entendi' })}>
          Entendi
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ [12] Chamada */

export function Chamada() {
  const { papel } = usePapelito();
  return papel === 'dica' ? <ChamadaDaDica /> : <ChamadaDosOutros />;
}

/** Quem dá a dica (no modo um celular, sempre): "Passe para…" / "É a sua vez!" + segure + 3·2·1. */
function ChamadaDaDica() {
  const { estado, enviar, abrirPausa, pausado, online } = usePapelito();
  const time = timeDaVez(estado);
  const jogador = quemJogaAgora(estado);
  const depois = quemVemDepois(estado);
  const retomar = estado.fase.tipo === 'chamada' ? estado.fase.retomar : undefined;
  const [contagem, setContagem] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    // A assinatura do time toca uma vez por chamada.
    tocar('assinatura', { time: TIMES.indexOf(time) });
    vibrar('curta');
    const pendentes = timers.current;
    return () => pendentes.forEach(clearTimeout);
  }, [time]);

  // Pausa (o "voltar" do celular) ou app fora da tela durante o 3·2·1: a contagem
  // para e a chamada volta ao "segure para começar". O turno nunca começa escondido.
  useEffect(() => {
    const cancelar = () => {
      timers.current.forEach(clearTimeout);
      timers.current.length = 0; // a mesma lista que a limpeza de cima usa
      setContagem(null);
    };
    if (pausado) cancelar();
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden') cancelar();
    };
    document.addEventListener('visibilitychange', aoEsconder);
    return () => document.removeEventListener('visibilitychange', aoEsconder);
  }, [pausado]);

  const comecar = () => {
    // Pausa aberta (Enter no botão focado, ou o dedo solto depois do "voltar"): não começa.
    if (pausado) return;
    void manterTelaAcesa();
    [3, 2, 1].forEach((n, i) =>
      timers.current.push(
        setTimeout(() => {
          setContagem(n);
          tocar('contagem', { tom: i * 2 });
        }, i * 700),
      ),
    );
    timers.current.push(
      setTimeout(() => {
        tocar('ja');
        enviar({ tipo: 'comecarTurno' });
      }, 2100),
    );
    // Na sala, se o turno não começar (sem conexão, recusa), a chamada volta ao "segure"
    // em vez de ficar parada no 1. Começando, esta tela sai e o timer é limpo.
    if (online) timers.current.push(setTimeout(() => setContagem(null), 2100 + 4000));
  };

  if (contagem !== null) {
    return (
      <div className={`pp-sala pp-tomada ${classeDoTime(time)}`}>
        <div key={contagem} className="pp-entrar pp-segundos" style={{ fontSize: '12rem' }}>
          {contagem}
        </div>
      </div>
    );
  }

  const restantes = estado.pote.length;
  return (
    <div className={`pp-sala pp-tomada ${classeDoTime(time)}`}>
      <button type="button" className="pp-menu-botao" style={{ position: 'absolute', top: 12, left: 12 }} aria-label="Menu da partida" onClick={abrirPausa}>
        ≡
      </button>
      {online ? (
        <p className="pp-titulo pp-entrar" style={{ fontSize: 'clamp(1.8rem, 9vw, 2.6rem)' }}>
          É a sua vez!
        </p>
      ) : (
        <p className="pp-subtitulo" style={{ fontSize: '1.2rem' }}>
          {retomar ? 'Continua com' : 'Passe para'}
        </p>
      )}
      <h1
        className="pp-titulo pp-entrar"
        style={{
          // Gigante, mas nunca mais largo que a tela (nomes longos de uma palavra só).
          // O nome quebra nos espaços: o limite pela largura vale para a palavra mais longa.
          fontSize: `min(6.8rem, max(3.5rem, ${Math.max(9, 26 - jogador.nome.length)}vw), calc((100vw - 2rem) / ${(Math.max(...jogador.nome.trim().split(/\s+/).map((p) => p.length)) * 0.66).toFixed(2)}))`,
          overflowWrap: 'anywhere',
          maxWidth: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '0.25em',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <Simbolo time={time} />
        {jogador.nome}
      </h1>
      <p className="pp-subtitulo" style={{ fontSize: '1.05rem' }}>
        {retomar
          ? `Faltavam ${Math.ceil(retomar.restanteMs / 1000)} s`
          : restantes <= 3
            ? restantes === 1
              ? 'Último papelito!'
              : 'Últimos papelitos!'
            : `Depois: ${depois.nome} ${SIMBOLOS[depois.time]}`}
      </p>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <BotaoSegurar ms={700} aoConfirmar={comecar}>
          SEGURE PARA COMEÇAR
        </BotaoSegurar>
      </div>
    </div>
  );
}

/** O nome gigante da chamada: nunca mais largo que a tela (nomes longos de uma palavra só). */
function tamanhoDoNome(nome: string): string {
  return `min(6.8rem, max(3.5rem, ${Math.max(9, 26 - nome.length)}vw), calc((100vw - 2rem) / ${(Math.max(...nome.trim().split(/\s+/).map((p) => p.length)) * 0.66).toFixed(2)}))`;
}

/**
 * Vários celulares, quem não dá a dica: "Fulano vai dar a dica" na cor do time da vez.
 * Se Fulano está ○, todos veem "Fulano saiu", com Esperar e (quando a regra deixa) Passar a vez.
 */
function ChamadaDosOutros() {
  const contexto = usePapelito();
  const { estado, enviar, abrirPausa, papel, sala } = contexto;
  const time = timeDaVez(estado);
  const jogador = quemJogaAgora(estado);
  const retomar = estado.fase.tipo === 'chamada' ? estado.fase.retomar : undefined;
  const saiu = !presente(contexto, jogador.id);
  const [esperando, setEsperando] = useState(false);
  // "Passar a vez" só quando a regra deixa (mesma conta da ação); quem assiste não passa.
  const motivo = motivoParaNaoPassarVez(estado, sala);
  const podePassar = saiu && motivo === null && papel !== 'assiste';

  useEffect(() => {
    tocar('assinatura', { time: TIMES.indexOf(time) });
    vibrar('curta');
  }, [time]);

  // Voltou: se sair de novo, o aviso aparece de novo.
  useEffect(() => {
    if (!saiu) setEsperando(false);
  }, [saiu]);

  const menu = (
    <button type="button" className="pp-menu-botao" style={{ position: 'absolute', top: 12, left: 12 }} aria-label="Menu da partida" onClick={abrirPausa}>
      ≡
    </button>
  );
  const passar = () => enviar({ tipo: 'passarVez', jogador: jogador.id });

  if (saiu && !esperando) {
    return (
      <div className={`pp-sala pp-tomada ${classeDoTime(time)}`}>
        {menu}
        <p className="pp-subtitulo" style={{ fontSize: '1.2rem' }}>
          <Simbolo time={time} /> Era a vez de
        </p>
        <h1 className="pp-titulo pp-entrar" style={{ fontSize: tamanhoDoNome(jogador.nome), overflowWrap: 'anywhere', maxWidth: '100%' }}>
          {jogador.nome} saiu
        </h1>
        <p className="pp-subtitulo" style={{ fontSize: '1.05rem' }}>
          ○ O celular de {jogador.nome} está fora da sala. Quando ele abrir o app, o alarme toca.
        </p>
        <div style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 420 }}>
          <button type="button" className="pp-botao pp-botao-papel" onClick={() => setEsperando(true)}>
            Esperar {jogador.nome}
          </button>
          {podePassar ? (
            <button type="button" className="pp-botao" style={{ background: 'var(--tinta)', color: 'var(--papel)' }} onClick={passar}>
              Passar a vez
            </button>
          ) : (
            papel !== 'assiste' && motivo && motivo !== 'Isso não vale agora.' && <p className="pp-subtitulo">{motivo}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`pp-sala pp-tomada ${classeDoTime(time)}`}>
      {menu}
      <p className="pp-subtitulo" style={{ fontSize: '1.2rem' }}>
        {retomar ? 'Continua com' : papel === 'adivinha' ? 'Seu time! Quem dá a dica:' : `Vez do ${SIMBOLOS[time]} ${NOMES_DOS_TIMES[time]}`}
      </p>
      <h1
        className="pp-titulo pp-entrar"
        style={{
          fontSize: tamanhoDoNome(jogador.nome),
          overflowWrap: 'anywhere',
          maxWidth: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '0.25em',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <Simbolo time={time} />
        {jogador.nome}
      </h1>
      <p className="pp-subtitulo" style={{ fontSize: '1.2rem' }}>
        {retomar ? `Faltavam ${Math.ceil(retomar.restanteMs / 1000)} s` : 'vai dar a dica'}
      </p>
      <p className="pp-subtitulo">
        {papel === 'adivinha' ? 'Vocês adivinham. Fiquem de olho!' : papel === 'fiscaliza' ? 'Seu time fiscaliza: gritem "falta!".' : 'Você está assistindo esta partida.'}
      </p>
      {saiu && (
        <p className="pp-subtitulo">
          ○ {jogador.nome} saiu. Esperando…{' '}
          {podePassar && (
            <button type="button" className="pp-link" style={{ color: 'var(--tinta)' }} onClick={passar}>
              Passar a vez
            </button>
          )}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ [18] Fim de rodada */

export function FimDeRodada() {
  const { estado, enviar, papel } = usePapelito();
  const [vendoPalavras, setVendoPalavras] = useState(false);
  const daRodada = placarDaRodada(estado, estado.rodada);
  const ultimaNormal = estado.rodada === RODADAS && !estado.extra;
  const terminou = ultimaNormal || estado.extra !== null;

  if (vendoPalavras) {
    return (
      <div className="pp-mao">
        <h1 className="pp-titulo">Elas vão voltar</h1>
        <p className="pp-subtitulo">Com menos palavras. Decorem!</p>
        <div className="pp-lista-papelitos" style={{ overflowY: 'auto' }}>
          {/* Na sala, um papelito ainda escondido (não deveria haver, depois da rodada 1) fica de fora. */}
          {estado.papelitos.filter((p) => !p.oculto).map((p) => (
            <span key={p.id} className="pp-mini" style={estiloDoPapelito(estado, p)}>
              {p.texto}
            </span>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        {papel === 'assiste' ? (
          <Assistindo />
        ) : (
          <button type="button" className="pp-botao pp-botao-principal" onClick={() => enviar({ tipo: 'proximaRodada' })}>
            Continuar
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="pp-sala">
      <p className="pp-subtitulo">{estado.extra ? 'Fim da rodada extra' : `Fim da Rodada ${estado.rodada}`}</p>
      <h1 className="pp-titulo">Placar</h1>
      <Placar estado={estado} destaque={daRodada} />
      <p className="pp-subtitulo">"+N" é quanto cada time fez nesta rodada.</p>
      {papel === 'assiste' ? (
        estado.rodada === 1 && !estado.extra && (
          <button type="button" className="pp-link" onClick={() => setVendoPalavras(true)}>
            Ver as palavras
          </button>
        )
      ) : (
        <button
          type="button"
          className="pp-botao pp-botao-principal"
          onClick={() => {
            if (estado.rodada === 1 && !estado.extra) setVendoPalavras(true);
            else enviar({ tipo: 'proximaRodada' });
          }}
        >
          {terminou ? 'Ver o resultado' : 'Próxima rodada'}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ [19] Empate */

export function Empate() {
  const contexto = usePapelito();
  const { estado, enviar, anfitriao, papel } = contexto;
  const times = estado.fase.tipo === 'empate' ? estado.fase.times : [];
  const [escolhendo, setEscolhendo] = useState(false);
  // A escolha é do anfitrião. Se ele só assiste (entrou depois do pote fechado), a sala
  // recusaria a escolha dele: então qualquer jogador da partida escolhe (o primeiro vale).
  const donoJoga = !contexto.online || estado.jogadores.some((j) => j.id === anfitriao);
  const escolhe = papel !== 'assiste' && (donoJoga ? souAnfitriao(contexto) : true);
  return (
    <div className="pp-sala">
      <div style={{ fontSize: '4rem', display: 'flex', gap: 12 }}>
        {times.map((t) => (
          <span key={t} className={classeDoTime(t)} style={{ color: 'var(--time)' }}>
            {SIMBOLOS[t]}
          </span>
        ))}
      </div>
      <h1 className="pp-titulo">Empate!</h1>
      <p className="pp-subtitulo">{times.map((t) => NOMES_DOS_TIMES[t]).join(' e ')} estão empatados.</p>
      {!escolhe ? (
        <p className="pp-subtitulo">
          {donoJoga ? `Esperando ${nomeNaSala(contexto, anfitriao)} (anfitrião) escolher` : 'Esperando os jogadores escolherem'}: rodada extra ou aceitar o empate.
        </p>
      ) : escolhendo ? (
        <div style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 420 }}>
          {([1, 2, 3, 4] as Formato[]).map((f) => (
            <button key={f} type="button" className="pp-botao" onClick={() => enviar({ tipo: 'empate', escolha: 'extra', formato: f })}>
              {ICONES[f]} {FORMATOS[f].nome}
            </button>
          ))}
          <button type="button" className="pp-link" onClick={() => setEscolhendo(false)}>
            Voltar
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 420 }}>
          <button type="button" className="pp-botao pp-botao-principal" onClick={() => enviar({ tipo: 'empate', escolha: 'extra' })}>
            Rodada extra (formato sorteado)
          </button>
          <button type="button" className="pp-botao" onClick={() => setEscolhendo(true)}>
            Rodada extra (escolher o formato)
          </button>
          <button type="button" className="pp-link" onClick={() => enviar({ tipo: 'empate', escolha: 'aceitar' })}>
            Aceitar o empate
          </button>
        </div>
      )}
    </div>
  );
}
