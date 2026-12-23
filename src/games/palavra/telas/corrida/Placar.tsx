/**
 * [14] O fim da corrida: quem ganhou, o placar, as palavras e a revanche. Quem completa a meta tem a festa
 * do dia, com o título na barra. Só o placar rola: os botões ficam sempre à vista.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { Chave } from '../../componentes/Controles';
import { Faiscas } from '../../componentes/Grade';
import { Icone } from '../../componentes/Icone';
import { ListaDoPlacar } from '../../componentes/ListaDoPlacar';
import { Topo } from '../../componentes/Topo';
import { quemLarga } from '../../corrida/pessoas';
import type { PalavraRevelada, VisaoDaCorrida } from '../../corrida/tipos';
import { festejar } from '../../efeitos';
import { useOtimista, useSurdez } from '../../ganchos';
import { asPalavras, faltaGente, quemAcertou, resumoDoPlacar, tituloDoPlacar, verAsPalavras } from '../../textos';
import type { NaSala } from './Corrida';

/** Quem ainda batia nas teclas não começa outra corrida sem querer. */
const SURDO_MS = 700;

/** Como a corrida acabou, em palavras. `ganhei`: completei a meta. */
export function oFimDa(visao: VisaoDaCorrida, eu: string, nomeDe: (id: string) => string) {
  const { placar, meta, comecaEm, acabou } = visao.corrida!;
  const { em, como } = acabou!;
  const primeiros = placar.filter((l) => l.lugar === 1).map((l) => l.id);
  return {
    titulo: tituloDoPlacar(primeiros.filter((id) => id !== eu).map(nomeDe), primeiros.includes(eu), placar[0].certas, como === 'meta'),
    resumo: resumoDoPlacar(placar[0].certas, meta, em - comecaEm, como),
    ganhei: como === 'meta' && placar[0].id === eu,
  };
}

interface Props extends NaSala {
  codigo: string;
  /** A corrida acabou na frente da pessoa: com festa. */
  aoVivo: boolean;
  reduzido: boolean;
  /** Coberto pelo menu, pelas palavras ou pela ajuda. */
  coberto: boolean;
  abrirMenu: () => void;
  verPalavras: () => void;
}

export function Placar({ codigo, visao, eu, jogadores, conectado, nomeDe, enviar, aoVivo, reduzido, coberto, abrirMenu, verPalavras }: Props) {
  const { placar, meta, resultado } = visao.corrida!;
  const { titulo, resumo, ganhei } = oFimDa(visao, eu, nomeDe);
  const [soAssisto, assistir] = useOtimista(visao.soAssistem.includes(eu));
  // Já toquei em "Outra corrida": antes de a sala responder, o segundo toque não pede mais uma.
  const [largando, largar] = useOtimista(false);
  const surdo = useSurdez(SURDO_MS);

  const falta = faltaGente(quemLarga(jogadores, visao.soAssistem).length, false, codigo);

  return (
    <main className="pl-dentro" inert={coberto} {...surdo}>
      <Topo titulo="Fim da corrida" menu={abrirMenu} />
      <div className="pl-tela">
        <div className="pl-centro">
          {ganhei ? <TituloDaVitoria texto={titulo} festa={aoVivo && !reduzido} /> : <h2>{titulo}</h2>}
          <p className="pl-suave">{resumo}</p>
        </div>
        <ListaDoPlacar placar={placar} meta={meta} eu={eu} nomeDe={nomeDe} atrasos={resultado!.atrasos} />
        <button type="button" className="pl-cartao pl-seta" onClick={verPalavras}>
          {verAsPalavras(resultado!.palavras.length)}
          <Icone nome="vai" />
        </button>
        {visao.comanda === eu ? (
          <div className="pl-fim">
            {falta && <p className="pl-miudo pl-centro">{falta}</p>}
            <div className="pl-botoes pl-lado">
              <button
                type="button"
                className="pl-botao pl-cheio"
                disabled={falta !== null || !conectado || largando}
                onClick={() => {
                  largar(true);
                  enviar({ tipo: 'comecar' });
                }}
              >
                Outra corrida
              </button>
              <button type="button" className="pl-botao" disabled={!conectado} onClick={() => enviar({ tipo: 'preparar' })}>
                Mudar a meta
              </button>
            </div>
          </div>
        ) : (
          <div className="pl-fim">
            <Chave
              nome="Só assistir"
              ligada={soAssisto}
              aoMudar={(sim) => {
                assistir(sim);
                enviar({ tipo: 'assistir', sim });
              }}
            />
            <p className="pl-aguarde">{nomeDe(visao.comanda)} começa a próxima.</p>
          </div>
        )}
      </div>
    </main>
  );
}

/** "Você ganhou!" na barra do acerto. */
function TituloDaVitoria({ texto, festa }: { texto: string; festa: boolean }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  // A festa é de quando a tela abriu: mudar as preferências depois não a repete nem a corta.
  const [comFesta] = useState(festa);
  useLayoutEffect(() => {
    if (comFesta) festejar(titulo.current!);
  }, [comFesta]);
  return (
    <h2 ref={titulo} className="pl-venceu pl-ganhou">
      <i className="pl-brilho" />
      <i className="pl-barra">{comFesta && <i className="pl-luz" />}</i>
      <span className="pl-letra">{texto}</span>
      {comFesta && <Faiscas />}
    </h2>
  );
}

/** As palavras da corrida, na ordem, até a mais longe que alguém chegou. */
export function Palavras({ palavras, nomeDe, fechar }: { palavras: readonly PalavraRevelada[]; nomeDe: (id: string) => string; fechar: () => void }) {
  return (
    <main className="pl-dentro pl-sobre">
      <Topo titulo={asPalavras(palavras.length)} voltar={fechar} />
      <div className="pl-tela">
        <ol className="pl-lista">
          {palavras.map(({ grafia, quem }, i) => (
            <li key={i}>
              <b>{i + 1}</b>
              <span>
                {grafia.toUpperCase()}
                <small>{quemAcertou(quem.map(({ id, palpites }) => ({ nome: nomeDe(id), palpites })))}</small>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
