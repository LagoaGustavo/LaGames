/** [10] Preparar: o código, quantas palavras, quem está na sala e o Começar de quem comanda. Só a lista rola. */
import { useState } from 'react';
import { Chave, Escolha, Quantidade } from '../../componentes/Controles';
import { Topo } from '../../componentes/Topo';
import { ATALHOS } from '../../corrida/meta';
import { quemLarga } from '../../corrida/pessoas';
import { useOtimista } from '../../ganchos';
import { aRegra, comecarCom, faltaGente, NAO_FALE, OUTRA, QUANTAS } from '../../textos';
import type { NaSala } from './Corrida';

interface Props extends NaSala {
  codigo: string;
  /** A ajuda está por cima. */
  coberto: boolean;
  ajuda: () => void;
  sair: () => void;
}

const noAtalho = (meta: number) => ATALHOS.some((atalho) => atalho === meta);

export function Preparar({ codigo, visao, eu, jogadores, conectado, nomeDe, enviar, coberto, ajuda, sair }: Props) {
  const [meta, mostrarMeta] = useOtimista(visao.meta);
  const [soAssisto, assistir] = useOtimista(visao.soAssistem.includes(eu));
  // Já toquei em Começar: antes de a sala responder, o segundo toque não pede outra corrida.
  const [largando, largar] = useOtimista(false);
  // Tocou em "Outra", ou já mexe no número dela: ele pode passar por um dos atalhos, e o seletor continua ali.
  const [abriuOutra, setAbriuOutra] = useState(false);
  const outra = abriuOutra || !noAtalho(meta);
  const comando = visao.comanda === eu;
  const outros = visao.soAssistem.filter((id) => id !== eu);
  const correm = quemLarga(jogadores, soAssisto ? [...outros, eu] : outros).length;
  const falta = faltaGente(correm, jogadores.every((j) => j.id === eu || !j.conectado), codigo);

  const escolher = (palavras: number) => {
    mostrarMeta(palavras);
    enviar({ tipo: 'meta', palavras });
  };
  const situacao = (id: string, naSala: boolean) => {
    if (!naSala && id !== eu) return 'fora da sala';
    const assiste = id === eu ? soAssisto : visao.soAssistem.includes(id);
    return [id === eu && 'você', assiste && 'só assiste'].filter(Boolean).join(' · ');
  };

  return (
    <main className="pl-dentro" inert={coberto}>
      <Topo titulo="Corrida" voltar={sair} ajuda={ajuda} />
      <div className="pl-tela">
        <div className="pl-centro">
          <p className="pl-suave">Código da sala</p>
          <p className="pl-codigo">{codigo}</p>
        </div>
        {/* Fala o número novo, para quem escolhe e para as outras pessoas. */}
        <p className="pl-centro pl-suave" role="status">
          {aRegra(meta)}
        </p>
        <Escolha
          nome={QUANTAS}
          opcoes={[
            ...ATALHOS.map((atalho) => ({ valor: atalho, conteudo: <b>{atalho}</b> })),
            // Quem não comanda não tem o seletor embaixo: o número aparece aqui.
            { valor: OUTRA, conteudo: <b>{noAtalho(meta) || comando ? OUTRA : meta}</b> },
          ]}
          valor={comando && outra ? OUTRA : noAtalho(meta) ? meta : OUTRA}
          parada={!comando}
          aoMudar={(valor) => {
            setAbriuOutra(valor === OUTRA);
            if (valor !== OUTRA) escolher(valor);
          }}
        />
        {comando && outra && (
          <Quantidade
            nome={QUANTAS}
            valor={meta}
            aoMudar={(palavras) => {
              setAbriuOutra(true);
              escolher(palavras);
            }}
          />
        )}
        <ul className="pl-gente pl-rola">
          {jogadores.map(({ id, nome, conectado: naSala }) => (
            <li key={id} className={naSala || id === eu ? undefined : 'pl-fora'}>
              {nome} <small>{situacao(id, naSala)}</small>
            </li>
          ))}
        </ul>
        <Chave
          nome="Só assistir"
          ligada={soAssisto}
          aoMudar={(sim) => {
            assistir(sim);
            enviar({ tipo: 'assistir', sim });
          }}
        />
        <div className="pl-fim pl-botoes">
          <p className="pl-miudo pl-centro">{falta ?? NAO_FALE}</p>
          {comando ? (
            <button
              type="button"
              className="pl-botao pl-cheio"
              disabled={falta !== null || !conectado || largando}
              onClick={() => {
                largar(true);
                enviar({ tipo: 'comecar' });
              }}
            >
              {falta === null ? comecarCom(correm) : 'Começar'}
            </button>
          ) : (
            <p className="pl-aguarde">{nomeDe(visao.comanda)} escolhe quantas palavras e começa.</p>
          )}
        </div>
      </div>
    </main>
  );
}
