/**
 * A plaquinha de um jogador (design [6]): círculo com a inicial, anel na cor da dupla, o nome curto
 * com a forma (● ◆) e, embaixo, as costas das cartas que ainda tem. O anel de giz branco que
 * respira marca a vez; o selo MÃO, quem abre a mão ([5]); quem está fora da sala fica esmaecido,
 * com "fora" ([14]). A plaquinha inteira é o alvo de toque (pelo menos 44 px): na partida, abre a
 * roda dos arremessos (a minha, a fileira de carinhas, [16]). `lugar` marca a plaquinha
 * (`data-lugar`): é dali que a camada dos arremessos mede de onde sai e onde cai cada um.
 */
import type { ReactNode } from 'react';
import { COR_DA_DUPLA } from '../consultas';
import type { Dupla } from '../motor/placar';
import { LETRAS_NA_TELA_PEQUENA, inicialDoNome, nomeCurto } from '../textos';
import { Carta } from './Carta';
import { Forma } from './Forma';


export interface PropsDaPlaquinha {
  nome: string;
  dupla: Dupla;
  /** De quem é a vez: o anel de giz. */
  vez?: boolean;
  /** Quem é o mão desta mão: o selo MÃO. */
  mao?: boolean;
  /** Fora da sala há 15 s ou mais. */
  fora?: boolean;
  /** "você", embaixo do nome (a mesa de arrumar). */
  voce?: boolean;
  /** Quantas cartas ainda tem (as costas embaixo); 0, nenhuma. */
  costas?: number;
  pequena?: boolean;
  /** O anfitrião escolheu esta pessoa para mover (`aria-pressed`); na partida, a roda dela está aberta. */
  selecionada?: boolean;
  /** Na partida, o que a plaquinha abre (a roda, a fileira de carinhas) está aberto: `aria-expanded` no lugar do `aria-pressed`. */
  expandida?: boolean;
  /** Rótulo para o leitor de tela; sem ele, o nome. */
  rotulo?: string;
  /** O lugar na mesa (`data-lugar`), para a camada dos arremessos achar a plaquinha. */
  lugar?: number;
  onClick?: () => void;
  className?: string;
  children?: ReactNode;
}

export function Plaquinha({ nome, dupla, vez, mao, fora, voce, costas = 0, pequena, selecionada, expandida, rotulo, lugar, onClick, className, children }: PropsDaPlaquinha) {
  const classes = ['tc-plaquinha', `tc-dupla-${COR_DA_DUPLA[dupla]}`];
  if (vez) classes.push('tc-plaquinha--vez');
  if (fora) classes.push('tc-plaquinha--fora');
  if (selecionada) classes.push('tc-plaquinha--selecionada');
  if (pequena) classes.push('tc-plaquinha--pequena');
  if (className) classes.push(className);
  const conteudo = (
    <>
      <span className="tc-plaquinha-avatar" aria-hidden="true">
        <span className="tc-plaquinha-anel-vez" />
        {inicialDoNome(nome)}
        {mao && <span className="tc-selo-mao">MÃO</span>}
      </span>
      <span className="tc-plaquinha-nome" aria-hidden="true">
        <Forma dupla={COR_DA_DUPLA[dupla]} />
        {nomeCurto(nome, pequena ? LETRAS_NA_TELA_PEQUENA : undefined)}
      </span>
      {voce && <span className="tc-plaquinha-extra">você</span>}
      {fora && <span className="tc-plaquinha-extra">fora</span>}
      {costas > 0 && (
        <span className="tc-plaquinha-costas" aria-hidden="true">
          {Array.from({ length: costas }, (_, i) => (
            <Carta key={i} carta="virada" rotulo={null} className="tc-carta--costinha" />
          ))}
        </span>
      )}
      {children}
    </>
  );
  const rotuloFinal = rotulo ?? nome;
  if (onClick) {
    return (
      <button
        type="button"
        className={classes.join(' ')}
        onClick={onClick}
        aria-label={rotuloFinal}
        aria-pressed={expandida === undefined ? selecionada : undefined}
        aria-expanded={expandida}
        data-lugar={lugar}
      >
        {conteudo}
      </button>
    );
  }
  return (
    <div className={classes.join(' ')} role="group" aria-label={rotuloFinal} data-lugar={lugar}>
      {conteudo}
    </div>
  );
}
