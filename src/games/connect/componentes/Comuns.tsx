/** Peças pequenas usadas em várias telas. */
import type { ReactNode } from 'react';
import { CRITERIOS, NIVEIS, type Nivel } from '../motor/niveis';
import { Icone } from './Icone';

/** O nível em 4 quadradinhos e o nome: nunca só a quantidade, nunca só o texto. */
export function NomeDoNivel({ nivel }: { nivel: Nivel }) {
  return (
    <span className="cn-nivel">
      <span className="cn-nivel-marcas" aria-hidden="true">
        {NIVEIS.map((v) => (
          <i key={v} className={v <= nivel ? 'cn-cheio' : undefined} />
        ))}
      </span>
      {CRITERIOS[nivel].nome}
    </span>
  );
}

/** O topo das telas: voltar e título. */
export function Barra({ titulo, voltar }: { titulo: string; voltar: () => void }) {
  return (
    <header className="cn-barra">
      <button type="button" className="cn-botao-icone" aria-label="Voltar" onClick={voltar}>
        <Icone nome="voltar" />
      </button>
      <h1>{titulo}</h1>
    </header>
  );
}

export interface Pergunta {
  texto: string;
  sim: string;
  confirmar: () => void;
}

/** Confirmação, embaixo, perto do polegar. O botão seguro fica à direita e recebe o foco. */
export function Confirmacao({ pergunta, cancelar }: { pergunta: Pergunta; cancelar: () => void }) {
  return (
    <div className="cn-veu" onClick={cancelar}>
      <div className="cn-folha" role="alertdialog" aria-modal="true" aria-label={pergunta.texto} onClick={(e) => e.stopPropagation()}>
        <p className="cn-pergunta">{pergunta.texto}</p>
        <div className="cn-dois">
          <button type="button" className="cn-botao" onClick={pergunta.confirmar}>
            {pergunta.sim}
          </button>
          <button type="button" className="cn-botao cn-principal" onClick={cancelar} autoFocus>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

/** Duas ou três opções lado a lado (uma sempre marcada). */
export function Escolha<T extends string>({ rotulo, opcoes, valor, mudar }: { rotulo: string; opcoes: readonly (readonly [T, string])[]; valor: T; mudar: (v: T) => void }) {
  return (
    <div className="cn-escolha" role="group" aria-label={rotulo}>
      {opcoes.map(([v, texto]) => (
        <button key={v} type="button" aria-pressed={v === valor} onClick={() => mudar(v)}>
          {texto}
        </button>
      ))}
    </div>
  );
}

export function Chave({ titulo, detalhe, ligada, mudar }: { titulo: string; detalhe?: string; ligada: boolean; mudar: (v: boolean) => void }) {
  return (
    <button type="button" className="cn-opcao" role="switch" aria-checked={ligada} onClick={() => mudar(!ligada)}>
      <span className="cn-opcao-texto">
        {titulo}
        {detalhe && <small>{detalhe}</small>}
      </span>
      <span className="cn-chave" aria-hidden="true" />
    </button>
  );
}

export function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="cn-linha">
      <dt>{rotulo}</dt>
      <dd>{children}</dd>
    </div>
  );
}
