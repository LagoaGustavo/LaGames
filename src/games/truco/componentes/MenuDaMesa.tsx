/**
 * O menu da mesa (design [17]): folha que sobe da base, aberta pelo ⋮ (da mesa de arrumar e da
 * mesa) e pelo "voltar" do celular, sem parar o jogo (ninguém sabe que você abriu). Na partida, cobre
 * só a barra do polegar e a mão (com a linha da vez): a mesa continua à vista e os itens que não cabem
 * rolam dentro da folha (`useAlturaNaMesa`, revisão final). Os itens: Regras desta mesa ([3]) · Como jogar
 * ([4]) · Config ([18]) · Sala 4821 / Copiar código · "Quem assiste vê as mãos" (só quem arruma, liga
 * e desliga na hora, [2]) · "Encerrar partida" (só quem arruma, com a partida andando; confirmação
 * "Encerrar a partida? O placar se perde…" · Encerrar / Continuar jogando, ou Continuar esperando com
 * a mesa parada, [14]) · Sair da sala ([19]) · Fechar.
 *
 * Sair da sala ([19], etapa 12): sentado, pergunta antes ("Sair da sala?" no lobby e no fim, que
 * levanta; "Sair da mesa? O jogo para…" na partida, que não levanta) · Sair / Ficar; quem assiste
 * sai sem perguntar (e sai da fila antes). O "voltar" e Esc nas confirmações são o botão seguro.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { comoSairDaSala, itensDoMenu } from '../consultas';
import { useFechaNoVoltar, useFocoDeVolta, useTruco } from '../contexto';
import {
  TEXTO_COMO_JOGAR,
  TEXTO_CONFIG,
  TEXTO_CONFIRMA_ENCERRAR,
  TEXTO_CONTINUAR_ESPERANDO,
  TEXTO_CONTINUAR_JOGANDO,
  TEXTO_ENCERRAR,
  TEXTO_ENCERRAR_PARTIDA,
  TEXTO_FICAR,
  TEXTO_QUEM_ASSISTE_VE,
  TEXTO_REGRAS_DESTA_MESA,
  TEXTO_SAIR,
  TEXTO_SAIR_DA_SALA,
} from '../textos';

type Confirmacao = 'encerrar' | 'sair';

/** O mínimo da folha na partida (3 itens e meio), se a mão e a barra medirem menos (celular deitado). */
const ALTURA_MINIMA_NA_MESA = 180;

/**
 * Na partida, a altura da folha: do alto da linha da vez até a base, só a mão e a barra do polegar
 * ([17]: a mesa continua à vista, para ninguém perder um grito); o que não cabe rola dentro dela.
 * Fora da partida, null (a folha cresce o quanto precisa).
 */
function useAlturaNaMesa(naMesa: boolean): number | null {
  const [altura, setAltura] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!naMesa) {
      setAltura(null);
      return;
    }
    const medir = () => {
      const linha = document.querySelector('.tc-tampo > .tc-linha-da-vez');
      setAltura(linha ? Math.max(ALTURA_MINIMA_NA_MESA, Math.round(window.innerHeight - linha.getBoundingClientRect().top)) : null);
    };
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [naMesa]);
  return altura;
}

export function MenuDaMesa({ fechar }: { fechar: () => void }) {
  const { codigo, abrirRegras, abrirComoJogar, abrirConfig, copiarCodigo, visao, enviar, sair } = useTruco();
  const itens = itensDoMenu(visao);
  const saida = comoSairDaSala(visao);
  // A confirmação some sozinha quando deixa de valer: o Encerrar se a partida acabou ou o papel
  // passou para outro; o Sair se a pessoa deixou de estar sentada (a pergunta mudaria).
  const [confirmando, setConfirmando] = useState<Confirmacao | null>(null);
  const valida = confirmando === 'encerrar' ? itens.encerrar : confirmando === 'sair' ? saida.pergunta !== null : false;
  const confirmandoValido = valida ? confirmando : null;
  if (confirmando !== null && confirmandoValido === null) setConfirmando(null);
  useFechaNoVoltar(true, fechar);
  // O "voltar" na confirmação faz o mesmo que o botão seguro (4.20).
  useFechaNoVoltar(confirmandoValido !== null, () => setConfirmando(null));
  // A confirmação troca o conteúdo do mesmo fundo: a folha modal é ele.
  const fundo = useRef<HTMLDivElement>(null);
  useFocoDeVolta(fundo);
  const primeiro = useRef<HTMLButtonElement>(null);
  const seguro = useRef<HTMLButtonElement>(null);
  const altura = useAlturaNaMesa(visao.fase === 'partida');
  const classeDaFolha = altura === null ? 'tc-folha' : 'tc-folha tc-folha--na-mesa';
  const estiloDaFolha = altura === null ? undefined : ({ maxHeight: `${altura}px` } as CSSProperties);
  // Ao abrir, o foco vai ao primeiro item; na confirmação, ao botão seguro; ao cancelá-la, volta ao item
  // que a abriu (Encerrar partida, Sair da sala), não ao começo do menu. Se o item sumiu, o primeiro.
  const itemDoEncerrar = useRef<HTMLButtonElement>(null);
  const itemDoSair = useRef<HTMLButtonElement>(null);
  const deOnde = useRef<Confirmacao | null>(null);
  useEffect(() => {
    if (confirmandoValido !== null) {
      deOnde.current = confirmandoValido;
      seguro.current?.focus({ preventScroll: true });
      return;
    }
    const item = deOnde.current === 'encerrar' ? itemDoEncerrar.current : deOnde.current === 'sair' ? itemDoSair.current : null;
    deOnde.current = null;
    (item ?? primeiro.current)?.focus({ preventScroll: true });
  }, [confirmandoValido]);

  const tocarEmSair = () => {
    if (saida.pergunta === null) sair(saida.antes);
    else setConfirmando('sair');
  };

  if (confirmandoValido !== null) {
    const encerrar = confirmandoValido === 'encerrar';
    return (
      <div className="tc-folha-fundo" ref={fundo} onClick={() => setConfirmando(null)}>
        <div className={classeDaFolha} style={estiloDaFolha} role="alertdialog" aria-modal="true" aria-labelledby="tc-confirma-menu" onClick={(e) => e.stopPropagation()}>
          <p id="tc-confirma-menu" className="tc-folha-pergunta">
            {encerrar ? TEXTO_CONFIRMA_ENCERRAR : saida.pergunta}
          </p>
          <div className="tc-folha-botoes">
            <button
              type="button"
              className="tc-botao tc-botao--perigo"
              onClick={() => {
                if (encerrar) {
                  enviar({ tipo: 'encerrar' });
                  fechar();
                } else sair(saida.antes);
              }}
            >
              {encerrar ? TEXTO_ENCERRAR : TEXTO_SAIR}
            </button>
            <button ref={seguro} type="button" className="tc-botao tc-botao--principal" onClick={() => setConfirmando(null)}>
              {!encerrar ? TEXTO_FICAR : visao.esperando.length > 0 ? TEXTO_CONTINUAR_ESPERANDO : TEXTO_CONTINUAR_JOGANDO}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tc-folha-fundo" ref={fundo} onClick={fechar}>
      <div className={classeDaFolha} style={estiloDaFolha} role="dialog" aria-modal="true" aria-label="Menu da mesa" onClick={(e) => e.stopPropagation()}>
        <button ref={primeiro} type="button" className="tc-folha-item" onClick={abrirRegras}>
          {TEXTO_REGRAS_DESTA_MESA} <span aria-hidden="true">›</span>
        </button>
        <button type="button" className="tc-folha-item" onClick={abrirComoJogar}>
          {TEXTO_COMO_JOGAR} <span aria-hidden="true">›</span>
        </button>
        <button type="button" className="tc-folha-item" onClick={abrirConfig}>
          {TEXTO_CONFIG} <span aria-hidden="true">›</span>
        </button>
        <div className="tc-folha-item tc-folha-item--sala">
          <span>
            Sala <strong className="tc-folha-codigo">{codigo}</strong>
          </span>
          <button type="button" className="tc-botao tc-botao--pequeno" onClick={copiarCodigo}>
            Copiar código
          </button>
        </div>
        {itens.verMaos && (
          <button
            type="button"
            role="switch"
            aria-checked={visao.espectadoresVeemMaos}
            className="tc-folha-item tc-interruptor tc-interruptor--folha"
            onClick={() => enviar({ tipo: 'verMaosEspectadores', ver: !visao.espectadoresVeemMaos })}
          >
            <span>{TEXTO_QUEM_ASSISTE_VE}</span>
            <span className="tc-interruptor-trilho" aria-hidden="true">
              <span className="tc-interruptor-bolinha" />
            </span>
          </button>
        )}
        {itens.encerrar && (
          <button ref={itemDoEncerrar} type="button" className="tc-folha-item" onClick={() => setConfirmando('encerrar')}>
            {TEXTO_ENCERRAR_PARTIDA}
          </button>
        )}
        <button ref={itemDoSair} type="button" className="tc-folha-item" onClick={tocarEmSair}>
          {TEXTO_SAIR_DA_SALA}
        </button>
        <button type="button" className="tc-folha-item tc-folha-item--fechar" onClick={fechar}>
          Fechar
        </button>
      </div>
    </div>
  );
}
