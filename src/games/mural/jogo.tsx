import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Kit, Sala } from '../../core/jogo';
import { comReact, useSala } from '../../core/react';
import { MAX_TEXTO, type VisaoDoMural } from './regras';
import './mural.css';

/** Mural: recados ao vivo entre celulares (docs/fase-1-salas.md, seção 6). */
function Mural({ kit }: { kit: Kit }) {
  if (!kit.sala) return <p className="mural-vazio">O Mural só funciona em vários celulares.</p>;
  return <MuralNaSala sala={kit.sala as Sala<VisaoDoMural>} sair={kit.sair} />;
}

function MuralNaSala({ sala, sair }: { sala: Sala<VisaoDoMural>; sair: () => void }) {
  const { eu, jogadores, visao, aviso, status } = useSala(sala);
  const nomeDe = (id: string) => jogadores.find((j) => j.id === id)?.nome ?? '?';
  const outros = jogadores.filter((j) => j.id !== eu);
  const conectado = status === 'conectado';

  const vez = visao?.vez ?? null;
  const donoDaVez = jogadores.find((j) => j.id === vez);
  const podePegar = !donoDaVez || !donoDaVez.conectado;
  const minhaVez = vez !== null && vez === eu;

  return (
    <div className="mural">
      <header className="mural-topo">
        <div>
          <p className="mural-rotulo">Sala</p>
          <p className="mural-codigo">{sala.codigo}</p>
        </div>
        <button className="mural-sair" type="button" onClick={sair}>
          Sair
        </button>
      </header>

      <section aria-label="Quem está na sala">
        <ul className="mural-pessoas">
          {jogadores.map((j) => (
            <li key={j.id} className={j.conectado ? 'on' : 'off'} title={j.conectado ? 'Conectado' : 'Desconectado'}>
              <span aria-hidden>{j.conectado ? '●' : '○'}</span> {j.nome}
              {j.id === eu && ' (você)'}
            </li>
          ))}
        </ul>
      </section>

      <section className="mural-vez" aria-label="Vez">
        <p>{donoDaVez ? (minhaVez ? 'É a sua vez!' : `Vez de ${donoDaVez.nome}${donoDaVez.conectado ? '' : ' (caiu)'}`) : 'Ninguém está com a vez.'}</p>
        {(minhaVez || podePegar) && (
          <button className="mural-botao" type="button" disabled={!conectado} onClick={() => sala.enviar({ tipo: 'vez' })}>
            {minhaVez ? 'Passar a vez' : 'Pegar a vez'}
          </button>
        )}
      </section>

      <Recados visao={visao} eu={eu} nomeDe={nomeDe} />

      <Aviso aviso={aviso} />

      <NovoRecado
        destinatarios={outros.map((j) => ({ id: j.id, nome: j.nome }))}
        desabilitado={!conectado}
        enviar={(texto, para) => sala.enviar(para ? { tipo: 'postar', texto, para } : { tipo: 'postar', texto })}
      />
    </div>
  );
}

/**
 * Lista de recados que se comporta como um app de conversa: colada no fim
 * enquanto a pessoa está no fim (inclusive quando o teclado abre e a lista
 * encolhe); quem rolou para cima para ler não é puxado de volta, a não ser
 * pelo próprio recado.
 */
function Recados({ visao, eu, nomeDe }: { visao: VisaoDoMural | null; eu: string | null; nomeDe: (id: string) => string }) {
  const lista = useRef<HTMLUListElement>(null);
  const colada = useRef(true);
  const temRecados = (visao?.recados.length ?? 0) > 0;
  // Pelo id do último recado, não pela quantidade: depois de 100 recados a
  // quantidade para de mudar (os mais antigos saem), mas o último continua novo.
  const ultimo = visao?.recados.at(-1);

  const descer = () => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight;
  };

  // Corpos em bloco de propósito: um efeito escrito como expressão devolveria
  // o valor ao React como função de limpeza.
  useEffect(() => {
    if (colada.current || ultimo?.autor === eu) {
      colada.current = true;
      descer();
    }
  }, [ultimo?.id, ultimo?.autor, eu]);

  useEffect(() => {
    const ul = lista.current;
    if (!ul) return;
    const observador = new ResizeObserver(() => {
      if (colada.current) descer();
    });
    observador.observe(ul);
    return () => observador.disconnect();
  }, [temRecados]);

  if (!visao || !temRecados) return <p className="mural-vazio">Nenhum recado ainda. Escreva o primeiro!</p>;

  return (
    <ul
      ref={lista}
      className="mural-recados"
      aria-live="polite"
      onScroll={(evento) => {
        const ul = evento.currentTarget;
        colada.current = ul.scrollHeight - ul.scrollTop - ul.clientHeight < 40;
      }}
    >
      {visao.recados.map((r) => (
        <li key={r.id} className={`mural-recado${r.autor === eu ? ' meu' : ''}${r.secreto ? ' secreto' : ''}`}>
          <span className="mural-autor">
            {r.autor === eu ? 'Você' : nomeDe(r.autor)}
            {r.secreto && (r.para === eu ? ' · 🔒 só para você' : ` · 🔒 para ${r.para ? nomeDe(r.para) : '?'}`)}
          </span>
          <span className="mural-texto">{r.texto}</span>
        </li>
      ))}
    </ul>
  );
}

/** Mostra por alguns segundos a última ação recusada. */
function Aviso({ aviso }: { aviso: { mensagem: string; em: number } | null }) {
  const [visivel, setVisivel] = useState<typeof aviso>(null);
  useEffect(() => {
    if (!aviso) return;
    setVisivel(aviso);
    const timer = setTimeout(() => setVisivel(null), 4000);
    return () => clearTimeout(timer);
  }, [aviso]);
  return visivel ? (
    <p className="mural-aviso" role="alert">
      {visivel.mensagem}
    </p>
  ) : null;
}

function NovoRecado({
  destinatarios,
  desabilitado,
  enviar,
}: {
  destinatarios: { id: string; nome: string }[];
  desabilitado: boolean;
  enviar: (texto: string, para?: string) => void;
}) {
  const [texto, setTexto] = useState('');
  const [para, setPara] = useState('');
  // Se o destinatário escolhido sumir da lista, volta para "todos".
  const paraValido = destinatarios.some((d) => d.id === para) ? para : '';

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    const limpo = texto.trim();
    if (!limpo || desabilitado) return;
    enviar(limpo, paraValido || undefined);
    setTexto('');
  }

  return (
    <form className="mural-form" onSubmit={aoEnviar}>
      <select aria-label="Para quem" value={paraValido} onChange={(e) => setPara(e.target.value)}>
        <option value="">Para todos</option>
        {destinatarios.map((d) => (
          <option key={d.id} value={d.id}>
            🔒 Só para {d.nome}
          </option>
        ))}
      </select>
      <div className="mural-linha">
        <input
          aria-label="Recado"
          placeholder="Escreva um recado…"
          maxLength={MAX_TEXTO}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button className="mural-botao" type="submit" disabled={desabilitado || !texto.trim()}>
          Enviar
        </button>
      </div>
    </form>
  );
}

export default comReact(Mural);
