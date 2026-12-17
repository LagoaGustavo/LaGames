/**
 * [13] Config, a aba enxuta (estudo 6.10): só o que é gosto pessoal. Cada mudança vale na
 * hora e fica guardada no aparelho. A prévia (um pedaço 3×3) reage às escolhas e ao tema.
 * "Vibração" só aparece onde o aparelho vibra (no iPhone a web não vibra).
 */
import { Celula } from '../componentes/Celula';
import { Topo } from '../componentes/Topo';
import type { Fundo, ModoDeErros } from '../consultas';
import { voltarAoPadrao, type Animacoes, type Preferencias, type Tema } from '../preferencias';
import { temVibracao } from '../som';

interface Props {
  preferencias: Preferencias;
  mudar: (p: Preferencias) => void;
  /** Aberta da pausa: com "Na hora", avisa que a partida passa a contar "com ajudas". */
  daPausa: boolean;
  /** A partida da pausa já é "com ajudas" por causa do "Na hora". */
  jaComErrosNaHora: boolean;
  voltar: () => void;
}

const FRASE_DOS_ERROS: Record<ModoDeErros, string> = {
  nunca: 'Nada é marcado. Se a grade encher com erro, o jogo mostra onde.',
  conflitos: 'Repetições numa linha, coluna ou caixa ficam marcadas.',
  naHora: 'Todo número errado é marcado ao ser colocado. Com essa opção, o melhor tempo não vale.',
};

export function Config({ preferencias: p, mudar, daPausa, jaComErrosNaHora, voltar }: Props) {
  const muda = <K extends keyof Preferencias>(chave: K) => (valor: Preferencias[K]) => mudar({ ...p, [chave]: valor });
  const padrao = JSON.stringify(voltarAoPadrao(p)) === JSON.stringify(p);
  return (
    <div className="sd-tela sd-config">
      <Topo titulo="Config" voltar={voltar} />
      <Previa p={p} />

      <h2 className="sd-grupo">Destaques</h2>
      <Chave rotulo="Linha, coluna e caixa" ligada={p.cruz} mudar={muda('cruz')} />
      <Chave rotulo="Números iguais em negrito" ligada={p.iguais} mudar={muda('iguais')} />

      <h2 className="sd-grupo">Erros</h2>
      <Escolha<ModoDeErros>
        rotulo="Mostrar erros"
        valor={p.erros}
        opcoes={[
          ['nunca', 'Nunca'],
          ['conflitos', 'Só conflitos'],
          ['naHora', 'Na hora'],
        ]}
        mudar={muda('erros')}
      />
      <p className="sd-explica" aria-live="polite">
        {FRASE_DOS_ERROS[p.erros]}
        {daPausa && p.erros === 'naHora' && !jaComErrosNaHora && (
          <>
            <br />
            Ao voltar para o jogo, esta partida passa a contar como “com ajudas”.
          </>
        )}
      </p>

      <h2 className="sd-grupo">Jogo</h2>
      <Chave rotulo="Mostrar o cronômetro" ligada={p.cronometro} mudar={muda('cronometro')} />

      <h2 className="sd-grupo">Aparência</h2>
      <Escolha<Tema>
        rotulo="Tema"
        valor={p.tema}
        opcoes={[
          ['claro', 'Claro'],
          ['escuro', 'Escuro'],
          ['sistema', 'Igual ao celular'],
        ]}
        mudar={muda('tema')}
      />
      <Chave rotulo="Números maiores" ligada={p.numerosMaiores} mudar={muda('numerosMaiores')} />

      <h2 className="sd-grupo">Som e efeitos</h2>
      <Chave rotulo="Som" ligada={p.som} mudar={muda('som')} />
      {temVibracao && <Chave rotulo="Vibração" ligada={p.vibracao} mudar={muda('vibracao')} />}
      <Escolha<Animacoes>
        rotulo="Animações"
        valor={p.animacoes}
        opcoes={[
          ['completas', 'Completas'],
          ['reduzidas', 'Reduzidas'],
          ['sistema', 'Igual ao celular'],
        ]}
        mudar={muda('animacoes')}
      />

      <button type="button" className="sd-link" onClick={() => mudar(voltarAoPadrao(p))} disabled={padrao}>
        Voltar ao padrão
      </button>
    </div>
  );
}

function Chave({ rotulo, ligada, mudar }: { rotulo: string; ligada: boolean; mudar: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} className="sd-chave" onClick={() => mudar(!ligada)}>
      <span>{rotulo}</span>
      <span className="sd-chave-trilho" aria-hidden="true" />
    </button>
  );
}

function Escolha<T extends string>({ rotulo, valor, opcoes, mudar }: { rotulo: string; valor: T; opcoes: readonly [T, string][]; mudar: (v: T) => void }) {
  return (
    <div className="sd-campo">
      <span className="sd-campo-rotulo">{rotulo}</span>
      <div className="sd-escolha" role="radiogroup" aria-label={rotulo}>
        {opcoes.map(([v, texto]) => (
          <button key={v} type="button" role="radio" aria-checked={valor === v} className="sd-botao" onClick={() => mudar(v)}>
            {texto}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ A prévia */

// Um pedaço 3×3: a casa do meio selecionada (um 7 do jogador), um 7 repetido ao lado (o
// errado) e anotações com o 7. Nada aqui é partida: os visuais são montados à mão.
interface CasaDaPrevia {
  valor: number;
  pista?: boolean;
  notas?: number;
}
const B = (...d: number[]) => d.reduce((m, x) => m | (1 << (x - 1)), 0);
const CASAS: CasaDaPrevia[] = [
  { valor: 5, pista: true },
  { valor: 3, pista: true },
  { valor: 0, notas: B(1, 7) },
  { valor: 0 },
  { valor: 7 },
  { valor: 7 },
  { valor: 9, pista: true },
  { valor: 0, notas: B(2, 7) },
  { valor: 2, pista: true },
];
const SELECIONADA = 4;
const REPETIDA = 5;
const NA_CRUZ = new Set([1, 3, 5, 7]);

function Previa({ p }: { p: Preferencias }) {
  const conflito = (i: number) => p.erros !== 'nunca' && (i === SELECIONADA || i === REPETIDA);
  return (
    <div className="sd-previa" aria-hidden="true">
      {CASAS.map((c, i) => {
        const igual = p.iguais && c.valor === 7;
        let fundo: Fundo = 'normal';
        if (i === SELECIONADA) fundo = 'selecionada';
        else if (conflito(i)) fundo = 'conflito';
        else if (igual) fundo = 'igual';
        else if (p.cruz) fundo = NA_CRUZ.has(i) ? 'cruz' : 'caixa';
        return (
          <Celula
            key={i}
            indice={i}
            valor={c.valor}
            notas={c.notas ?? 0}
            fundo={fundo}
            tinta={!c.valor ? null : c.pista ? 'pista' : conflito(i) ? 'erro' : 'jogador'}
            conflito={conflito(i)}
            erro={p.erros === 'naHora' && i === REPETIDA}
            igual={igual}
            acesas={p.iguais && c.notas ? c.notas & B(7) : 0}
            grafite={0}
            porque={false}
          />
        );
      })}
    </div>
  );
}
