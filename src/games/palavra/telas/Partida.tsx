/**
 * [2] e [3] A partida no modo um celular, e [4] e [5] o resultado: a palavra do dia ou uma livre.
 *
 * O que acontece mora no andamento (solo/andamento.ts); aqui ele vira tela, som e vibração, e o
 * teclado físico entra. Nada rola: a grade encolhe até caber (palavra.css).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { PartidaLocal } from '../../../core/partida-local';
import { Falado } from '../componentes/Falado';
import { FolhaDoResultado } from '../componentes/Folha';
import { Grade } from '../componentes/Grade';
import { Recado } from '../componentes/Recado';
import { Teclado } from '../componentes/Teclado';
import { Topo } from '../componentes/Topo';
import { useTecladoFisico } from '../ganchos';
import { LETRAS } from '../motor/dicas';
import { dicasDasTeclas } from '../motor/teclado';
import { letrasDe } from '../rascunho';
import { criarAndamento, recadoDaVez } from '../solo/andamento';
import { lancesDe, tipoDaPartida, type Partida as EstadoDaPartida } from '../solo/regras';
import { som } from '../som';
import { NOME_DA_PARTIDA } from '../textos';

interface Props {
  /** Outra partida é outro componente: quem usa troca a `key`. */
  partida: PartidaLocal<EstadoDaPartida>;
  /** Ninguém jogou ainda neste celular: o recado diz o que fazer. */
  estreia: boolean;
  reduzido: boolean;
  /** Outra tela está por cima: a ajuda, ou a folha de compartilhar. */
  coberta: boolean;
  /** A data do celular na hora em que se pergunta: a meia-noite pode passar com esta tela acesa. */
  hoje: () => string;
  jogarDia: () => void;
  jogarLivre: () => void;
  compartilhar: () => void;
  ajuda: () => void;
  irParaOInicio: () => void;
}

const VITORIA = { jogando: null, festa: 'festa', folha: 'barra' } as const;

export function Partida({ partida, estreia, reduzido, coberta, hoje, jogarDia, jogarLivre, compartilhar, ajuda, irParaOInicio }: Props) {
  const reduzidoAgora = useRef(reduzido);
  useLayoutEffect(() => void (reduzidoAgora.current = reduzido), [reduzido]);
  const [andamento] = useState(() =>
    criarAndamento({ partida, reduzido: () => reduzidoAgora.current, tocar: (nome, emMs) => som.tocar(nome, { emMs }), vibrar: som.vibrar }),
  );
  useEffect(() => andamento.parar, [andamento]);
  const agora = useSyncExternalStore(andamento.assinar, () => andamento.atual);
  const { estado, rascunho, mostradas, fase } = agora;

  const tocar = useCallback((tecla: string) => andamento.tecla(tecla), [andamento]);
  const tocarCasa = useCallback((casa: number) => andamento.casa(casa), [andamento]);
  // Terminada, as teclas são dos botões da folha.
  useTecladoFisico(tocar, !coberta && !estado.fim);

  const lances = useMemo(() => lancesDe(estado), [estado]);
  // A tecla só muda quando a dica dela aparece na grade.
  const dicas = useMemo(
    () => dicasDasTeclas(lances.map((lance, i) => ({ letras: lance.letras, dicas: lance.dicas.slice(0, mostradas[i]) }))),
    [lances, mostradas],
  );

  return (
    <main className="pl-dentro" inert={coberta}>
      <Topo titulo={NOME_DA_PARTIDA[tipoDaPartida(estado)]} voltar={irParaOInicio} ajuda={ajuda} />
      <div className="pl-meio">
        <Grade
          lances={lances}
          mostradas={mostradas}
          rascunho={estado.fim ? null : rascunho}
          vitoria={estado.fim === 'acertou' ? VITORIA[fase] : null}
          recusas={agora.recusas}
          reduzido={reduzido}
          aoTocarCasa={tocarCasa}
        />
      </div>
      <Recado texto={recadoDaVez(agora, estreia)} vez={agora.recado?.n ?? 0} />
      <Falado falado={agora.falado} />
      <Teclado dicas={dicas} completo={letrasDe(rascunho).length === LETRAS} coberto={fase === 'folha'} aoTocar={tocar} />
      {fase === 'folha' && <FolhaDoResultado partida={estado} hoje={hoje()} jogarDia={jogarDia} jogarLivre={jogarLivre} compartilhar={compartilhar} irParaOInicio={irParaOInicio} />}
    </main>
  );
}
