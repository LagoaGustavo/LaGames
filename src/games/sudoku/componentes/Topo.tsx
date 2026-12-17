/** O topo das telas de fora da partida: ← e o título. */
import { Icone } from './Icone';

export function Topo({ titulo, voltar, rotulo = 'Voltar' }: { titulo?: string; voltar: () => void; rotulo?: string }) {
  return (
    <header className="sd-topo">
      <button type="button" className="sd-botao-icone" aria-label={rotulo} onClick={voltar}>
        <Icone nome="voltar" />
      </button>
      {titulo && <h1 className="sd-topo-titulo">{titulo}</h1>}
    </header>
  );
}
