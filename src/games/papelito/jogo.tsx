/**
 * Papelito — modo um aparelho (docs/fase-2-papelito.md).
 *
 * Liga as regras puras (regras.ts) a uma partida local salva a cada ação, e
 * escolhe a tela pela fase do estado. O "voltar" do celular abre a pausa; o app
 * saindo da tela no meio do turno pausa sozinho; todo toque destrava o som.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Kit } from '../../core/jogo';
import { AUTOR_LOCAL, criarPartidaLocal, type PartidaLocal } from '../../core/partida-local';
import { comReact, usePartidaLocal } from '../../core/react';
import { liberarTela, manterTelaAcesa } from './componentes';
import { resumoDoSave } from './consultas';
import { Contexto, usePapelito, type ContextoDoPapelito } from './contexto';
import { registrarFontes } from './fontes';
import logo from './logo-completo.svg';
import { gravarPreferencias, lerPreferencias, movimentoReduzido, type Preferencias } from './preferencias';
import { lerSave, regrasDoPapelito, type AcaoDoPapelito, type EstadoDoPapelito } from './regras';
import { definirPreferenciasDeSom, definirVibracao, desligarSom, destravarSom } from './som';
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

function Papelito({ kit }: { kit: Kit }) {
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
  const [preferencias, setPreferencias] = useState<Preferencias>(lerPreferencias);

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

  useEffect(() => registrarFontes(), []);

  useEffect(() => {
    definirPreferenciasDeSom({ ligado: preferencias.som, tique: preferencias.tique, noSilencioso: preferencias.noSilencioso });
    definirVibracao(preferencias.vibracao);
  }, [preferencias]);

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

  // O navegador solta a "tela acesa" quando o app sai da tela: pede de novo ao voltar e a
  // cada toque (até a vitória, que libera a tela de propósito).
  useEffect(() => {
    if (!jogando) return;
    const reacender = () => {
      if (document.visibilityState === 'visible' && partida.atual.estado.fase.tipo !== 'vitoria') void manterTelaAcesa();
    };
    document.addEventListener('visibilitychange', reacender);
    window.addEventListener('pointerup', reacender, true);
    return () => {
      document.removeEventListener('visibilitychange', reacender);
      window.removeEventListener('pointerup', reacender, true);
    };
  }, [jogando, partida]);

  // Saiu do Papelito: solta a tela e fecha o áudio (a música de outro app volta).
  useEffect(
    () => () => {
      liberarTela();
      desligarSom();
    },
    [],
  );

  const contexto = useMemo<ContextoDoPapelito>(
    () => ({
      estado,
      enviar,
      preferencias,
      mudarPreferencias: (mudanca) =>
        setPreferencias((atual) => {
          const novas = { ...atual, ...mudanca };
          gravarPreferencias(novas);
          return novas;
        }),
      abrirPausa,
      pausado: pausa,
      sair: kit.sair,
      movimentoReduzido: movimentoReduzido(preferencias),
    }),
    [estado, enviar, preferencias, abrirPausa, pausa, kit.sair],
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
      return <Chamada key={`${estado.turnos.length}-${estado.fase.retomar ? 'r' : 'n'}`} />;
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
