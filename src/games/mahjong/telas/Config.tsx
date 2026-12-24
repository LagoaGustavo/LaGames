import { Barra, Tela } from '../componentes/Comuns';
import type { Preferencias } from '../preferencias';
import { som } from '../som';

interface Props {
  preferencias: Preferencias;
  /** O movimento reduzido de verdade (a Config ou o sistema). */
  reduzido: boolean;
  mudar: (p: Preferencias) => void;
  voltar: () => void;
}

const TEMAS = [
  ['sistema', 'Automática'],
  ['claro', 'Clara'],
  ['escuro', 'Escura'],
] as const;

export function Config({ preferencias: p, reduzido, mudar, voltar }: Props) {
  const vibra = typeof navigator.vibrate === 'function';
  return (
    <Tela nome="Config">
      <Barra titulo="Config" voltar={voltar} />
      <div className="mj-corpo-tela">
        <h2 id="mj-aparencia">Aparência</h2>
        <div className="mj-trio" role="group" aria-labelledby="mj-aparencia">
          {TEMAS.map(([tema, nome]) => (
            <button key={tema} type="button" aria-pressed={p.tema === tema} onClick={() => mudar({ ...p, tema })}>
              {nome}
            </button>
          ))}
        </div>
        <div className="mj-chaves">
          <Chave nome="Avisar quando não der para terminar" ligada={p.avisar} mudar={(avisar) => mudar({ ...p, avisar })} />
          <Chave nome="Destacar as peças livres" ligada={p.destacar} mudar={(destacar) => mudar({ ...p, destacar })} />
          <Chave
            nome="Som"
            ligada={p.som}
            mudar={(ligado) => {
              mudar({ ...p, som: ligado });
              som.ligar(ligado);
              som.escolher();
            }}
          />
          {vibra && (
            <Chave
              nome="Vibração"
              ligada={p.vibracao}
              mudar={(vibracao) => {
                mudar({ ...p, vibracao });
                som.ligarVibracao(vibracao);
                som.vibrar();
              }}
            />
          )}
          <Chave nome="Mostrar o tempo" ligada={p.mostrarTempo} mudar={(mostrarTempo) => mudar({ ...p, mostrarTempo })} />
          <Chave nome="Menos movimento" ligada={reduzido} mudar={(menos) => mudar({ ...p, movimento: menos ? 'reduzido' : 'completo' })} />
        </div>
      </div>
    </Tela>
  );
}

function Chave({ nome, ligada, mudar }: { nome: string; ligada: boolean; mudar: (ligada: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} onClick={() => mudar(!ligada)}>
      <span>{nome}</span>
      <i />
    </button>
  );
}
