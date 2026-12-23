/**
 * A corrida em sala (design 7.4): escolhe a tela pela fase e por quem eu sou nela, e cuida do que é do
 * aparelho: o menu, o "voltar" do celular, a tela acesa, o som do fim e os avisos da sala.
 *
 * O "voltar" fecha o que estiver aberto; sem nada aberto, abre o menu. Só em Preparar ele sai.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Kit, Sala } from '../../../../core/jogo';
import { useSala } from '../../../../core/react';
import type { Jogador } from '../../../../core/sala/contrato';
import { fimFalado } from '../../anuncios';
import { Falado } from '../../componentes/Falado';
import type { AcaoDaCorrida, VisaoDaCorrida } from '../../corrida/tipos';
import { useTelaAcesa, useVoltar } from '../../ganchos';
import type { Preferencias } from '../../preferencias';
import { VIBRA } from '../../roteiro';
import { som } from '../../som';
import { PALPITE_PASSADO } from '../../textos';
import { Ajuda, ANTES_NA_AJUDA, type PassoDaAjuda } from '../Ajuda';
import { Assistindo } from './Assistindo';
import { Atrasado } from './Atrasado';
import { Correndo } from './Correndo';
import { Menu } from './Menu';
import { Palavras, Placar, oFimDa } from './Placar';
import { Preparar } from './Preparar';

/** O que toda tela da corrida recebe. */
export interface NaSala {
  visao: VisaoDaCorrida;
  eu: string;
  jogadores: readonly Jogador[];
  conectado: boolean;
  /** "Você" ou o nome. */
  nomeDe: (id: string | null) => string;
  enviar: (acao: AcaoDaCorrida) => void;
}

type PorCima = PassoDaAjuda | 'menu' | 'placar' | 'palavras';

/** Quanto um aviso da sala fica à vista. */
const AVISO_MS = 2500;
/** No fim, a grade ainda fica à vista: a última barra voa, e quem estava no meio de uma palavra lê por que parou. */
const DESPEDIDA_MS = 1100;

interface Props {
  kit: Kit;
  sala: Sala<VisaoDaCorrida>;
  preferencias: Preferencias;
  mudarPreferencias: (novas: Partial<Preferencias>) => void;
  reduzido: boolean;
}

export function Corrida({ kit, sala, preferencias, mudarPreferencias, reduzido }: Props) {
  const { eu, jogadores, visao, status, aviso } = useSala(sala);
  const nomes = useMemo(() => new Map(jogadores.map((j) => [j.id, j.nome])), [jogadores]);
  const nomeDe = useCallback((id: string | null) => (id === eu ? 'Você' : (nomes.get(id ?? '') ?? 'Alguém')), [nomes, eu]);
  const enviar = useCallback((acao: AcaoDaCorrida) => sala.enviar(acao), [sala]);

  const fase = visao?.fase ?? 'preparar';
  const { numero = 0, meta = 0, minha = null } = visao?.corrida ?? {};
  const correndo = fase === 'corrida' && minha !== null;
  useTelaAcesa(fase === 'corrida');

  /* --- O que está aberto por cima: some sozinho quando a tela de baixo muda --- */
  const embaixo = `${fase} ${numero} ${minha !== null}`;
  const [aberto, setAberto] = useState<{ o: PorCima; embaixo: string } | null>(null);
  const aberta = aberto?.embaixo === embaixo ? aberto.o : null;
  const irPara = (o: PorCima | null) => setAberto(o && { o, embaixo });
  const abrir = (o: PorCima) => () => irPara(o);
  const fechar = useCallback(() => setAberto(null), []);
  const abrirMenu = abrir('menu');
  useVoltar(kit, fase !== 'preparar' || aberta !== null, () => irPara(aberta ? (ANTES_NA_AJUDA[aberta] ?? null) : 'menu'));
  // A primeira vez neste celular: o Como jogar vem antes, menos se já estou correndo.
  const [novato, setNovato] = useState(!preferencias.veterano);
  if (novato && visao) {
    setNovato(false);
    if (!correndo) irPara('como');
  }

  /* --- O fim na frente da pessoa: a despedida, a festa e o som; reaberto depois, só o placar --- */
  const [antes, setVista] = useState({ fase, numero, correndo, aoVivo: false, despedida: false });
  let vista = antes;
  if (antes.fase !== fase || antes.numero !== numero || antes.correndo !== correndo) {
    const aoVivo = fase === 'fim' && antes.fase === 'corrida' && antes.numero === numero;
    vista = { fase, numero, correndo, aoVivo, despedida: aoVivo && antes.correndo };
    setVista(vista);
  }
  const { aoVivo, despedida } = vista;
  useEffect(() => {
    if (!despedida) return;
    const espera = setTimeout(() => setVista((v) => ({ ...v, despedida: false })), DESPEDIDA_MS);
    return () => clearTimeout(espera);
  }, [despedida]);
  // O placar acabou de aparecer: a festa de quem ganhou. Quem só assistia ouve o fim; quem corria já ouviu.
  const fim = aoVivo && !despedida ? visao!.corrida! : null;
  const ganhei = fim !== null && fim.acabou!.como === 'meta' && fim.placar[0].id === eu;
  const assistia = fim !== null && fim.minha === null;
  useEffect(() => {
    if (ganhei) {
      som.tocar('vitoria');
      som.vibrar(VIBRA.acerto);
    } else if (assistia) som.tocar('fim');
  }, [ganhei, assistia]);

  if (!visao || !eu) return null;
  const naSala: NaSala = { visao, eu, jogadores, conectado: status === 'conectado', nomeDe, enviar };
  const comando = visao.comanda === eu;
  const naGrade = correndo || despedida;
  const coberto = aberta !== null && aberta !== 'placar';
  const DeFora = visao.soAssistem.includes(eu) ? Assistindo : Atrasado;

  return (
    <>
      {fase === 'preparar' ? (
        <Preparar {...naSala} codigo={sala.codigo} coberto={coberto} ajuda={abrir('como')} sair={kit.sair} />
      ) : naGrade ? (
        <Correndo
          key={numero}
          sala={sala}
          meta={meta}
          eu={eu}
          nomeDe={nomeDe}
          reduzido={reduzido}
          comPlacar={aberta === 'placar'}
          coberto={coberto}
          abrirMenu={abrirMenu}
          abrirPlacar={abrir('placar')}
          fecharPlacar={fechar}
        />
      ) : fase === 'fim' ? (
        <Placar
          key={numero}
          {...naSala}
          codigo={sala.codigo}
          aoVivo={aoVivo}
          reduzido={reduzido}
          coberto={coberto}
          abrirMenu={abrirMenu}
          verPalavras={abrir('palavras')}
        />
      ) : (
        <DeFora {...naSala} coberto={coberto} abrirMenu={abrirMenu} />
      )}

      {aberta === 'palavras' && <Palavras palavras={visao.corrida!.resultado!.palavras} nomeDe={nomeDe} fechar={fechar} />}
      {aberta === 'menu' && (
        <Menu
          preferencias={preferencias}
          mudarPreferencias={mudarPreferencias}
          verPlacar={correndo ? abrir('placar') : undefined}
          comoJogar={abrir('como')}
          encerrar={
            comando && fase === 'corrida'
              ? () => {
                  enviar({ tipo: 'encerrar' });
                  fechar();
                }
              : undefined
          }
          sair={{ nome: correndo ? 'Sair da corrida' : 'Sair da sala', agora: kit.sair }}
          fechar={fechar}
        />
      )}
      {(aberta === 'como' || aberta === 'creditos' || aberta === 'licencas') && <Ajuda passo={aberta} ir={irPara} aoVer={() => mudarPreferencias({ veterano: true })} />}
      <Falado falado={fim && { texto: falaDoFim(visao, eu, nomeDe), n: numero }} />
      {/* Correndo, o aviso é do palpite: aparece no lugar da fita. */}
      {!naGrade && <AvisoDaSala aviso={aviso} />}
    </>
  );
}

/** O placar, quando aparece, dito de uma vez: quem ganhou e em que lugar fiquei. */
function falaDoFim(visao: VisaoDaCorrida, eu: string, nomeDe: (id: string) => string): string {
  const { titulo, resumo, ganhei } = oFimDa(visao, eu, nomeDe);
  // Quem ganhou já ouviu o lugar no título.
  return fimFalado(titulo, resumo, (!ganhei && visao.corrida!.placar.find((l) => l.id === eu)) || null);
}

/** O que a sala recusou: um toque de quem deixou de comandar, por exemplo. */
function AvisoDaSala({ aviso }: { aviso: { mensagem: string; em: number } | null }) {
  // O que já estava lá quando a tela abriu é antigo.
  const [visto, setVisto] = useState(aviso);
  useEffect(() => {
    if (aviso === visto) return;
    const espera = setTimeout(() => setVisto(aviso), AVISO_MS);
    return () => clearTimeout(espera);
  }, [aviso, visto]);
  return (
    <p className="pl-aviso" role="status">
      {/* O TENTAR que chegou depois do fim: nada se perdeu, e não há o que dizer. */}
      {aviso !== visto && aviso?.mensagem !== PALPITE_PASSADO && aviso?.mensagem}
    </p>
  );
}
