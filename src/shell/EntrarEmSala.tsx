import { useState, type FormEvent } from 'react';
import { Tela } from './Tela';

const DIGITOS_DO_CODIGO = 4;

/**
 * Porta de entrada dos convidados: digita o código e cai no lobby certo,
 * seja qual for o jogo (o código já sabe de qual jogo é a sala).
 * As salas chegam na Fase 1; por enquanto a tela só valida o código.
 */
export function EntrarEmSala() {
  const [codigo, setCodigo] = useState('');
  const [enviado, setEnviado] = useState(false);
  const completo = codigo.length === DIGITOS_DO_CODIGO;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (completo) setEnviado(true);
  }

  return (
    <Tela titulo="Entrar em sala">
      <form className="entrar" onSubmit={enviar}>
        <label htmlFor="codigo">Código da sala</label>
        <input
          id="codigo"
          className="campo-codigo"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          placeholder="0000"
          // Sem maxLength de propósito: ele cortaria um código colado como " 4821"
          // antes de os não-dígitos serem removidos. O limite fica no onChange.
          value={codigo}
          onChange={(evento) => {
            setCodigo(evento.target.value.replace(/\D/g, '').slice(0, DIGITOS_DO_CODIGO));
            setEnviado(false);
          }}
        />
        <button className="botao botao-principal" type="submit" disabled={!completo}>
          Entrar
        </button>
        {enviado && (
          <p className="aviso" role="status">
            As salas online ainda estão sendo construídas. Em breve dá para entrar aqui!
          </p>
        )}
      </form>
    </Tela>
  );
}
