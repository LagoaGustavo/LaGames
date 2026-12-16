/**
 * Preparação (design, telas 2 a 9): configurar, passar o celular, escolher o
 * time, nome, escrever os papelitos, jogar no pote e fechar o pote.
 * O que está sendo escrito vive só aqui (nunca vai para o estado nem para o save
 * antes de ir para o pote).
 *
 * Em vários celulares (docs/fase-3-papelito.md, seção 5), cada um no seu: (o anfitrião
 * configura) → time → escrever → revisar → jogar no pote → esperando os outros. Sem
 * "passe o celular" e sem pedir o nome (vem da sala). O anfitrião fecha o pote.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LIMITES, mesmoNome, nomeValido } from '../../../core/sala/contrato';
import { BotaoSegurar, Simbolo, classeDoTime, estiloDoJogador, tomDoPapel } from '../componentes';
import { NOMES_DOS_TIMES } from '../consultas';
import { nomeNaSala, souAnfitriao, usePapelito } from '../contexto';
import {
  MAX_TEMAS,
  MAX_TEXTO,
  PAPELITOS_POR_PESSOA,
  TEMPOS,
  TIMES,
  normalizar,
  papelitosPorPessoa,
  pendenciasParaFechar,
  proximoPapel,
  type Configuracao,
  type JogadorDoPapelito,
  type Tempo,
  type Time,
} from '../regras';
import { tocar, vibrar } from '../som';

/** Segundos por papelito por rodada, em média (para as estimativas de duração). */
const SEGUNDOS_POR_PAPELITO = 18;

function minutos(papelitos: number): number {
  return Math.max(1, Math.round((papelitos * 4 * SEGUNDOS_POR_PAPELITO) / 60));
}

type Etapa = 'config' | 'temas' | 'passe' | 'time' | 'nome' | 'escrevendo' | 'revisar' | 'fechar';

interface Rascunho {
  time?: Time;
  nome: string;
  /** Na revanche, quem já existe escreve de novo. */
  jogador?: JogadorDoPapelito;
  palavras: string[];
}

const RASCUNHO_VAZIO: Rascunho = { nome: '', palavras: [] };

export function Preparacao() {
  const { online } = usePapelito();
  return online ? <PreparacaoNaSala /> : <PreparacaoLocal />;
}

/** Um celular: o celular passa de mão em mão. */
function PreparacaoLocal() {
  const { estado } = usePapelito();
  const [etapa, setEtapa] = useState<Etapa>(() => (estado.escreveram.length > 0 || estado.jogadores.length > 0 ? 'passe' : 'config'));
  const [rascunho, setRascunho] = useState<Rascunho>(RASCUNHO_VAZIO);
  const [config, setConfig] = useState<Configuracao>(estado.config);

  const recomecar = () => {
    setRascunho(RASCUNHO_VAZIO);
    setEtapa('passe');
  };

  switch (etapa) {
    case 'config':
      return <Configurar config={config} mudar={setConfig} avancar={(c) => setEtapa(c.modo === 'tematico' ? 'temas' : 'passe')} />;
    case 'temas':
      return <Temas config={config} mudar={setConfig} avancar={() => setEtapa('passe')} voltar={() => setEtapa('config')} />;
    case 'passe':
      return (
        <Passe
          sou={(jogador) => {
            if (jogador) {
              setRascunho({ nome: jogador.nome, time: jogador.time, jogador, palavras: [] });
              setEtapa('escrevendo');
            } else {
              setRascunho(RASCUNHO_VAZIO);
              setEtapa('time');
            }
          }}
          fechar={() => setEtapa('fechar')}
        />
      );
    case 'time':
      return (
        <EscolherTime
          escolher={(time) => {
            setRascunho((r) => ({ ...r, time }));
            setEtapa('nome');
          }}
          desistir={recomecar}
        />
      );
    case 'nome':
      return (
        <Nome
          time={rascunho.time!}
          confirmar={(nome) => {
            setRascunho((r) => ({ ...r, nome }));
            setEtapa('escrevendo');
          }}
          desistir={recomecar}
        />
      );
    case 'escrevendo':
      return (
        <Escrever
          rascunho={rascunho}
          concluir={(palavras) => {
            setRascunho((r) => ({ ...r, palavras }));
            setEtapa('revisar');
          }}
          desistir={recomecar}
        />
      );
    case 'revisar':
      return <JogarNoPote rascunho={rascunho} editar={() => setEtapa('escrevendo')} pronto={recomecar} />;
    case 'fechar':
      return <FecharPote voltar={() => setEtapa('passe')} />;
  }
}

/* ------------------------------------------------------------------ [2] Configuração */

function Configurar({ config, mudar, avancar }: { config: Configuracao; mudar: (c: Configuracao) => void; avancar: (c: Configuracao) => void }) {
  const { enviar, preferencias, mudarPreferencias } = usePapelito();
  const [maisOpcoes, setMaisOpcoes] = useState(false);
  const vibraAqui = 'vibrate' in navigator;

  return (
    <div className="pp-mao">
      <h1 className="pp-titulo">Nova partida</h1>

      <section>
        <p className="pp-subtitulo">Tempo por turno</p>
        <div className="pp-escolhas">
          {TEMPOS.map((t: Tempo) => (
            <button key={t} type="button" className="pp-escolha" aria-pressed={config.tempo === t} onClick={() => mudar({ ...config, tempo: t })}>
              {t} s
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="pp-subtitulo">Modo</p>
        <div className="pp-escolhas">
          <button type="button" className="pp-escolha" aria-pressed={config.modo === 'normal'} onClick={() => mudar({ ...config, modo: 'normal' })}>
            Normal
          </button>
          <button type="button" className="pp-escolha" aria-pressed={config.modo === 'tematico'} onClick={() => mudar({ ...config, modo: 'tematico' })}>
            Temático
          </button>
        </div>
      </section>

      {config.modo === 'normal' && (
        <section>
          <p className="pp-subtitulo">Papelitos por pessoa · ≈ {minutos(config.porPessoa)} min por jogador</p>
          <div className="pp-escolhas">
            {Array.from({ length: PAPELITOS_POR_PESSOA.max - PAPELITOS_POR_PESSOA.min + 1 }, (_, i) => i + PAPELITOS_POR_PESSOA.min).map((n) => (
              <button key={n} type="button" className="pp-escolha" aria-pressed={config.porPessoa === n} onClick={() => mudar({ ...config, porPessoa: n })}>
                {n}
              </button>
            ))}
          </div>
        </section>
      )}

      <button type="button" className="pp-link" onClick={() => setMaisOpcoes((v) => !v)}>
        {maisOpcoes ? 'Menos opções' : 'Mais opções'}
      </button>
      {maisOpcoes && <OpcoesDeSom preferencias={preferencias} mudar={mudarPreferencias} vibraAqui={vibraAqui} />}

      <div style={{ flex: 1 }} />
      <button
        type="button"
        className="pp-botao pp-botao-principal"
        onClick={() => {
          if (config.modo === 'tematico') return avancar(config);
          if (enviar({ tipo: 'configurar', ...config, temas: [] })) avancar(config);
        }}
      >
        {config.modo === 'tematico' ? 'Criar os temas' : 'Começar a escrever'}
      </button>
    </div>
  );
}

export function OpcoesDeSom({
  preferencias,
  mudar,
  vibraAqui,
}: {
  preferencias: ReturnType<typeof usePapelito>['preferencias'];
  mudar: ReturnType<typeof usePapelito>['mudarPreferencias'];
  vibraAqui: boolean;
}) {
  const alternar = (rotulo: string, ligado: boolean, aoMudar: () => void) => (
    <button type="button" className="pp-escolha" aria-pressed={ligado} onClick={aoMudar} style={{ minHeight: 44 }}>
      {rotulo}: {ligado ? 'ligado' : 'desligado'}
    </button>
  );
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {alternar('Som', preferencias.som, () => mudar({ som: !preferencias.som }))}
      {alternar('Tique do cronômetro', preferencias.tique, () => mudar({ tique: !preferencias.tique }))}
      {vibraAqui && alternar('Vibração', preferencias.vibracao, () => mudar({ vibracao: !preferencias.vibracao }))}
      {alternar('Efeitos completos', preferencias.efeitos === 'completos', () => mudar({ efeitos: preferencias.efeitos === 'completos' ? 'reduzidos' : 'completos' }))}
      {alternar('Som no iPhone em silencioso', preferencias.noSilencioso, () => mudar({ noSilencioso: !preferencias.noSilencioso }))}
      <p className="pp-subtitulo" style={{ fontSize: '0.85rem' }}>
        No iPhone, o som no silencioso pausa a música que estiver tocando neste celular.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ [3] Temas */

const SUGESTOES_DE_TEMAS = ['um animal', 'um filme', 'alguém famoso', 'uma comida', 'uma profissão', 'um lugar', 'um objeto', 'uma música'];

function Temas({ config, mudar, avancar, voltar }: { config: Configuracao; mudar: (c: Configuracao) => void; avancar: () => void; voltar: () => void }) {
  const { enviar } = usePapelito();
  const [novo, setNovo] = useState('');
  const adicionar = (tema: string) => {
    const limpo = tema.trim().replace(/\s+/g, ' ');
    if (!limpo || limpo.length > MAX_TEXTO || config.temas.length >= MAX_TEMAS) return;
    if (config.temas.some((t) => normalizar(t) === normalizar(limpo))) return;
    mudar({ ...config, temas: [...config.temas, limpo] });
    setNovo('');
  };

  return (
    <div className="pp-mao">
      <h1 className="pp-titulo">Temas</h1>
      <p className="pp-subtitulo">
        Cada pessoa escreve uma palavra por tema. Os temas ficam secretos no jogo.
        {config.temas.length > 0 && ` · ≈ ${minutos(config.temas.length)} min por jogador`}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          adicionar(novo);
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input className="campo" style={{ flex: 1, textAlign: 'left' }} placeholder="Ex.: uma profissão" value={novo} maxLength={MAX_TEXTO} enterKeyHint="done" onChange={(e) => setNovo(e.target.value)} />
        <button type="submit" className="pp-botao">
          +
        </button>
      </form>
      <div className="pp-lista-papelitos" style={{ justifyContent: 'flex-start' }}>
        {config.temas.map((tema) => (
          <span key={tema} className="pp-mini">
            {tema}
            <button type="button" aria-label={`Tirar ${tema}`} onClick={() => mudar({ ...config, temas: config.temas.filter((t) => t !== tema) })}>
              ✕
            </button>
          </span>
        ))}
      </div>
      <div className="pp-lista-papelitos" style={{ justifyContent: 'flex-start' }}>
        {SUGESTOES_DE_TEMAS.filter((s) => !config.temas.includes(s)).map((s) => (
          <button key={s} type="button" className="pp-link" onClick={() => adicionar(s)}>
            + {s}
          </button>
        ))}
      </div>
      <div style={{ flex: 1 }} />
      <button type="button" className="pp-link" onClick={voltar}>
        Voltar
      </button>
      <button type="button" className="pp-botao pp-botao-principal" disabled={config.temas.length === 0} onClick={() => enviar({ tipo: 'configurar', ...config }) && avancar()}>
        Começar a escrever
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ [4] Passe */

function Passe({ sou, fechar }: { sou: (jogador?: JogadorDoPapelito) => void; fechar: () => void }) {
  const { estado } = usePapelito();
  const pessoas = estado.escreveram.length;
  const pendencias = pendenciasParaFechar(estado);
  const podeFechar = pessoas >= 4 && pendencias.length === 0;
  // Revanche: quem jogou a partida anterior e ainda não escreveu nesta.
  const daRevanche = estado.jogadores.filter((j) => !estado.escreveram.includes(j.id));

  return (
    <div className="pp-sala">
      <p className="pp-subtitulo">Passe o celular para quem vai escrever</p>
      <div className="pp-pula" style={{ fontSize: '4rem' }} aria-hidden>
        🫙
      </div>
      <h1 className="pp-titulo">
        {estado.papelitos.length} papelitos no pote
      </h1>
      <p className="pp-subtitulo">
        {pessoas} {pessoas === 1 ? 'pessoa já escreveu' : 'pessoas já escreveram'}
      </p>

      {daRevanche.length > 0 ? (
        <div style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 420 }}>
          {daRevanche.map((j) => (
            <button key={j.id} type="button" className={`pp-botao pp-botao-time ${classeDoTime(j.time)}`} onClick={() => sou(j)}>
              <Simbolo time={j.time} /> Sou {j.nome}
            </button>
          ))}
          <button type="button" className="pp-botao" onClick={() => sou()}>
            Sou novo
          </button>
        </div>
      ) : (
        <button type="button" className="pp-botao pp-botao-principal" style={{ width: '100%', maxWidth: 420 }} onClick={() => sou()}>
          Sou o próximo
        </button>
      )}

      {pessoas >= 2 && (
        <button type="button" className="pp-link" onClick={fechar}>
          {podeFechar ? 'Todos escreveram? Fechar o pote' : 'Ver quem já está no pote'}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ [5] Escolher time */

function EscolherTime({ escolher, desistir, topo }: { escolher: (time: Time) => void; desistir?: () => void; topo?: ReactNode }) {
  const { estado, online } = usePapelito();
  const doTime = (time: Time) => estado.jogadores.filter((j) => j.time === time && estado.escreveram.includes(j.id));
  const quantos = (time: Time) => doTime(time).length;
  return (
    <div className="pp-mao">
      {topo}
      <h1 className="pp-titulo">Seu time</h1>
      <p className="pp-subtitulo">O time escolhido é definitivo.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, flex: 1 }}>
        {TIMES.map((time) => {
          const n = quantos(time);
          return (
            <button key={time} type="button" className={`pp-botao pp-botao-time ${classeDoTime(time)}`} style={{ minHeight: 140, display: 'grid', gap: 4 }} onClick={() => escolher(time)}>
              <Simbolo time={time} tamanho="3rem" />
              <span>{NOMES_DOS_TIMES[time]}</span>
              <small>{n === 0 ? 'ninguém ainda' : n === 1 ? 'tem 1 · precisa de mais 1' : `tem ${n}`}</small>
              {online && n > 0 && <small style={{ overflowWrap: 'anywhere' }}>{doTime(time).map((j) => j.nome).join(', ')}</small>}
            </button>
          );
        })}
      </div>
      {desistir && (
        <button type="button" className="pp-link" onClick={desistir}>
          Desistir de escrever
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ [6] Nome */

function Nome({ time, confirmar, desistir }: { time: Time; confirmar: (nome: string) => void; desistir: () => void }) {
  const { estado } = usePapelito();
  const [nome, setNome] = useState('');
  const repetido = estado.jogadores.find((j) => mesmoNome(j.nome, nome));
  const valido = nomeValido(nome) && !repetido;
  return (
    <form
      className={`pp-mao ${classeDoTime(time)}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (valido) confirmar(nome.trim().replace(/\s+/g, ' '));
      }}
    >
      <span className="pp-selo-time" style={{ alignSelf: 'flex-start' }}>
        <Simbolo time={time} /> {NOMES_DOS_TIMES[time]}
      </span>
      <h1 className="pp-titulo">Seu nome</h1>
      <p className="pp-subtitulo">Ele aparece gigante quando for a sua vez.</p>
      <input
        className="campo"
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="words"
        spellCheck={false}
        maxLength={LIMITES.nome}
        enterKeyHint="next"
        placeholder="Como te chamam?"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        style={{ maxWidth: 'none', fontSize: '1.6rem' }}
      />
      {repetido && <p className="pp-aviso">Já tem {repetido.nome} na partida. Coloque a inicial do sobrenome.</p>}
      <div style={{ flex: 1 }} />
      <button type="button" className="pp-link" onClick={desistir}>
        Desistir de escrever
      </button>
      <button type="submit" className="pp-botao pp-botao-time" disabled={!valido}>
        Continuar
      </button>
    </form>
  );
}

/* ------------------------------------------------------------------ [7] Escrever papelitos */

const CATEGORIAS = ['algo da cozinha', 'um bicho', 'alguém famoso', 'um filme', 'uma profissão', 'um esporte', 'um lugar', 'algo da praia', 'um personagem', 'uma comida', 'um objeto da casa', 'uma música', 'um meio de transporte', 'algo da escola'];

/** A lista com `total` papelitos: corta o que sobra, completa com papelitos em branco. */
function ajustarQuantidade(palavras: readonly string[], total: number): string[] {
  return palavras.length >= total ? palavras.slice(0, total) : [...palavras, ...Array<string>(total - palavras.length).fill('')];
}

function Escrever({
  rascunho,
  concluir,
  desistir,
  rotuloDesistir = 'Desistir',
}: {
  rascunho: Rascunho;
  concluir: (palavras: string[]) => void;
  desistir?: () => void;
  rotuloDesistir?: string;
}) {
  const { estado, online } = usePapelito();
  const total = papelitosPorPessoa(estado.config);
  // Na sala, a quantidade pode ter mudado depois de escrever: guarda o que já foi escrito.
  const [palavras, setPalavras] = useState<string[]>(() => ajustarQuantidade(rascunho.palavras, total));
  const [indice, setIndice] = useState(0);
  const [dica, setDica] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const atual = palavras[indice] ?? '';
  const limpo = atual.trim();
  const repetida = limpo !== '' && palavras.some((p, i) => i !== indice && normalizar(p) === normalizar(limpo));
  const tema = estado.config.modo === 'tematico' ? estado.config.temas[indice] : null;
  const papel = rascunho.jogador?.papel ?? proximoPapel(estado.jogadores);

  useEffect(() => {
    campo.current?.focus();
    setDica(null);
  }, [indice]);

  // Na sala, o anfitrião pode mudar a quantidade enquanto os outros já escrevem (até alguém
  // jogar no pote): a lista acompanha. No modo um celular, nunca muda aqui.
  useEffect(() => {
    if (palavras.length === total) return;
    setPalavras((atuais) => ajustarQuantidade(atuais, total));
    setIndice((i) => Math.min(i, total - 1));
  }, [total, palavras.length]);

  const proximo = () => {
    if (!limpo || repetida) return;
    tocar('papel');
    if (indice + 1 < total) setIndice(indice + 1);
    else concluir(palavras.map((p) => p.trim().replace(/\s+/g, ' ')));
  };

  return (
    <div className="pp-mao">
      <p className="pp-subtitulo">
        {online && rascunho.time && (
          <span className={classeDoTime(rascunho.time)} style={{ color: 'var(--time)' }}>
            <Simbolo time={rascunho.time} />{' '}
          </span>
        )}
        {rascunho.nome} · Papelito {indice + 1} de {total}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          proximo();
        }}
      >
        <div key={indice} className="pp-bilhete pp-entrar" style={{ ...estiloDoJogador({ id: '', nome: '', time: 'quadrado', papel }), padding: '28px 20px' }}>
          {tema && <p style={{ margin: '0 0 8px', fontWeight: 800, opacity: 0.7 }}>Tema: {tema}</p>}
          <input
            ref={campo}
            name={`papelito-${papel}-${indice}`}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="sentences"
            spellCheck={false}
            enterKeyHint={indice + 1 < total ? 'next' : 'done'}
            maxLength={MAX_TEXTO}
            value={atual}
            placeholder="Escreva aqui"
            aria-label={`Papelito ${indice + 1}`}
            onChange={(e) => setPalavras(palavras.map((p, i) => (i === indice ? e.target.value : p)))}
            style={{ width: '100%', border: 0, background: 'transparent', color: 'var(--tinta)', font: 'inherit', fontSize: '2rem', fontWeight: 900, textAlign: 'center', outline: 'none' }}
          />
          {atual.length > MAX_TEXTO - 8 && <p style={{ margin: '6px 0 0', textAlign: 'center', fontSize: '0.8rem' }}>{MAX_TEXTO - atual.length} letras</p>}
        </div>
      </form>
      {repetida && <p className="pp-aviso">Você já escreveu essa.</p>}
      {dica && <p className="pp-subtitulo" style={{ textAlign: 'center' }}>Que tal {dica}?</p>}

      <div className="pp-lista-papelitos" aria-hidden>
        {palavras.map((p, i) => (
          <span key={i} className="pp-mini" style={{ background: i < indice || (i === indice && p.trim()) ? tomDoPapel(papel) : 'var(--superficie)', width: 34, height: 22, padding: 0 }} />
        ))}
      </div>

      <div style={{ flex: 1 }} />
      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
        {indice > 0 ? (
          <button type="button" className="pp-link" onClick={() => setIndice(indice - 1)}>
            ← Anterior
          </button>
        ) : desistir ? (
          <button type="button" className="pp-link" onClick={desistir}>
            {rotuloDesistir}
          </button>
        ) : (
          <span />
        )}
        {!tema && (
          <button type="button" className="pp-link" onClick={() => setDica(CATEGORIAS[Math.floor(Math.random() * CATEGORIAS.length)])}>
            Travou? 🎲
          </button>
        )}
      </div>
      <button type="button" className="pp-botao pp-botao-papel" disabled={!limpo || repetida} onClick={proximo}>
        {indice + 1 < total ? 'Próximo' : 'Revisar'}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ [8] Jogar no pote */

function JogarNoPote({ rascunho, editar, pronto }: { rascunho: Rascunho; editar: () => void; pronto: () => void }) {
  const { estado, enviar, online } = usePapelito();
  const papel = rascunho.jogador?.papel ?? proximoPapel(estado.jogadores);
  return (
    <div className="pp-mao">
      <h1 className="pp-titulo">Seus papelitos</h1>
      <p className="pp-subtitulo">Só você está vendo. Depois de jogar no pote, ninguém vê mais.</p>
      <div className="pp-lista-papelitos" style={{ justifyContent: 'flex-start' }}>
        {rascunho.palavras.map((p, i) => (
          <span key={i} className="pp-mini pp-entrar" style={{ ...estiloDoJogador({ id: '', nome: '', time: 'quadrado', papel }), animationDelay: `${i * 70}ms` }}>
            {p}
          </span>
        ))}
      </div>
      <div style={{ flex: 1 }} />
      <button type="button" className="pp-link" onClick={editar}>
        Mudar algum papelito
      </button>
      <BotaoSegurar
        ms={1200}
        aoConfirmar={() => {
          // Na sala, o nome vem da sala e quem escreve é quem mandou (sem nome nem jogador).
          const aceito = online
            ? enviar({ tipo: 'escrever', nome: '', time: rascunho.time!, palavras: rascunho.palavras })
            : enviar({ tipo: 'escrever', nome: rascunho.nome, time: rascunho.time!, palavras: rascunho.palavras, ...(rascunho.jogador && { jogador: rascunho.jogador.id }) });
          if (!aceito) return;
          rascunho.palavras.forEach((_, i) => setTimeout(() => tocar('plop'), i * 110));
          vibrar('curta');
          pronto();
        }}
      >
        SEGURE PARA DOBRAR E JOGAR NO POTE
      </BotaoSegurar>
    </div>
  );
}

/* ------------------------------------------------------------------ [9] Fechar o pote */

function FecharPote({ voltar }: { voltar: () => void }) {
  const { estado, enviar } = usePapelito();
  const jogadores = estado.jogadores.filter((j) => estado.escreveram.includes(j.id));
  const pendencias = pendenciasParaFechar(estado);
  const unicos = new Set(estado.papelitos.map((p) => normalizar(p.texto))).size;

  return (
    <div className="pp-mao">
      <h1 className="pp-titulo">Fechar o pote</h1>
      <p className="pp-subtitulo">
        {unicos} papelitos de {jogadores.length} jogadores · ≈ {minutos(unicos)} min
      </p>
      <div style={{ display: 'grid', gap: 10 }}>
        {TIMES.filter((t) => jogadores.some((j) => j.time === t)).map((time) => {
          const doTime = jogadores.filter((j) => j.time === time);
          return (
            <div key={time} className={`pp-barra ${classeDoTime(time)}`} style={{ flexWrap: 'wrap', fontSize: '1rem' }}>
              <Simbolo time={time} />
              <span>{doTime.map((j) => j.nome).join(', ')}</span>
              {doTime.length < 2 && <small>falta mais 1</small>}
            </div>
          );
        })}
      </div>
      {pendencias.length > 0 && (
        <p className="pp-aviso">
          {pendencias.some((p) => p.startsWith('time:'))
            ? 'Todo time precisa de pelo menos 2 pessoas: falta alguém escrever.'
            : 'São precisos pelo menos 2 times.'}
        </p>
      )}
      <p className="pp-subtitulo">4 rodadas, as mesmas palavras. Vence quem acertar mais.</p>
      <div style={{ flex: 1 }} />
      <button type="button" className="pp-link" onClick={voltar}>
        Voltar (ainda falta gente)
      </button>
      {pendencias.length === 0 && (
        <BotaoSegurar
          ms={1500}
          aoConfirmar={() => {
            if (enviar({ tipo: 'fecharPote' })) {
              tocar('toc');
              vibrar('curta');
            }
          }}
        >
          SEGURE PARA FECHAR O POTE
        </BotaoSegurar>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Vários celulares */

type EtapaNaSala = 'config' | 'temas' | 'time' | 'escrevendo' | 'revisar' | 'enviando' | 'fechar';

/** Cada um no seu celular. Quem já jogou no pote espera os outros (e o anfitrião fecha). */
function PreparacaoNaSala() {
  const contexto = usePapelito();
  const { estado, eu } = contexto;
  const anfitriao = souAnfitriao(contexto);
  // Na revanche, quem já jogou a partida anterior escreve de novo, no mesmo time.
  const jaJogava = estado.jogadores.find((j) => j.id === eu);
  const escrevi = estado.escreveram.includes(eu);
  const ninguemEscreveu = estado.escreveram.length === 0;
  const depoisDaConfig: EtapaNaSala = jaJogava ? 'escrevendo' : 'time';

  const [etapa, setEtapa] = useState<EtapaNaSala>(() => (anfitriao && ninguemEscreveu ? 'config' : depoisDaConfig));
  const [rascunho, setRascunho] = useState<Rascunho>(() => ({ nome: nomeNaSala(contexto, eu), time: jaJogava?.time, jogador: jaJogava, palavras: [] }));
  const [config, setConfig] = useState<Configuracao>(estado.config);

  if (escrevi) return <EsperandoOsOutros />;
  // Antes de o anfitrião confirmar a configuração, ninguém escreve (a regra recusa).
  const esperandoConfig = estado.configurada === false;
  if (!anfitriao && esperandoConfig) return <EsperandoConfiguracao />;
  // O anfitrião pode só organizar (e assistir): vê quem escreveu e fecha o pote sem escrever.
  if (anfitriao && etapa === 'fechar') return <EsperandoOsOutros voltar={() => setEtapa(depoisDaConfig)} />;

  // A configuração só muda até alguém jogar no pote, e só pelo anfitrião.
  let atual = etapa;
  if ((atual === 'config' || atual === 'temas') && (!anfitriao || !ninguemEscreveu)) atual = depoisDaConfig;
  // Virou anfitrião (o anterior saiu) com a partida ainda sem configuração: configura.
  if (anfitriao && esperandoConfig && atual !== 'config' && atual !== 'temas') atual = 'config';
  // A quantidade mudou depois de escrever: volta a escrever (a lista se ajusta).
  if (atual === 'revisar' && rascunho.palavras.length !== papelitosPorPessoa(estado.config)) atual = 'escrevendo';

  const topo = (
    <ResumoDaConfig
      mudar={anfitriao && ninguemEscreveu ? () => setEtapa('config') : undefined}
      verPote={anfitriao && !ninguemEscreveu ? () => setEtapa('fechar') : undefined}
    />
  );

  switch (atual) {
    case 'config':
      return <Configurar config={config} mudar={setConfig} avancar={(c) => setEtapa(c.modo === 'tematico' ? 'temas' : depoisDaConfig)} />;
    case 'temas':
      return <Temas config={config} mudar={setConfig} avancar={() => setEtapa(depoisDaConfig)} voltar={() => setEtapa('config')} />;
    case 'time':
      return (
        <EscolherTime
          topo={topo}
          escolher={(time) => {
            setRascunho((r) => ({ ...r, time }));
            setEtapa('escrevendo');
          }}
        />
      );
    case 'escrevendo':
      return (
        <Escrever
          rascunho={rascunho}
          concluir={(palavras) => {
            setRascunho((r) => ({ ...r, palavras }));
            setEtapa('revisar');
          }}
          // Quem ainda não tem time pode trocar a escolha até jogar no pote.
          desistir={jaJogava ? undefined : () => setEtapa('time')}
          rotuloDesistir="Trocar de time"
        />
      );
    case 'revisar':
      return <JogarNoPote rascunho={rascunho} editar={() => setEtapa('escrevendo')} pronto={() => setEtapa('enviando')} />;
    case 'enviando':
      return <Enviando tentarDeNovo={() => setEtapa('revisar')} />;
  }
}

/** A configuração escolhida pelo anfitrião (quem não é anfitrião não configura, só vê). */
function ResumoDaConfig({ mudar, verPote }: { mudar?: () => void; verPote?: () => void }) {
  const contexto = usePapelito();
  const { config, escreveram } = contexto.estado;
  const n = papelitosPorPessoa(config);
  return (
    <p className="pp-subtitulo">
      ⏱ {config.tempo} s por turno · {n} papelitos por pessoa{config.modo === 'tematico' ? ` · temas: ${config.temas.join(', ')}` : ''}
      {mudar ? (
        <>
          {' '}
          <button type="button" className="pp-link" style={{ padding: 4 }} onClick={mudar}>
            Mudar
          </button>
        </>
      ) : (
        !souAnfitriao(contexto) && escreveram.length === 0 && <> · {nomeNaSala(contexto, contexto.anfitriao)} (anfitrião) ainda pode mudar</>
      )}
      {verPote && (
        <>
          {' '}
          <button type="button" className="pp-link" style={{ padding: 4 }} onClick={verPote}>
            Ver quem já escreveu e fechar o pote
          </button>
        </>
      )}
    </p>
  );
}

/** Mandou para o pote e a sala ainda não confirmou (se recusar, o aviso aparece e dá para tentar de novo). */
function Enviando({ tentarDeNovo }: { tentarDeNovo: () => void }) {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDemorou(true), 5000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="pp-sala">
      <div className="pp-pula" style={{ fontSize: '4rem' }} aria-hidden>
        🫙
      </div>
      <p className="pp-subtitulo" role="status">
        {demorou ? 'Seus papelitos não entraram no pote.' : 'Jogando no pote…'}
      </p>
      {demorou && (
        <button type="button" className="pp-botao pp-botao-principal" onClick={tentarDeNovo}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}

/** Quem não é anfitrião, antes de a partida ser configurada: espera, vendo quem está na sala. */
function EsperandoConfiguracao() {
  const contexto = usePapelito();
  const { sala, eu, anfitriao } = contexto;
  return (
    <div className="pp-mao">
      <h1 className="pp-titulo">Quase lá</h1>
      <p className="pp-subtitulo">
        Esperando {nomeNaSala(contexto, anfitriao)} (anfitrião) configurar a partida. Assim que {nomeNaSala(contexto, anfitriao)} tocar em
        "Começar a escrever", você escolhe seu time e escreve seus papelitos.
      </p>
      <ul className="pp-pessoas">
        {sala.map((j) => (
          <li key={j.id} data-ausente={!j.conectado}>
            <span aria-label={j.conectado ? 'conectado' : 'desconectado'}>{j.conectado ? '●' : '○'}</span>
            <span>
              {j.nome}
              {j.id === eu && ' (você)'}
              {j.id === anfitriao && ' · anfitrião'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Esperando os outros: quem está na sala, com ✓ de quem já escreveu, o time de cada um e
 * quem está ○. O anfitrião fecha o pote (segurando); os outros esperam por ele.
 */
function EsperandoOsOutros({ voltar }: { voltar?: () => void } = {}) {
  const contexto = usePapelito();
  const { estado, enviar, sala, eu, anfitriao } = contexto;
  const fecha = souAnfitriao(contexto);
  const pendencias = pendenciasParaFechar(estado);
  const jogadores = estado.jogadores.filter((j) => estado.escreveram.includes(j.id));
  const faltam = sala.filter((j) => !estado.escreveram.includes(j.id));

  return (
    <div className="pp-mao">
      <h1 className="pp-titulo">Esperando os outros</h1>
      {voltar && (
        <div style={{ display: 'grid', gap: 10 }}>
          <p className="pp-subtitulo">Você ainda não escreveu: se fechar o pote assim, só assiste a esta partida.</p>
          <button type="button" className="pp-botao pp-botao-principal" onClick={voltar}>
            Escrever meus papelitos
          </button>
        </div>
      )}
      <p className="pp-subtitulo">
        {estado.escreveram.length} de {sala.length} já escreveram · {estado.papelitos.length} papelitos no pote
      </p>
      <ul className="pp-pessoas">
        {sala.map((j) => {
          const time = estado.jogadores.find((x) => x.id === j.id)?.time;
          const escreveu = estado.escreveram.includes(j.id);
          return (
            <li key={j.id} className={classeDoTime(time)} data-ausente={!j.conectado}>
              <span aria-label={j.conectado ? 'conectado' : 'desconectado'}>{j.conectado ? '●' : '○'}</span>
              <span>
                {j.nome}
                {j.id === eu && ' (você)'}
                {j.id === anfitriao && ' · anfitrião'}
              </span>
              {time && <Simbolo time={time} />}
              <span>{escreveu ? '✓' : 'escrevendo…'}</span>
            </li>
          );
        })}
      </ul>

      {fecha ? (
        <>
          <div style={{ display: 'grid', gap: 10 }}>
            {TIMES.filter((t) => jogadores.some((j) => j.time === t)).map((time) => {
              const doTime = jogadores.filter((j) => j.time === time);
              return (
                <div key={time} className={`pp-barra ${classeDoTime(time)}`} style={{ flexWrap: 'wrap', fontSize: '1rem' }}>
                  <Simbolo time={time} />
                  <span>{doTime.map((j) => j.nome).join(', ')}</span>
                  {doTime.length < 2 && <small>falta mais 1</small>}
                </div>
              );
            })}
          </div>
          {pendencias.length > 0 ? (
            <p className="pp-aviso">
              {pendencias.some((p) => p.startsWith('time:'))
                ? 'Todo time precisa de pelo menos 2 pessoas: falta alguém escrever.'
                : 'São precisos pelo menos 2 times.'}
            </p>
          ) : (
            faltam.length > 0 && <p className="pp-subtitulo">Quem não escrever antes de fechar o pote só assiste (entra na revanche).</p>
          )}
          <div style={{ flex: 1 }} />
          {pendencias.length === 0 && (
            <BotaoSegurar
              ms={1500}
              aoConfirmar={() => {
                enviar({ tipo: 'fecharPote' });
                tocar('toc');
                vibrar('curta');
              }}
            >
              SEGURE PARA FECHAR O POTE
            </BotaoSegurar>
          )}
        </>
      ) : (
        <>
          <div style={{ flex: 1 }} />
          <p className="pp-subtitulo" style={{ textAlign: 'center' }}>
            Esperando {nomeNaSala(contexto, anfitriao)} (anfitrião) fechar o pote.
          </p>
        </>
      )}
    </div>
  );
}
