import { useState, type FormEvent } from 'react';
import { buscarJogo } from '../core/catalogo';
import type { Manifesto } from '../core/jogo';
import { irPara } from '../core/rotas';
import { codigoValido } from '../core/sala/contrato';
import { consultarSala } from '../net/api';
import { salvarIdentidade } from '../net/identidade';
import { PedirNome } from './PedirNome';
import { Tela } from './Tela';

const DIGITOS_DO_CODIGO = 4;

/**
 * Porta de entrada dos convidados: digita o código e cai na sala certa,
 * seja qual for o jogo (o código já sabe de qual jogo é a sala).
 */
export function EntrarEmSala() {
  const [sala, setSala] = useState<{ codigo: string; jogo: Manifesto } | null>(null);

  if (sala) {
    return (
      <Tela titulo={`Sala ${sala.codigo}`}>
        <p className="explicacao">
          {sala.jogo.emoji} {sala.jogo.nome}
        </p>
        <PedirNome
          textoDoBotao="Entrar"
          confirmar={(nome) => {
            salvarIdentidade(sala.codigo, nome);
            irPara({ tela: 'sala', codigo: sala.codigo }, { substituir: true });
          }}
        />
      </Tela>
    );
  }

  return (
    <Tela titulo="Entrar em sala">
      <PedirCodigo aoEncontrar={setSala} />
    </Tela>
  );
}

function PedirCodigo({ aoEncontrar }: { aoEncontrar: (sala: { codigo: string; jogo: Manifesto }) => void }) {
  const [codigo, setCodigo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const completo = codigoValido(codigo);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!completo || ocupado) return;
    setOcupado(true);
    setErro(undefined);
    try {
      const info = await consultarSala(codigo);
      const jogo = info && buscarJogo(info.jogo);
      if (!info) setErro(`Não encontramos a sala ${codigo}. Confira o código.`);
      else if (!jogo) setErro('Essa sala é de um jogo que esta versão do app não conhece. Atualize o app.');
      else return aoEncontrar({ codigo, jogo });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Algo deu errado. Tente de novo.');
    }
    setOcupado(false);
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <label htmlFor="codigo">Código da sala</label>
      <input
        id="codigo"
        className="campo campo-codigo"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        placeholder="0000"
        // Sem maxLength de propósito: ele cortaria um código colado como " 4821"
        // antes de os não-dígitos serem removidos. O limite fica no onChange.
        value={codigo}
        onChange={(evento) => {
          setCodigo(evento.target.value.replace(/\D/g, '').slice(0, DIGITOS_DO_CODIGO));
          setErro(undefined);
        }}
      />
      <button className="botao botao-principal" type="submit" disabled={!completo || ocupado}>
        {ocupado ? 'Procurando…' : 'Continuar'}
      </button>
      {erro && (
        <p className="aviso aviso-erro" role="alert">
          {erro}
        </p>
      )}
    </form>
  );
}
