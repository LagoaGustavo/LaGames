import { Icone } from '../componentes/Comuns';
import { Miniatura, Rodinha } from '../componentes/Desenhos';
import type { Historico } from '../historico';
import { medidaDoDia } from '../motor/desafio';
import { decodificarGrade } from '../motor/grade';
import type { Guardado } from '../regras';
import { NOME, andamento, deQue, diaPorExtenso, maiuscula, medida } from '../textos';

interface Props {
  guardado: Guardado | null;
  historico: Historico;
  hoje: string;
  /** Algo que aconteceu com a partida guardada. */
  aviso: string | null;
  continuar: () => void;
  desafio: () => void;
  livre: () => void;
  dias: () => void;
  config: () => void;
  comoJogar: () => void;
  sair: () => void;
}

export function Abertura({ guardado, historico, hoje, aviso, ...p }: Props) {
  const feito = historico.dias[hoje];
  const grade = feito && decodificarGrade(feito.grade);
  const atual = guardado && guardado[guardado.ativa]!;
  const doDia = guardado?.dia?.data === hoje ? guardado.dia : null;
  const m = medidaDoDia(hoje);
  return (
    <main className={`cz-pagina cz-abertura ${atual ? 'cz-com-guardada' : ''}`}>
      <header className="cz-barra">
        <button type="button" className="cz-ic" aria-label="Voltar para os jogos" onClick={p.sair}>
          <Icone nome="voltar" />
        </button>
      </header>
      <div className="cz-marca">
        <Rodinha letras={maiuscula(NOME)} traco={[...NOME].map((_, i) => i)} />
        <h1 tabIndex={-1}>{NOME}</h1>
      </div>
      {aviso && (
        <p className="cz-nota" role="status">
          {aviso}
        </p>
      )}
      {atual && (
        <button type="button" className="cz-cartao cz-cheio" onClick={p.continuar}>
          <span>
            <strong>Continuar</strong>
            <small>
              {deQue(atual, hoje)} · {andamento(atual)}
            </small>
          </span>
        </button>
      )}
      <button type="button" className={`cz-cartao ${atual || feito ? '' : 'cz-cheio'}`} onClick={p.desafio}>
        <span>
          <strong>Desafio do dia</strong>
          <small>
            {diaPorExtenso(hoje)}
            <br />
            {feito ? 'Pronto' : doDia ? andamento(doDia) : medida(m.letras, m.quantas)}
          </small>
        </span>
        {grade && <Miniatura grade={grade} />}
      </button>
      <button type="button" className={`cz-cartao ${!atual && feito ? 'cz-cheio' : ''}`} onClick={p.livre}>
        <span>
          <strong>Jogo livre</strong>
          <small>Escolha quantas letras e palavras</small>
        </span>
      </button>
      <nav className="cz-tres">
        <button type="button" onClick={p.dias}>
          Meus dias
        </button>
        <button type="button" onClick={p.config}>
          Config
        </button>
        <button type="button" onClick={p.comoJogar}>
          Como jogar
        </button>
      </nav>
    </main>
  );
}
