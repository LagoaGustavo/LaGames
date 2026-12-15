import { useState, type FormEvent } from 'react';
import { LIMITES, limparNome, nomeValido } from '../core/sala/contrato';
import { ultimoNome } from '../net/identidade';

/**
 * Formulário "Seu nome", usado para criar e para entrar numa sala.
 * `confirmar` pode ser assíncrono; enquanto roda, o botão fica ocupado.
 * Se lançar um erro, a mensagem dele aparece no formulário.
 */
export function PedirNome({
  textoDoBotao,
  confirmar,
  erro: erroDeFora,
  inicial,
}: {
  textoDoBotao: string;
  confirmar: (nome: string) => void | Promise<void>;
  erro?: string;
  inicial?: string;
}) {
  const [nome, setNome] = useState(() => inicial ?? ultimoNome());
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | undefined>(erroDeFora);
  const valido = nomeValido(nome);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!valido || ocupado) return;
    setOcupado(true);
    setErro(undefined);
    try {
      await confirmar(limparNome(nome));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Algo deu errado. Tente de novo.');
      setOcupado(false);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <label htmlFor="nome">Seu nome</label>
      <input
        id="nome"
        className="campo"
        autoComplete="nickname"
        autoCapitalize="words"
        autoFocus
        maxLength={LIMITES.nome}
        placeholder="Como te chamam?"
        value={nome}
        onChange={(evento) => setNome(evento.target.value)}
      />
      <button className="botao botao-principal" type="submit" disabled={!valido || ocupado}>
        {ocupado ? 'Um instante…' : textoDoBotao}
      </button>
      {erro && (
        <p className="aviso aviso-erro" role="alert">
          {erro}
        </p>
      )}
    </form>
  );
}
