import { Chave, Icone, Pagina } from '../componentes/Comuns';
import type { Preferencias } from '../preferencias';
import { som } from '../som';

const TEMAS = [
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
  ['sistema', 'Celular'],
] as const;

interface Props {
  preferencias: Preferencias;
  reduzido: boolean;
  mudar: (p: Preferencias) => void;
  creditos: () => void;
  voltar: () => void;
}

export function Config({ preferencias: p, reduzido, mudar, creditos, voltar }: Props) {
  return (
    <Pagina titulo="Config" voltar={voltar}>
      <div>
        <div className="cz-linha">
          <span>Aparência</span>
          <span className="cz-tema" role="group" aria-label="Aparência">
            {TEMAS.map(([tema, nome]) => (
              <button key={tema} type="button" aria-pressed={p.tema === tema} onClick={() => mudar({ ...p, tema })}>
                {nome}
              </button>
            ))}
          </span>
        </div>
        <Chave
          titulo="Som"
          ligada={p.som}
          mudar={(sim) => {
            mudar({ ...p, som: sim });
            som.provar();
          }}
        />
        {'vibrate' in navigator && (
          <Chave
            titulo="Vibração"
            ligada={p.vibracao}
            mudar={(sim) => {
              mudar({ ...p, vibracao: sim });
              som.provarVibracao();
            }}
          />
        )}
        <Chave titulo="Menos movimento" detalhe="Sem voos nem giros." ligada={reduzido} mudar={(sim) => mudar({ ...p, movimento: sim ? 'reduzido' : 'completo' })} />
        <button type="button" className="cz-linha" onClick={creditos}>
          Créditos
          <Icone nome="avancar" />
        </button>
      </div>
    </Pagina>
  );
}
