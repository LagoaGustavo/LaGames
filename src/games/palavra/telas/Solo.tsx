/**
 * O modo um celular: a entrada, a partida (do dia ou livre) e o que abre por cima delas.
 *
 * - "Continuar partida", no catálogo, vai direto para ela: aberta com uma partida no meio, a tela já é a
 *   da partida; o voltar leva à entrada.
 * - Ao voltar para o app ou para a aba, vale o que está guardado: outra aba pode ter jogado.
 * - O que abre por cima não desmonta a tela de baixo: as letras escritas continuam lá.
 * - O "voltar" desce uma tela por vez e, da entrada, sai do jogo. Nunca pergunta nada: tudo fica guardado.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { dataLocal } from '../../../core/data';
import type { Kit } from '../../../core/jogo';
import type { PartidaLocal } from '../../../core/partida-local';
import type { SaveDoJogo } from '../../../core/saves';
import { useVoltar } from '../ganchos';
import type { Preferencias } from '../preferencias';
import type { Partida as EstadoDaPartida } from '../solo/regras';
import { abrirSolo } from '../solo/sessao';
import { Ajuda, ANTES_NA_AJUDA, type PassoDaAjuda } from './Ajuda';
import { Compartilhar } from './Compartilhar';
import { Config } from './Config';
import { Entrada } from './Entrada';
import { ApagarNumeros, Estatisticas } from './Estatisticas';
import { Partida } from './Partida';

/** `vez` muda a cada partida aberta: a mesma palavra, pedida de novo, é outra tela. */
type Tela = { tipo: 'entrada' } | { tipo: 'partida'; partida: PartidaLocal<EstadoDaPartida>; vez: number };

type PorCima = PassoDaAjuda | 'estatisticas' | 'apagar' | 'config' | 'compartilhar';
/** Para onde cada uma volta; sem lugar aqui, fecha. */
const ANTES: { readonly [tela: string]: PorCima | undefined } = { ...ANTES_NA_AJUDA, apagar: 'estatisticas' };

const hojeNoCelular = () => dataLocal(new Date());

interface Props {
  kit: Kit;
  save: SaveDoJogo;
  preferencias: Preferencias;
  mudarPreferencias: (novas: Partial<Preferencias>) => void;
  reduzido: boolean;
}

export function Solo({ kit, save, preferencias, mudarPreferencias, reduzido }: Props) {
  const { exigente, veterano } = preferencias;
  const [solo] = useState(() => abrirSolo({ save, hoje: hojeNoCelular }));

  const vez = useRef(0);
  const telaDa = useCallback((partida: PartidaLocal<EstadoDaPartida>): Tela => ({ tipo: 'partida', partida, vez: ++vez.current }), []);
  const [tela, setTela] = useState<Tela>(() => {
    const partida = solo.ativa();
    return partida ? telaDa(partida) : { tipo: 'entrada' };
  });
  const [porCima, abrir] = useState<PorCima | null>(null);
  const irParaAEntrada = () => setTela({ tipo: 'entrada' });
  const jogar = (partida: PartidaLocal<EstadoDaPartida>) => {
    setTela(telaDa(partida));
    // A primeira de todas: o Como jogar vem antes, e a partida já espera embaixo.
    if (!veterano) abrir('como');
  };
  const jogarDia = () => jogar(solo.jogarDia(exigente));
  const jogarLivre = () => jogar(solo.jogarLivre(exigente));

  useVoltar(kit, tela.tipo === 'partida' || porCima !== null, () => (porCima ? abrir(ANTES[porCima] ?? null) : irParaAEntrada()));
  useEffect(() => {
    const conferir = () => {
      if (document.visibilityState !== 'visible') return;
      const outra = tela.tipo === 'partida' ? solo.reabrir(tela.partida.atual.estado, exigente) : null;
      // Sem outra, a mesma tela se desenha de novo: o dia pode ter virado.
      setTela(outra ? telaDa(outra) : { ...tela });
    };
    document.addEventListener('visibilitychange', conferir);
    window.addEventListener('focus', conferir);
    return () => {
      document.removeEventListener('visibilitychange', conferir);
      window.removeEventListener('focus', conferir);
    };
  }, [tela, solo, exigente, telaDa]);

  const mudarConfig = (novas: Partial<Preferencias>) => {
    mudarPreferencias(novas);
    // Desligar vale na hora, também para a partida no meio; ligar, só na próxima.
    if (novas.exigente === false) solo.desligarExigente();
  };

  const { dias, jogadas } = solo.estatisticas;
  return (
    <>
      {tela.tipo === 'entrada' ? (
        <Entrada
          dia={solo.situacaoDoDia()}
          livre={solo.livreNoMeio()}
          descartou={solo.descartou}
          coberta={porCima !== null}
          jogarDia={jogarDia}
          terminarOntem={() => {
            const partida = solo.terminarOntem();
            if (partida) jogar(partida);
            else irParaAEntrada();
          }}
          jogarLivre={jogarLivre}
          abrir={abrir}
          sair={kit.sair}
        />
      ) : (
        <Partida
          key={tela.vez}
          partida={tela.partida}
          estreia={dias.length + jogadas.length === 0}
          reduzido={reduzido}
          coberta={porCima !== null}
          hoje={hojeNoCelular}
          jogarDia={jogarDia}
          jogarLivre={jogarLivre}
          compartilhar={() => abrir('compartilhar')}
          ajuda={() => abrir('como')}
          irParaOInicio={irParaAEntrada}
        />
      )}
      {(porCima === 'como' || porCima === 'creditos' || porCima === 'licencas') && <Ajuda passo={porCima} ir={abrir} aoVer={() => mudarPreferencias({ veterano: true })} />}
      {(porCima === 'estatisticas' || porCima === 'apagar') && (
        <Estatisticas dados={solo.estatisticas} coberta={porCima === 'apagar'} voltar={() => abrir(null)} apagar={() => abrir('apagar')} />
      )}
      {porCima === 'apagar' && (
        <ApagarNumeros
          apagar={() => {
            solo.apagarNumeros();
            abrir('estatisticas');
          }}
          fechar={() => abrir('estatisticas')}
        />
      )}
      {porCima === 'config' && <Config preferencias={preferencias} mudar={mudarConfig} voltar={() => abrir(null)} />}
      {porCima === 'compartilhar' && tela.tipo === 'partida' && <Compartilhar partida={tela.partida.atual.estado} hoje={hojeNoCelular()} fechar={() => abrir(null)} />}
    </>
  );
}
