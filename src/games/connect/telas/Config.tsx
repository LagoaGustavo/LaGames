import { Barra, Chave, Escolha } from '../componentes/Comuns';
import type { Preferencias } from '../preferencias';

interface Props {
  preferencias: Preferencias;
  /** O movimento reduzido de verdade (a Config ou o sistema). */
  reduzido: boolean;
  mudar: (p: Preferencias) => void;
  voltar: () => void;
}

const TEMAS = [
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
  ['sistema', 'Celular'],
] as const;
const PASSAR = [
  ['corta', 'Corta'],
  ['bloqueia', 'Bloqueia'],
] as const;

export function Config({ preferencias: p, reduzido, mudar, voltar }: Props) {
  const vibra = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  return (
    <div className="cn-tela">
      <Barra titulo="Config" voltar={voltar} />
      <div className="cn-opcao">
        <span className="cn-opcao-texto">Aparência</span>
        <Escolha rotulo="Aparência" opcoes={TEMAS} valor={p.tema} mudar={(tema) => mudar({ ...p, tema })} />
      </div>
      <div className="cn-opcao">
        <span className="cn-opcao-texto">
          Passar sobre outra cor
          <small>Se cortar, recuar o dedo devolve.</small>
        </span>
        <Escolha rotulo="Passar sobre outra cor" opcoes={PASSAR} valor={p.bloquear ? 'bloqueia' : 'corta'} mudar={(v) => mudar({ ...p, bloquear: v === 'bloqueia' })} />
      </div>
      <Chave titulo="Som" ligada={p.som} mudar={(som) => mudar({ ...p, som })} />
      {vibra && <Chave titulo="Vibração" ligada={p.vibracao} mudar={(vibracao) => mudar({ ...p, vibracao })} />}
      <Chave titulo="Mostrar o tempo" detalhe="Desligado, ele só aparece no fim." ligada={p.mostrarTempo} mudar={(mostrarTempo) => mudar({ ...p, mostrarTempo })} />
      <Chave
        titulo="Menos movimento"
        detalhe={p.movimento === 'sistema' ? 'Segue o ajuste do celular.' : undefined}
        ligada={reduzido}
        mudar={(v) => mudar({ ...p, movimento: v ? 'reduzido' : 'completo' })}
      />
    </div>
  );
}
