import { BotaoLargo, Tela } from '../componentes/Comuns';
import { Icone, type NomeDoIcone } from '../componentes/Icone';
import { PecaSolta } from '../componentes/PecaSolta';
import { sorteioDoDia } from '../motor/desafio';
import { paresQueFaltam, type SaveDoMahjong } from '../regras';
import { diaEMes, medida, nomeDaPartida, PARTIDA_PERDIDA, textoDosPares } from '../textos';

interface Props {
  save: SaveDoMahjong | null;
  /** O desafio de hoje já tem folheto. */
  feito: boolean;
  hoje: string;
  /** Uma partida guardada não abriu. */
  descartou: boolean;
  continuar: () => void;
  desafio: () => void;
  livre: () => void;
  folhetos: () => void;
  estatisticas: () => void;
  config: () => void;
  comoJogar: () => void;
  sair: () => void;
}

/** Uma formação pequena, com as peças do próprio jogo: [desenho, x, y, camada], em meias peças. */
const CAPA: readonly (readonly [id: string, x: number, y: number, z: number])[] = [
  ['folha', 0, 0, 0], ['peixe', 2, 0, 0], ['flor', 4, 0, 0], ['cobra', 6, 0, 0],
  ['viola', 0, 2, 0], ['caju', 2, 2, 0], ['jangada', 4, 2, 0], ['coruja', 6, 2, 0],
  ['sol', 1, 1, 1], ['mandacaru', 5, 1, 1], ['galo', 3, 1, 1],
];

export function Abertura(p: Props) {
  const ativa = p.save?.[p.save.ativa];
  const doDia = p.save?.diario?.data === p.hoje ? p.save.diario : undefined;
  const { formacao, nivel } = sorteioDoDia(p.hoje);
  const oDia = p.feito ? 'Feito. Ver o folheto' : `${diaEMes(p.hoje)} · ${doDia ? textoDosPares(paresQueFaltam(doDia)) : medida(formacao.n / 2, nivel)}`;
  const rodape: readonly [NomeDoIcone, string, () => void][] = [
    ['folheto', 'Meus folhetos', p.folhetos],
    ['barras', 'Estatísticas', p.estatisticas],
    ['ajuste', 'Config', p.config],
    ['ajuda', 'Como jogar', p.comoJogar],
  ];
  return (
    <Tela nome="Mahjong">
      <div className={`mj-abertura${ativa ? ' mj-com-continuar' : ''}`}>
        <button type="button" className="mj-so-icone mj-sair" aria-label="Voltar aos jogos" onClick={p.sair}>
          <Icone nome="voltar" />
        </button>
        <h1 className="mj-nome">Mahjong</h1>
        <div className="mj-capa" aria-hidden="true">
          {CAPA.map(([id, x, y, z]) => (
            <PecaSolta key={id} id={id} em={[x / 2 - z * 0.115 + 0.1, y / 2 - z * 0.115 + 0.12]} />
          ))}
        </div>
        {p.descartou && (
          <p className="mj-nota" role="status">
            {PARTIDA_PERDIDA}
          </p>
        )}
        <div className="mj-acoes">
          {ativa && <BotaoLargo titulo="Continuar" sub={`${nomeDaPartida(ativa.data, p.hoje)} · ${textoDosPares(paresQueFaltam(ativa))}`} principal aoTocar={p.continuar} />}
          {!(ativa && ativa === doDia) && <BotaoLargo titulo="Desafio do dia" sub={oDia} principal={!ativa && !p.feito} aoTocar={p.desafio} />}
          <BotaoLargo titulo="Jogo livre" principal={!ativa && p.feito} aoTocar={p.livre} />
        </div>
        <nav className="mj-rodape">
          {rodape.map(([icone, nome, abrir]) => (
            <button key={nome} type="button" onClick={abrir}>
              <Icone nome={icone} />
              <span>{nome}</span>
            </button>
          ))}
        </nav>
      </div>
    </Tela>
  );
}
