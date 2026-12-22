/**
 * [2] "Arrumando a mesa": sentar as pessoas como elas estão sentadas na mesa de verdade e começar.
 *
 * - A mini-mesa vista de cima, girada para cada um ficar embaixo (quem assiste: a azul embaixo).
 * - Qualquer um senta num lugar vazio; tocar no próprio lugar mostra Levantar.
 * - O anfitrião toca numa pessoa (na mesa ou na lista de quem assiste) e depois num lugar, vazio
 *   ou ocupado, para mover ou trocar; ou em Assistir, para tirar da mesa. Sentado, tocar num lugar
 *   vazio muda ele mesmo de lugar. Sorteia as duplas com 4 sentados e liga/desliga "Quem assiste
 *   vê as mãos".
 * - O lugar vago fica em destaque só para o 1º de próximo presente; a fila mostra quem está fora
 *   apagado.
 * - Começar só para o anfitrião, com a linha do que falta (consultas.ts).
 * Efeitos (etapa 11): quem senta (ou é movido, ou sorteado) faz um "toc" de cadeira e a plaquinha
 * entra com um pulinho (truco.css; reduzido, só esmaece); ao começar, a mini-mesa cresce até virar a
 * mesa (jogo.tsx).
 * Etapa 12: o "voltar" do celular abre o menu, que tem Como jogar e Sair da sala ([19]); o Como jogar
 * abre sozinho por cima daqui na primeira vez do aparelho (jogo.tsx); e o foco não se perde ao sentar
 * nem ao levantar (vai para o meu lugar, ou para o botão da fila).
 */
import { useEffect, useRef, useState } from 'react';
import {
  COR_DA_DUPLA,
  POSICOES,
  botaoDaFila,
  botoesPossiveis,
  comecar,
  filaVisivel,
  lugarNaPosicao,
  lugarVago,
  lugaresDaDupla,
  nomeDe,
  podeSerMovido,
} from '../consultas';
import { useFechaNoVoltar, useTruco } from '../contexto';
import { Forma } from '../componentes/Forma';
import { Plaquinha } from '../componentes/Plaquinha';
import { OlhosDesenhados } from '../componentes/SeloAssistindo';
import { duplaDe, type Dupla } from '../motor/placar';
import { tocarSom } from '../som';
import { nomeCurto, textoDaDupla } from '../textos';

export function ArrumandoAMesa() {
  const { visao, jogadores, codigo, enviar, abrirMenu, abrirRegras, copiarCodigo, telaPequena } = useTruco();
  const botoes = botoesPossiveis(visao, jogadores);
  const anfitriao = botoes.fase === 'mesa' && botoes.anfitriao;
  const { meuLugar, eu } = visao;

  // O anfitrião escolheu alguém para mover; quem não arruma tocou no próprio lugar (Levantar).
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [levantando, setLevantando] = useState(false);
  // Quem assistia e saiu da sala (ou o papel de anfitrião que passou) desfaz a escolha, de vez: ela
  // não volta sozinha quando a pessoa volta. O mesmo com o Levantar de quem já não está sentado.
  const escolhidoValido = anfitriao && escolhido !== null && podeSerMovido(visao, escolhido) ? escolhido : null;
  const levantandoValido = !anfitriao && levantando && meuLugar !== null;
  if (escolhido !== null && escolhidoValido === null) setEscolhido(null);
  if (levantando && !levantandoValido) setLevantando(false);
  useFechaNoVoltar(escolhidoValido !== null, () => setEscolhido(null));
  useFechaNoVoltar(levantandoValido, () => setLevantando(false));

  // O "toc" de cadeira quando alguém senta num lugar (ou troca): uma vez por mudança, nunca ao abrir.
  const assentos = visao.lugares.map((l) => l.id ?? '').join('|');
  const assentosAntes = useRef(assentos);
  useEffect(() => {
    const antes = assentosAntes.current.split('|');
    assentosAntes.current = assentos;
    if (assentos.split('|').some((id, lugar) => id !== '' && id !== antes[lugar])) tocarSom('cadeira');
  }, [assentos]);

  const vago = lugarVago(visao, jogadores);
  const tocarLugar = (lugar: number) => {
    const dono = visao.lugares[lugar].id;
    if (anfitriao) {
      if (escolhidoValido !== null) {
        if (dono !== escolhidoValido) enviar({ tipo: 'mover', jogador: escolhidoValido, lugar });
        setEscolhido(null);
      } else if (dono !== null) setEscolhido(dono);
      else if (meuLugar === null) enviar({ tipo: 'sentar', lugar });
      else enviar({ tipo: 'mover', jogador: eu, lugar });
      return;
    }
    if (dono === eu) setLevantando((aberto) => !aberto);
    else if (dono === null && meuLugar === null) enviar({ tipo: 'sentar', lugar });
  };

  const assento = (lugar: number) => {
    const { id, ausente } = visao.lugares[lugar];
    const dupla = duplaDe(lugar);
    if (id === null) {
      const tocavel = vago.podeTocar || escolhidoValido !== null;
      return (
        <button
          type="button"
          className={`tc-lugar-vago${vago.destaque ? ' tc-lugar-vago--destaque' : ''}`}
          disabled={!tocavel}
          onClick={() => tocarLugar(lugar)}
          aria-label={escolhidoValido !== null ? `Pôr ${nomeDe(escolhidoValido, jogadores)} neste lugar` : vago.texto}
        >
          <span className={`tc-lugar-vago-circulo tc-dupla-${COR_DA_DUPLA[dupla]}`} aria-hidden="true">
            +
          </span>
          <span className="tc-lugar-vago-texto">{escolhidoValido !== null ? 'Pôr aqui' : vago.texto}</span>
        </button>
      );
    }
    const nome = nomeDe(id, jogadores);
    const tocavel = anfitriao || id === eu;
    return (
      <Plaquinha
        nome={nome}
        dupla={dupla}
        voce={id === eu}
        fora={ausente}
        pequena={telaPequena}
        selecionada={anfitriao ? escolhidoValido === id : undefined}
        rotulo={`${nome}${id === eu ? ' (você)' : ''}${ausente ? ', fora da sala' : ''}`}
        onClick={tocavel ? () => tocarLugar(lugar) : undefined}
      />
    );
  };

  const comeca = comecar(visao, jogadores, codigo);
  const fila = filaVisivel(visao, jogadores);
  const textoDaFila = botaoDaFila(visao);
  // As duplas com os nomes curtos (os das plaquinhas): com nomes de 20 letras, a linha cabe em 320 px.
  const nomesDaDupla = (dupla: Dupla) => textoDaDupla(lugaresDaDupla(dupla).map((lugar) => nomeCurto(nomeDe(visao.lugares[lugar].id, jogadores)) || '…'));
  const escolhidoSentado = escolhidoValido !== null && visao.lugares.some((l) => l.id === escolhidoValido);

  return (
    <div className="tc-arrumando">
      <header className="tc-arrumando-topo">
        <h1>Truco · sala {codigo}</h1>
        <button type="button" className="tc-botao-menu" onClick={abrirMenu} aria-label="Menu da mesa">
          ⋮
        </button>
      </header>

      <div className="tc-arrumando-conteudo">
        <section className="tc-codigo" aria-label={`Código da sala: ${codigo.split('').join(' ')}`}>
          <span className="tc-codigo-rotulo">Código</span>
          <span className="tc-codigo-numero" aria-hidden="true">
            {codigo}
          </span>
          <button type="button" className="tc-botao tc-botao--pequeno" onClick={copiarCodigo}>
            Copiar
          </button>
        </section>

        <p className="tc-arrumando-dica">Sentem-se como na mesa: parceiro em frente.</p>

        <div className="tc-mini-mesa">
          {POSICOES.map((posicao) => {
            const lugar = lugarNaPosicao(posicao, meuLugar);
            return (
              <div key={posicao} className={`tc-mini-mesa-${posicao}`}>
                {assento(lugar)}
              </div>
            );
          })}
          <div className="tc-mini-mesa-tampo tc-fundo-mesa" aria-hidden="true">
            Mesa
          </div>
        </div>

        {escolhidoValido !== null && (
          <div className="tc-barra-de-acao" role="status">
            <p>
              {escolhidoSentado ? 'Mover' : 'Sentar'} {nomeDe(escolhidoValido, jogadores)}: toque num lugar.
            </p>
            <div className="tc-barra-de-acao-botoes">
              {escolhidoSentado && (
                <button
                  type="button"
                  className="tc-botao tc-botao--pequeno"
                  onClick={() => {
                    enviar(escolhidoValido === eu ? { tipo: 'levantar' } : { tipo: 'mover', jogador: escolhidoValido, lugar: null });
                    setEscolhido(null);
                  }}
                >
                  Assistir
                </button>
              )}
              <button type="button" className="tc-botao tc-botao--pequeno tc-botao--discreto" onClick={() => setEscolhido(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
        {levantandoValido && (
          <div className="tc-barra-de-acao">
            <p>Sair do lugar e assistir?</p>
            <div className="tc-barra-de-acao-botoes">
              <button
                type="button"
                className="tc-botao tc-botao--pequeno"
                onClick={() => {
                  enviar({ tipo: 'levantar' });
                  setLevantando(false);
                }}
              >
                Levantar
              </button>
              <button type="button" className="tc-botao tc-botao--pequeno tc-botao--discreto" onClick={() => setLevantando(false)}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        {visao.lugares.some((l) => l.id !== null) && (
          <p className="tc-duplas">
            {([duplaDe(meuLugar ?? 0), duplaDe((meuLugar ?? 0) + 1)] as Dupla[]).map((dupla, i) => (
              <span key={dupla}>
                {i > 0 && <span className="tc-duplas-x"> × </span>}
                <span className={`tc-dupla-${COR_DA_DUPLA[dupla]} tc-duplas-nomes`}>
                  <Forma dupla={COR_DA_DUPLA[dupla]} /> {nomesDaDupla(dupla)}
                </span>
              </span>
            ))}
          </p>
        )}

        {botoes.fase === 'mesa' && botoes.sortear && (
          <button type="button" className="tc-botao" onClick={() => enviar({ tipo: 'sortearDuplas' })}>
            Sortear duplas
          </button>
        )}

        {visao.assistindo.length > 0 && (
          <div className="tc-linha-assistindo">
            <OlhosDesenhados className="tc-olhos" />
            <span>Assistindo:</span>
            {visao.assistindo.map((id, i) => {
              const nome = nomeDe(id, jogadores);
              const texto = id === eu ? `${nome} (você)` : nome;
              return anfitriao ? (
                <button
                  key={id}
                  type="button"
                  className={`tc-nome-tocavel${escolhidoValido === id ? ' tc-nome-tocavel--escolhido' : ''}`}
                  aria-pressed={escolhidoValido === id}
                  onClick={() => setEscolhido((atual) => (atual === id ? null : id))}
                >
                  {texto}
                </button>
              ) : (
                <span key={id}>
                  {texto}
                  {i < visao.assistindo.length - 1 ? ',' : ''}
                </span>
              );
            })}
          </div>
        )}

        {anfitriao ? (
          <button
            type="button"
            role="switch"
            aria-checked={visao.espectadoresVeemMaos}
            className="tc-interruptor"
            onClick={() => enviar({ tipo: 'verMaosEspectadores', ver: !visao.espectadoresVeemMaos })}
          >
            <span>Quem assiste vê as mãos</span>
            <span className="tc-interruptor-trilho" aria-hidden="true">
              <span className="tc-interruptor-bolinha" />
            </span>
          </button>
        ) : (
          <p className="tc-linha-suave">{visao.espectadoresVeemMaos ? 'Quem assiste vê as mãos' : 'Quem assiste não vê as mãos'}</p>
        )}

        {fila.length > 0 && (
          <p className="tc-linha-fila">
            De próximo:{' '}
            {fila.map((pessoa, i) => (
              <span key={pessoa.id} className={pessoa.fora ? 'tc-apagado' : undefined}>
                {pessoa.nome}
                {pessoa.fora ? ' (fora)' : ''}
                {i < fila.length - 1 ? ', ' : ''}
              </span>
            ))}
          </p>
        )}

        {textoDaFila !== null && (
          <button type="button" className="tc-botao tc-botao-fila" onClick={() => enviar({ tipo: visao.fila.includes(eu) ? 'sairDaFila' : 'entrarNaFila' })}>
            {textoDaFila}
          </button>
        )}

        <button type="button" className="tc-link" onClick={abrirRegras}>
          Regras desta mesa <span aria-hidden="true">›</span>
        </button>
      </div>

      <footer className="tc-arrumando-rodape">
        {comeca.botao && (
          <button type="button" className="tc-botao tc-botao--principal" disabled={!comeca.ativo} onClick={() => enviar({ tipo: 'comecar' })}>
            Começar
          </button>
        )}
        {comeca.linha && (
          <p className="tc-linha-do-comecar" role="status">
            {comeca.linha}
          </p>
        )}
      </footer>
    </div>
  );
}
