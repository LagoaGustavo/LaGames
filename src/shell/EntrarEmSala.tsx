import { useState, type FormEvent } from 'react';
import { buscarJogo } from '../core/catalogo';
import type { Manifesto } from '../core/jogo';
import { irPara } from '../core/rotas';
import { codigoValido } from '../core/sala/contrato';
import { consultarSala } from '../net/api';
import { salvarIdentidade } from '../net/identidade';
import { PedirNome } from './PedirNome';
import { JogoDesconhecido, JogoNaoLiberado } from './TelaDaSala';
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
  // A sala existe, mas o jogo dela não abre aqui: o app é velho (não conhece o jogo) ou o jogo
  // ainda não foi liberado neste aparelho (o manifesto sem `carregar`). Os dois param antes do nome.
  const [semJogo, setSemJogo] = useState<{ desconhecido: true } | { naoLiberado: Manifesto } | null>(null);
  const completo = codigoValido(codigo);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!completo || ocupado) return;
    setOcupado(true);
    setErro(undefined);
    setSemJogo(null);
    try {
      const info = await consultarSala(codigo);
      const jogo = info && buscarJogo(info.jogo);
      if (!info) setErro(`Não encontramos a sala ${codigo}. Confira o código.`);
      else if (!jogo) setSemJogo({ desconhecido: true });
      else if (!jogo.carregar) setSemJogo({ naoLiberado: jogo });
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
          setSemJogo(null);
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
      {semJogo && ('naoLiberado' in semJogo ? <JogoNaoLiberado jogo={semJogo.naoLiberado} className="aviso aviso-erro" /> : <JogoDesconhecido />)}
    </form>
  );
}
