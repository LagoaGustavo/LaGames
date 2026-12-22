import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { forcarAtualizacao } from '../core/atualizacao';
import { buscarJogo } from '../core/catalogo';
import type { Kit, Manifesto } from '../core/jogo';
import { corDaBarra } from './barra';
import { capturarVoltar, sairParaCatalogo } from '../core/rotas';
import { codigoValido } from '../core/sala/contrato';
import { ClienteDaSala } from '../net/cliente';
import {
  esquecerIdentidade,
  esquecerUltimaSala,
  identidadeDaSala,
  lembrarUltimaSala,
  salvarIdentidade,
  type Identidade,
} from '../net/identidade';
import { Hospedeiro } from './Hospedeiro';
import { PedirNome } from './PedirNome';
import { Tela } from './Tela';

/**
 * #/sala/:codigo — conecta na sala e monta o jogo dela (docs/fase-1-salas.md).
 *
 * Quem sou eu nesta sala: a identidade desta aba. Ela existe quando a pessoa
 * criou a sala, entrou pelo código, tocou em "Voltar para a sala" (nome
 * lembrado, chave nova: retoma o lugar pelo nome) ou recarregou a página.
 * Sem ela (abriu um link da sala), pergunta o nome.
 */
export function TelaDaSala({ codigo }: { codigo: string }) {
  const [identidade, setIdentidade] = useState<Identidade | null>(() => identidadeDaSala(codigo));
  const [erroDeNome, setErroDeNome] = useState<string | undefined>();

  if (!codigoValido(codigo)) {
    return (
      <Tela titulo="Sala não encontrada">
        <p className="aviso">Esse endereço de sala não é válido.</p>
      </Tela>
    );
  }

  if (!identidade) {
    return (
      <Tela titulo={`Sala ${codigo}`}>
        <PedirNome
          textoDoBotao="Entrar"
          erro={erroDeNome}
          confirmar={(nome) => {
            setErroDeNome(undefined);
            setIdentidade(salvarIdentidade(codigo, nome));
          }}
        />
      </Tela>
    );
  }

  return (
    <Conectada
      // Nome ou chave novos = conexão nova.
      key={`${identidade.chave}/${identidade.nome}`}
      codigo={codigo}
      identidade={identidade}
      aoPrecisarDeOutroNome={(mensagem) => {
        setErroDeNome(mensagem);
        setIdentidade(null);
      }}
    />
  );
}

function Conectada({
  codigo,
  identidade,
  aoPrecisarDeOutroNome,
}: {
  codigo: string;
  identidade: Identidade;
  aoPrecisarDeOutroNome: (mensagem: string) => void;
}) {
  const cliente = useMemo(() => new ClienteDaSala({ codigo, ...identidade }), [codigo, identidade]);

  useEffect(() => {
    cliente.conectar();
    return () => cliente.fechar();
  }, [cliente]);

  const estado = useSyncExternalStore(cliente.assinar, () => cliente.atual);

  // Lembra a sala para o "Voltar para a sala" da home, com o nome como está na sala
  // (quem retoma pelo nome pode ter digitado "ana" para voltar como "Ana").
  const meuNome = estado.jogadores.find((j) => j.id === estado.eu)?.nome;
  useEffect(() => {
    if (meuNome) lembrarUltimaSala({ codigo, nome: meuNome });
  }, [codigo, meuNome]);

  // O kit precisa ser estável: trocá-lo remonta o jogo.
  const kit = useMemo<Kit>(
    () => ({
      modo: 'varios-aparelhos',
      sala: cliente,
      aoVoltar: capturarVoltar,
      corDaBarra,
      // Sai da sala, mas o "Voltar para a sala" continua no catálogo (com × para
      // dispensar): quem saiu sem querer volta com um toque, retomando o lugar pelo nome.
      sair: () => {
        cliente.fechar();
        esquecerIdentidade(codigo);
        sairParaCatalogo();
      },
    }),
    [cliente, codigo],
  );

  const fim = estado.fim;
  useEffect(() => {
    if (fim?.motivo === 'inexistente') {
      esquecerIdentidade(codigo);
      esquecerUltimaSala(codigo);
    }
    if (fim?.motivo === 'nomeEmUso') aoPrecisarDeOutroNome(fim.mensagem);
  }, [fim, codigo, aoPrecisarDeOutroNome]);

  // Jogo que ainda não abre neste aparelho (sem `carregar`): sai da sala, para não ficar na mesa
  // dos outros como alguém assistindo (e recebendo o que quem assiste recebe) sem ver nada.
  const jogo = estado.jogo ? buscarJogo(estado.jogo) : undefined;
  const naoLiberado = jogo !== undefined && !jogo.carregar;
  useEffect(() => {
    if (naoLiberado) cliente.fechar();
  }, [naoLiberado, cliente]);

  if (fim) {
    switch (fim.motivo) {
      case 'substituida':
        return (
          <Tela titulo={`Sala ${codigo}`}>
            <p className="aviso">{fim.mensagem}</p>
            <button className="botao botao-principal" type="button" onClick={() => cliente.usarAqui()}>
              Usar aqui
            </button>
          </Tela>
        );
      case 'versao':
        return <Atualizando />;
      case 'nomeEmUso':
        return null; // o efeito acima volta para o "Seu nome"
      default:
        return (
          <Tela titulo={`Sala ${codigo}`}>
            <p className="aviso">{fim.mensagem}</p>
            <button className="botao botao-principal" type="button" onClick={sairParaCatalogo}>
              Voltar ao catálogo
            </button>
          </Tela>
        );
    }
  }

  if (!estado.jogo) {
    return (
      <Tela titulo={`Sala ${codigo}`}>
        <p className="aviso" role="status">
          {estado.status === 'reconectando' ? 'Não foi possível conectar. Tentando de novo…' : `Entrando na sala ${codigo}…`}
        </p>
      </Tela>
    );
  }
  if (!jogo) {
    return (
      <Tela titulo={`Sala ${codigo}`}>
        <JogoDesconhecido />
      </Tela>
    );
  }
  if (!jogo.carregar) {
    return (
      <Tela titulo={`Sala ${codigo}`}>
        <JogoNaoLiberado jogo={jogo} />
      </Tela>
    );
  }

  return (
    <>
      {estado.status === 'reconectando' && (
        <p className="faixa-reconectando" role="status">
          Reconectando…
        </p>
      )}
      <Hospedeiro jogo={jogo} kit={kit} carregar={jogo.carregar} />
    </>
  );
}

/** Sem versão nova depois disso, aparece também o "Recarregar". */
const ESPERA_PELA_VERSAO_NOVA_MS = 4_000;

/**
 * O jogo da sala existe no catálogo, mas ainda não abre neste aparelho (um jogo sendo feito, cujo
 * manifesto não dá `carregar` aqui): atualizar o app não adianta, então não há botão.
 */
export function JogoNaoLiberado({ jogo, className = 'aviso' }: { jogo: Manifesto; className?: string }) {
  return (
    <p className={className} role="alert">
      O {jogo.nome} ainda não está liberado neste aparelho.
    </p>
  );
}

/**
 * O jogo da sala nem existe nesta versão do app (o app está velho): busca a versão nova e, se ela
 * demorar, deixa recarregar (como em `Atualizando`).
 */
export function JogoDesconhecido() {
  const [pediu, setPediu] = useState(false);
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    if (!pediu) return;
    const t = setTimeout(() => setDemorou(true), ESPERA_PELA_VERSAO_NOVA_MS);
    return () => clearTimeout(t);
  }, [pediu]);
  return (
    <>
      <p className="aviso">Essa sala é de um jogo que esta versão do app não conhece. Atualize o app.</p>
      <button
        className="botao botao-principal"
        type="button"
        disabled={pediu && !demorou}
        onClick={() => {
          setPediu(true);
          forcarAtualizacao();
        }}
      >
        {pediu && !demorou ? 'Atualizando…' : 'Atualizar o app'}
      </button>
      {demorou && (
        <button className="botao" type="button" onClick={() => window.location.reload()}>
          Recarregar
        </button>
      )}
    </>
  );
}

function Atualizando() {
  useEffect(() => {
    forcarAtualizacao();
  }, []);
  return (
    <Tela titulo="Atualizando o app">
      <p className="aviso">Saiu uma versão nova do LaGames. Atualizando…</p>
      {/* Sempre disponível: se a versão nova demorar, recarregar também a busca. */}
      <button className="botao botao-principal" type="button" onClick={() => window.location.reload()}>
        Recarregar
      </button>
    </Tela>
  );
}
